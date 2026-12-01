import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedSession } from "@/lib/supabase/server";
import { getStorefrontData } from "@/lib/store-data";
import { validateCouponServer } from "@/lib/coupons";
import { createCashfreeOrder, isCashfreeConfigured } from "@/lib/cashfree";
import type { ProductSize, ShippingAddress } from "@/lib/types";

interface IncomingCartItem {
  slug: string;
  size: ProductSize;
  quantity: number;
}

const VALID_SIZES = new Set<ProductSize>(["XS", "S", "M", "L", "XL", "XXL"]);

function cleanPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

function makeOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomUUID().replace(/-/g, "").slice(0, 5).toUpperCase();
  return `NH-${y}${m}${d}-${rand}`;
}

export async function POST(request: Request) {
  try {
    const adminDb = createAdminClient();
    if (!adminDb) {
      return NextResponse.json(
        {
          error:
            "Supabase backend is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
        },
        { status: 503 }
      );
    }

    if (!isCashfreeConfigured()) {
      return NextResponse.json(
        {
          error:
            "Cashfree credentials (CASHFREE_APP_ID / CASHFREE_SECRET_KEY) are not configured yet.",
        },
        { status: 503 }
      );
    }

    const body = (await request.json()) as {
      items?: IncomingCartItem[];
      shippingAddress?: ShippingAddress;
      couponCode?: string;
      customerNotes?: string;
      checkoutMode?: "bag" | "buy_now";
    };

    const items = Array.isArray(body.items) ? body.items : [];
    const addr = body.shippingAddress;

    if (items.length === 0) {
      return NextResponse.json({ error: "Your bag is empty." }, { status: 400 });
    }

    if (!addr) {
      return NextResponse.json(
        { error: "Shipping address is required." },
        { status: 400 }
      );
    }

    const fullName = String(addr.fullName || "").trim();
    const email = String(addr.email || "").trim().toLowerCase();
    const phone = cleanPhone(String(addr.phone || ""));
    const line1 = String(addr.line1 || "").trim();
    const line2 = String(addr.line2 || "").trim();
    const city = String(addr.city || "").trim();
    const state = String(addr.state || "").trim();
    const pincode = String(addr.pincode || "").replace(/\D/g, "");

    if (!fullName || !line1 || !city || !state) {
      return NextResponse.json(
        { error: "Complete your full name and street address." },
        { status: 400 }
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }
    if (!/^[6-9]\d{9}$/.test(phone)) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }
    if (!/^\d{6}$/.test(pincode)) {
      return NextResponse.json(
        { error: "Enter a valid 6-digit pincode." },
        { status: 400 }
      );
    }

    const [{ products, settings, dataSource }, session] = await Promise.all([
      getStorefrontData(),
      getAuthenticatedSession(),
    ]);
    const productBySlug = new Map(products.map((p) => [p.slug, p]));

    // Fetch live variant stock for ordered products so rapid purchases never read stale 60s cached stock
    const orderedProductIds = items
      .map((i) => productBySlug.get(String(i.slug || "").trim())?.id)
      .filter((id): id is string => Boolean(id));

    const liveVariantMap = new Map<
      string,
      { isActive: boolean; stockQty: number; priceOverrideInr: number | null }
    >();
    if (dataSource === "supabase" && orderedProductIds.length > 0) {
      const { data: liveVars } = await adminDb
        .from("product_variants")
        .select("product_id, size, stock_qty, price_override_inr, is_active")
        .in("product_id", orderedProductIds);

      for (const lv of liveVars || []) {
        liveVariantMap.set(`${lv.product_id}:${lv.size}`, {
          isActive: Boolean(lv.is_active ?? true),
          stockQty: Number(lv.stock_qty ?? 0),
          priceOverrideInr:
            lv.price_override_inr !== null && lv.price_override_inr !== undefined
              ? Number(lv.price_override_inr)
              : null,
        });
      }
    }

    let subtotalInr = 0;
    const verifiedItems: Array<{
      productId: string | null;
      productSlug: string;
      productName: string;
      size: ProductSize;
      quantity: number;
      unitPriceInr: number;
      lineTotalInr: number;
      imageUrl: string;
    }> = [];

    for (const rawItem of items) {
      const slug = String(rawItem.slug || "").trim();
      const size = rawItem.size;
      const qty = Math.floor(Number(rawItem.quantity ?? 0));

      if (!VALID_SIZES.has(size) || qty < 1 || qty > 20) {
        return NextResponse.json(
          { error: `Invalid item quantity or size for ${slug}.` },
          { status: 400 }
        );
      }

      const product = productBySlug.get(slug);
      if (!product) {
        return NextResponse.json(
          { error: `Product "${slug}" is unavailable.` },
          { status: 400 }
        );
      }

      const liveVar = product.id
        ? liveVariantMap.get(`${product.id}:${size}`)
        : undefined;
      const fallbackVar = product.variants?.find((v) => v.size === size);
      const variant = liveVar ?? fallbackVar;
      if (variant) {
        if (!variant.isActive) {
          return NextResponse.json(
            { error: `${product.name} in size ${size} is currently unavailable.` },
            { status: 400 }
          );
        }
        if (variant.stockQty < qty) {
          return NextResponse.json(
            {
              error:
                variant.stockQty === 0
                  ? `${product.name} (${size}) is sold out.`
                  : `Only ${variant.stockQty} left for ${product.name} (${size}).`,
            },
            { status: 400 }
          );
        }
      }

      const unitPrice = variant?.priceOverrideInr ?? product.priceInr;
      const lineTotal = unitPrice * qty;
      subtotalInr += lineTotal;

      verifiedItems.push({
        productId: product.id || null,
        productSlug: product.slug,
        productName: product.name,
        size,
        quantity: qty,
        unitPriceInr: unitPrice,
        lineTotalInr: lineTotal,
        imageUrl: product.primaryImage,
      });
    }

    let appliedCouponCode: string | null = null;
    let discountInr = 0;
    const rawCoupon = typeof body.couponCode === "string" ? body.couponCode.trim() : "";

    if (rawCoupon) {
      const couponCheck = await validateCouponServer(
        adminDb,
        rawCoupon,
        subtotalInr
      );
      if (!couponCheck.valid) {
        return NextResponse.json(
          { error: couponCheck.message },
          { status: 400 }
        );
      }
      appliedCouponCode = couponCheck.code;
      discountInr = couponCheck.discountInr;
    }

    const discountedSubtotal = Math.max(0, subtotalInr - discountInr);
    const shippingInr =
      discountedSubtotal >= settings.freeShippingThresholdInr
        ? 0
        : settings.shippingFeeInr;
    const totalInr = Math.max(1, discountedSubtotal + shippingInr);

    const orderNumber = makeOrderNumber();
    const cashfreeOrderId = `cf_${orderNumber.replace(/[^A-Z0-9]/gi, "_")}`;

    const shippingPayload: ShippingAddress = {
      fullName,
      phone,
      email,
      line1,
      line2,
      city,
      state,
      pincode,
    };

    const { data: createdOrder, error: orderErr } = await adminDb
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: session.userId,
        customer_name: fullName,
        customer_email: email,
        customer_phone: phone,
        shipping_address: shippingPayload,
        subtotal_inr: subtotalInr,
        discount_inr: discountInr,
        shipping_inr: shippingInr,
        total_inr: totalInr,
        coupon_code: appliedCouponCode,
        payment_status: "pending",
        fulfillment_status: "pending",
        customer_notes: body.customerNotes ? String(body.customerNotes).slice(0, 500) : null,
        cashfree_order_id: cashfreeOrderId,
      })
      .select("id, order_number, cashfree_order_id")
      .single();

    if (orderErr || !createdOrder) {
      return NextResponse.json(
        { error: orderErr?.message || "Failed to initialize order." },
        { status: 500 }
      );
    }

    const { error: itemsErr } = await adminDb.from("order_items").insert(
      verifiedItems.map((it) => ({
        order_id: createdOrder.id,
        product_id: it.productId,
        product_slug: it.productSlug,
        product_name: it.productName,
        size: it.size,
        quantity: it.quantity,
        unit_price_inr: it.unitPriceInr,
        line_total_inr: it.lineTotalInr,
        image_url: it.imageUrl,
      }))
    );

    if (itemsErr) {
      return NextResponse.json({ error: itemsErr.message }, { status: 500 });
    }

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL?.trim() || new URL(request.url).origin;

    const statusFlowParam =
      body.checkoutMode === "buy_now" ? "&flow=buy_now" : "";

    const cfOrder = await createCashfreeOrder({
      orderId: cashfreeOrderId,
      orderAmountInr: totalInr,
      customerId: session.userId || `guest_${phone}`,
      customerName: fullName,
      customerPhone: phone,
      customerEmail: email,
      returnUrl: `${origin}/checkout/status?order_id={order_id}${statusFlowParam}`,
      notifyUrl: `${origin}/api/webhooks/cashfree`,
      orderNote: `Nohara Order ${orderNumber}`,
    });

    await Promise.all([
      adminDb
        .from("orders")
        .update({ cashfree_session_id: cfOrder.payment_session_id })
        .eq("id", createdOrder.id),
      adminDb.from("order_events").insert({
        order_id: createdOrder.id,
        actor_user_id: session.userId,
        event_type: "order_created",
        summary: `Order ${orderNumber} created (₹${totalInr.toLocaleString("en-IN")})`,
      }),
      adminDb.from("analytics_events").insert({
        user_id: session.userId,
        event_type: "checkout_started",
        path: "/checkout",
        metadata: { order_number: orderNumber, total_inr: totalInr },
      }),
      // Persist shipping details to customer profile for faster future checkouts
      session.userId
        ? adminDb
            .from("profiles")
            .update({
              full_name: fullName,
              phone,
              default_address: shippingPayload,
            })
            .eq("id", session.userId)
        : Promise.resolve(null),
    ]);

    return NextResponse.json({
      orderId: createdOrder.id,
      orderNumber,
      cashfreeOrderId,
      paymentSessionId: cfOrder.payment_session_id,
      totalInr,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Checkout creation failed" },
      { status: 500 }
    );
  }
}
