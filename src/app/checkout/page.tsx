"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Bank,
  CaretDown,
  CheckCircle,
  CreditCard,
  Lock,
  MapPin,
  Minus,
  Plus,
  Tag,
  Trash,
  Truck,
  User,
  Wallet,
  ShoppingBagOpen,
} from "@phosphor-icons/react";
import { useBag, type BagItem } from "@/context/BagContext";
import { useStore } from "@/context/StoreContext";
import { formatInr, type ProductSize, type ShippingAddress } from "@/lib/types";

function UpiMark() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M5 4l7 8-7 8h4l7-8-7-8H5z" fill="#FF6B00" />
      <path d="M11 4l7 8-7 8h4l7-8-7-8h-4z" fill="#138808" />
    </svg>
  );
}

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

function CheckoutPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const bag = useBag();
  const { products, profile, settings, trackEvent } = useStore();

  const buyNowSlug = searchParams.get("buy_now")?.trim() || "";
  const buyNowSizeParam = searchParams
    .get("size")
    ?.trim()
    .toUpperCase() as ProductSize | undefined;

  const isBuyNow = Boolean(buyNowSlug);
  const [buyNowQty, setBuyNowQty] = useState(1);
  const [buyNowCouponCode, setBuyNowCouponCode] = useState<string | null>(null);
  const [buyNowDiscountInr, setBuyNowDiscountInr] = useState(0);
  const [buyNowCouponMessage, setBuyNowCouponMessage] = useState<string | null>(
    null
  );
  const [buyNowCouponBusy, setBuyNowCouponBusy] = useState(false);

  const [addressOverrides, setAddressOverrides] = useState<
    Partial<ShippingAddress>
  >({});
  const [customerNotes, setCustomerNotes] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [summaryOpen, setSummaryOpen] = useState(true);
  const [couponsOpen, setCouponsOpen] = useState(false);
  const [loadingCoupons, setLoadingCoupons] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState<
    Array<{
      code: string;
      description: string;
      discountType: "percent" | "fixed";
      discountValue: number;
      minOrderInr: number;
      maxDiscountInr: number | null;
    }> | null
  >(null);

  const buyNowProduct = useMemo(
    () => (isBuyNow ? products.find((p) => p.slug === buyNowSlug) ?? null : null),
    [isBuyNow, products, buyNowSlug]
  );

  const buyNowSize: ProductSize = useMemo(() => {
    if (!buyNowProduct) return "M";
    if (buyNowSizeParam && buyNowProduct.sizes.includes(buyNowSizeParam)) {
      return buyNowSizeParam;
    }
    return buyNowProduct.sizes[0] ?? "M";
  }, [buyNowProduct, buyNowSizeParam]);

  const buyNowVariant = useMemo(
    () => buyNowProduct?.variants?.find((v) => v.size === buyNowSize) ?? null,
    [buyNowProduct, buyNowSize]
  );

  const buyNowOutOfStock = Boolean(
    buyNowProduct &&
      buyNowVariant &&
      (!buyNowVariant.isActive || buyNowVariant.stockQty <= 0)
  );
  const buyNowMaxQty = buyNowVariant ? Math.max(1, buyNowVariant.stockQty) : 10;

  const buyNowItems: BagItem[] = useMemo(() => {
    if (!isBuyNow || !buyNowProduct || buyNowOutOfStock) return [];
    const unitPrice =
      buyNowVariant?.priceOverrideInr ?? buyNowProduct.priceInr;
    const clampedQty = Math.min(Math.max(1, buyNowQty), buyNowMaxQty);
    return [
      {
        slug: buyNowProduct.slug,
        name: buyNowProduct.name,
        size: buyNowSize,
        quantity: clampedQty,
        image: buyNowProduct.primaryImage,
        priceInr: unitPrice,
        priceLabel: formatInr(unitPrice),
      },
    ];
  }, [
    isBuyNow,
    buyNowProduct,
    buyNowOutOfStock,
    buyNowVariant,
    buyNowSize,
    buyNowQty,
    buyNowMaxQty,
  ]);

  const items = isBuyNow ? buyNowItems : bag.items;
  const subtotalInr = isBuyNow
    ? items.reduce((s, it) => s + (it.priceInr ?? 1499) * it.quantity, 0)
    : bag.subtotalInr;

  const validateExpressCoupon = useCallback(
    async (codeToCheck: string, amountInr: number) => {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: codeToCheck, subtotalInr: amountInr }),
      });
      return (await res.json()) as {
        valid: boolean;
        code: string;
        discountInr: number;
        message: string;
      };
    },
    []
  );

  useEffect(() => {
    if (!isBuyNow || !buyNowCouponCode || subtotalInr <= 0) return;
    let cancelled = false;
    validateExpressCoupon(buyNowCouponCode, subtotalInr)
      .then((data) => {
        if (cancelled) return;
        setBuyNowDiscountInr(data.valid ? data.discountInr : 0);
        setBuyNowCouponMessage(data.message);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isBuyNow, buyNowCouponCode, subtotalInr, validateExpressCoupon]);

  const discountInr = isBuyNow
    ? buyNowCouponCode && subtotalInr > 0
      ? buyNowDiscountInr
      : 0
    : bag.discountInr;
  const discountedSubtotal = Math.max(0, subtotalInr - discountInr);
  const shippingInr = isBuyNow
    ? items.length === 0
      ? 0
      : discountedSubtotal >= settings.freeShippingThresholdInr
        ? 0
        : settings.shippingFeeInr
    : bag.shippingInr;
  const totalInr = isBuyNow
    ? items.length === 0
      ? 0
      : discountedSubtotal + shippingInr
    : bag.totalInr;

  const couponCode = isBuyNow ? buyNowCouponCode : bag.couponCode;
  const couponMessage = isBuyNow ? buyNowCouponMessage : bag.couponMessage;
  const couponBusy = isBuyNow ? buyNowCouponBusy : bag.couponBusy;

  const removeCoupon = () => {
    if (isBuyNow) {
      setBuyNowCouponCode(null);
      setBuyNowDiscountInr(0);
      setBuyNowCouponMessage(null);
    } else {
      bag.removeCoupon();
    }
  };

  const address: ShippingAddress = {
    fullName:
      addressOverrides.fullName ??
      profile?.defaultAddress?.fullName ??
      profile?.fullName ??
      "",
    phone:
      addressOverrides.phone ??
      profile?.defaultAddress?.phone ??
      profile?.phone ??
      "",
    email:
      addressOverrides.email ??
      profile?.defaultAddress?.email ??
      profile?.email ??
      "",
    line1: addressOverrides.line1 ?? profile?.defaultAddress?.line1 ?? "",
    line2: addressOverrides.line2 ?? profile?.defaultAddress?.line2 ?? "",
    city: addressOverrides.city ?? profile?.defaultAddress?.city ?? "",
    state: addressOverrides.state ?? profile?.defaultAddress?.state ?? "Kerala",
    pincode:
      addressOverrides.pincode ?? profile?.defaultAddress?.pincode ?? "",
  };

  const updateAddressField = <K extends keyof ShippingAddress>(
    key: K,
    value: ShippingAddress[K]
  ) => {
    setAddressOverrides((prev) => ({ ...prev, [key]: value }));
  };

  const applyPromoCode = async (rawCode: string) => {
    const cleaned = rawCode.trim().toUpperCase();
    if (!cleaned) return;
    if (isBuyNow) {
      setBuyNowCouponBusy(true);
      try {
        const data = await validateExpressCoupon(cleaned, subtotalInr);
        if (data.valid) {
          setBuyNowCouponCode(data.code);
          setBuyNowDiscountInr(data.discountInr);
          setBuyNowCouponMessage(data.message);
          trackEvent({
            eventType: "coupon_applied",
            metadata: { code: data.code, subtotalInr, mode: "buy_now" },
          });
          setPromoMsg({ ok: true, text: data.message });
          setPromoInput("");
          setCouponsOpen(false);
        } else {
          setBuyNowCouponCode(null);
          setBuyNowDiscountInr(0);
          setBuyNowCouponMessage(data.message);
          setPromoMsg({ ok: false, text: data.message });
        }
      } catch {
        setPromoMsg({ ok: false, text: "Could not validate coupon right now." });
      } finally {
        setBuyNowCouponBusy(false);
      }
      return;
    }

    const res = await bag.applyCoupon(cleaned);
    setPromoMsg({ ok: res.ok, text: res.message });
    if (res.ok) {
      setPromoInput("");
      setCouponsOpen(false);
    }
  };

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    await applyPromoCode(promoInput);
  };

  const handleToggleCoupons = async () => {
    const nextOpen = !couponsOpen;
    setCouponsOpen(nextOpen);
    if (nextOpen && availableCoupons === null && !loadingCoupons) {
      setLoadingCoupons(true);
      try {
        const res = await fetch("/api/coupons/validate", { cache: "no-store" });
        const data = (await res.json()) as {
          coupons?: NonNullable<typeof availableCoupons>;
        };
        setAvailableCoupons(data.coupons || []);
      } catch {
        setAvailableCoupons([]);
      } finally {
        setLoadingCoupons(false);
      }
    }
  };

  const handlePayNow = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({
            slug: i.slug,
            size: i.size,
            quantity: i.quantity,
          })),
          shippingAddress: address,
          couponCode: couponCode || undefined,
          customerNotes: customerNotes || undefined,
          checkoutMode: isBuyNow ? "buy_now" : "bag",
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        cashfreeOrderId?: string;
        paymentSessionId?: string;
      };

      if (!res.ok || !data.paymentSessionId || !data.cashfreeOrderId) {
        setErrorMsg(data.error || "Unable to initiate Cashfree checkout.");
        return;
      }

      const { load } = await import("@cashfreepayments/cashfree-js");
      const cashfree = await load({
        mode:
          process.env.NEXT_PUBLIC_CASHFREE_ENV === "production"
            ? "production"
            : "sandbox",
      });

      const result = (await cashfree.checkout({
        paymentSessionId: data.paymentSessionId,
        redirectTarget: "_modal",
      })) as {
        error?: { message?: string };
        redirect?: boolean;
        paymentDetails?: unknown;
      };

      if (result?.error) {
        setErrorMsg(
          result.error.message || "Payment was cancelled or could not complete."
        );
        return;
      }

      router.push(
        `/checkout/status?order_id=${encodeURIComponent(data.cashfreeOrderId)}${
          isBuyNow ? "&flow=buy_now" : ""
        }`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Payment initialization failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="py-20 px-4 max-w-lg mx-auto text-center">
        <ShoppingBagOpen size={36} className="text-[#42050A] mx-auto mb-3" />
        <h1 className="font-editorial heading-3 text-[#141211]">
          {isBuyNow ? "Selected piece is unavailable" : "Your bag is empty"}
        </h1>
        <p className="body-6 text-[#5C554F] mt-2">
          {isBuyNow
            ? "The selected kurti or size may be sold out or unavailable."
            : "Add short kurtis to your bag before proceeding to checkout."}
        </p>
        <div className="flex flex-wrap justify-center gap-3 mt-6">
          <Link href="/collection" className="btn-main button-md">
            Browse collection
          </Link>
          {isBuyNow && bag.items.length > 0 && (
            <Link href="/checkout" className="btn-secondary button-md">
              Checkout bag ({bag.totalCount})
            </Link>
          )}
        </div>
      </div>
    );
  }

  const currentCheckoutPath = isBuyNow
    ? `/checkout?buy_now=${encodeURIComponent(buyNowSlug)}&size=${encodeURIComponent(buyNowSize)}`
    : "/checkout";

  const remainingForFreeShipping = Math.max(
    0,
    settings.freeShippingThresholdInr - discountedSubtotal
  );
  const freeShippingProgressPct = Math.min(
    100,
    Math.round(
      (discountedSubtotal / Math.max(1, settings.freeShippingThresholdInr)) * 100
    )
  );

  const getItemMaxQty = (slug: string, size: ProductSize) => {
    const prod = products.find((p) => p.slug === slug);
    const variant = prod?.variants?.find((v) => v.size === size);
    return variant ? Math.max(1, variant.stockQty) : 10;
  };

  return (
    <div className="pt-5 pb-24 sm:pt-10 lg:pb-16 px-3.5 sm:px-8 max-w-6xl mx-auto">
      {/* Top navigation & trust row */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 mb-4 sm:mb-6">
        <Link
          href={isBuyNow && buyNowProduct ? `/products/${buyNowProduct.slug}` : "/collection"}
          className="inline-flex items-center gap-2 caption-4 text-[#141211] hover:text-[#42050A] focus-ring"
        >
          <ArrowLeft size={14} />
          <span>{isBuyNow ? "Back to product" : "Continue shopping"}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          {isBuyNow && bag.items.length > 0 && (
            <Link
              href="/checkout"
              className="caption-5 sm:caption-4 text-[#5C554F] hover:text-[#42050A] underline underline-offset-4"
            >
              Checkout saved bag ({bag.totalCount})
            </Link>
          )}
          {!profile && (
            <Link
              href={`/login?next=${encodeURIComponent(currentCheckoutPath)}`}
              className="caption-5 sm:caption-4 text-[#42050A] underline underline-offset-4"
            >
              Sign in for faster checkout
            </Link>
          )}
        </div>
      </div>

      {/* Editorial Title + Step Progress Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 mb-5 sm:mb-7 border-b border-[#E6DDD1]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="caption-5 tracking-[0.2em] uppercase text-[#42050A]">
              {isBuyNow ? "EXPRESS CHECKOUT" : "SECURE CHECKOUT"}
            </span>
            {isBuyNow && (
              <span className="px-2 py-0.5 rounded-full bg-[#FAF7F2] border border-[#E6DDD1] text-[10px] uppercase tracking-wider text-[#42050A]">
                Direct Buy Now
              </span>
            )}
          </div>
          <h1 className="font-editorial heading-3 sm:heading-2 text-[#141211] mt-1">
            {isBuyNow ? "Complete your order" : "Review & complete order"}
          </h1>
        </div>

        {/* 3-Step Indicator */}
        <div
          aria-label="Checkout progress"
          className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-[#5C554F]"
        >
          <span className="inline-flex items-center gap-1 text-[#1D5C31] font-medium">
            <CheckCircle size={14} weight="fill" aria-hidden="true" />
            <span>Bag</span>
          </span>
          <span aria-hidden="true" className="text-[#C9BEB0]">/</span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#42050A] text-[#FAF7F2] font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-[#DFBE8E]" aria-hidden="true" />
            <span>Delivery</span>
          </span>
          <span aria-hidden="true" className="text-[#C9BEB0]">/</span>
          <span className="inline-flex items-center gap-1 text-[#827A73]">
            <Lock size={12} aria-hidden="true" />
            <span>Payment</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-start">
        {/* Left Column: Structured 3-Section Checkout Form */}
        <form
          id="checkout-form"
          onSubmit={handlePayNow}
          className="order-2 lg:order-1 lg:col-span-7 flex flex-col gap-4 sm:gap-5"
        >
          {/* Card 1: Contact Information */}
          <section className="p-4 sm:p-6 rounded-xl sm:rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1] shadow-soft flex flex-col gap-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#F3ECE1]">
              <span className="w-7 h-7 rounded-full bg-[#FAF7F2] border border-[#E6DDD1] text-[#42050A] inline-flex items-center justify-center shrink-0">
                <User size={14} weight="regular" aria-hidden="true" />
              </span>
              <div>
                <h2 className="title-3 text-[#141211]">1. Contact information</h2>
                <p className="text-[11px] text-[#5C554F]">
                  Order confirmation & Cashfree receipt will be sent here
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div>
                <label className="caption-5 block mb-1 text-[#141211]">
                  Full name *
                </label>
                <input
                  type="text"
                  autoComplete="name"
                  required
                  value={address.fullName}
                  onChange={(e) => updateAddressField("fullName", e.target.value)}
                  placeholder="Full name"
                  className="w-full px-3 py-2.5 rounded-lg border border-[#D4C8B8] bg-[#FAF7F2]/40 text-base sm:text-sm focus:bg-[#FFFFFF] focus-ring transition-colors"
                />
              </div>

              <div>
                <label className="caption-5 block mb-1 text-[#141211]">
                  Mobile number *
                </label>
                <div className="flex items-center rounded-lg border border-[#D4C8B8] bg-[#FAF7F2]/40 focus-within:bg-[#FFFFFF] focus-within:ring-2 focus-within:ring-[#42050A] focus-within:ring-offset-1 transition-colors overflow-hidden">
                  <span className="px-2.5 py-2.5 text-xs font-numeric font-medium text-[#5C554F] bg-[#FAF7F2] border-r border-[#E6DDD1] select-none">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    value={address.phone}
                    onChange={(e) => updateAddressField("phone", e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full px-3 py-2.5 bg-transparent text-base sm:text-sm focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="caption-5 block mb-1 text-[#141211]">
                Email address *
              </label>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                value={address.email}
                onChange={(e) => updateAddressField("email", e.target.value)}
                placeholder="Email address"
                className="w-full px-3 py-2.5 rounded-lg border border-[#D4C8B8] bg-[#FAF7F2]/40 text-base sm:text-sm focus:bg-[#FFFFFF] focus-ring transition-colors"
              />
            </div>
          </section>

          {/* Card 2: Shipping Address */}
          <section className="p-4 sm:p-6 rounded-xl sm:rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1] shadow-soft flex flex-col gap-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#F3ECE1]">
              <span className="w-7 h-7 rounded-full bg-[#FAF7F2] border border-[#E6DDD1] text-[#42050A] inline-flex items-center justify-center shrink-0">
                <MapPin size={14} weight="regular" aria-hidden="true" />
              </span>
              <div>
                <h2 className="title-3 text-[#141211]">2. Delivery address</h2>
                <p className="text-[11px] text-[#5C554F]">
                  Ships within {settings.shippingTimeline}
                </p>
              </div>
            </div>

            <div>
              <label className="caption-5 block mb-1 text-[#141211]">
                House / Street / Building *
              </label>
              <input
                type="text"
                autoComplete="street-address"
                required
                value={address.line1}
                onChange={(e) => updateAddressField("line1", e.target.value)}
                placeholder="House no., building, street, locality"
                className="w-full px-3 py-2.5 rounded-lg border border-[#D4C8B8] bg-[#FAF7F2]/40 text-base sm:text-sm focus:bg-[#FFFFFF] focus-ring transition-colors"
              />
            </div>

            <div>
              <label className="caption-5 block mb-1 text-[#141211]">
                Apartment / Landmark (optional)
              </label>
              <input
                type="text"
                autoComplete="address-line2"
                value={address.line2 || ""}
                onChange={(e) => updateAddressField("line2", e.target.value)}
                placeholder="Apartment, suite, landmark"
                className="w-full px-3 py-2.5 rounded-lg border border-[#D4C8B8] bg-[#FAF7F2]/40 text-base sm:text-sm focus:bg-[#FFFFFF] focus-ring transition-colors"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              <div>
                <label className="caption-5 block mb-1 text-[#141211]">
                  City *
                </label>
                <input
                  type="text"
                  autoComplete="address-level2"
                  required
                  value={address.city}
                  onChange={(e) => updateAddressField("city", e.target.value)}
                  placeholder="City"
                  className="w-full px-3 py-2.5 rounded-lg border border-[#D4C8B8] bg-[#FAF7F2]/40 text-base sm:text-sm focus:bg-[#FFFFFF] focus-ring transition-colors"
                />
              </div>

              <div>
                <label className="caption-5 block mb-1 text-[#141211]">
                  Pincode *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  required
                  maxLength={6}
                  value={address.pincode}
                  onChange={(e) =>
                    updateAddressField("pincode", e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="6-digit pincode"
                  className="w-full px-3 py-2.5 rounded-lg border border-[#D4C8B8] bg-[#FAF7F2]/40 text-base sm:text-sm font-numeric focus:bg-[#FFFFFF] focus-ring transition-colors"
                />
              </div>

              <div className="col-span-2 sm:col-span-1">
                <label className="caption-5 block mb-1 text-[#141211]">
                  State *
                </label>
                <select
                  autoComplete="address-level1"
                  value={address.state}
                  onChange={(e) => updateAddressField("state", e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#D4C8B8] bg-[#FAF7F2]/40 text-base sm:text-sm focus:bg-[#FFFFFF] focus-ring transition-colors"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="caption-5 block mb-1 text-[#141211]">
                Delivery / Fit note (optional)
              </label>
              <textarea
                rows={2}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="Delivery or fit note"
                className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FAF7F2]/40 text-base sm:text-sm focus:bg-[#FFFFFF] focus-ring transition-colors"
              />
            </div>
          </section>

          {/* Card 3: Shipping & Payment Method Overview */}
          <section className="p-4 sm:p-6 rounded-xl sm:rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col gap-3.5">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-[#FFFFFF] border border-[#E6DDD1] text-[#42050A] inline-flex items-center justify-center shrink-0">
                <CreditCard size={14} weight="regular" aria-hidden="true" />
              </span>
              <h2 className="title-3 text-[#141211]">3. Shipping & payment</h2>
            </div>

            <div className="p-3 rounded-xl bg-[#FFFFFF] border border-[#E6DDD1] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Truck size={18} className="text-[#42050A] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-[#141211]">
                    Standard Domestic Delivery
                  </p>
                  <p className="text-[11px] text-[#5C554F]">
                    Estimated {settings.shippingTimeline}
                  </p>
                </div>
              </div>
              <span
                className={`text-xs font-numeric font-semibold shrink-0 px-2.5 py-0.5 rounded-full ${
                  shippingInr === 0
                    ? "bg-[#EBF6EE] text-[#1D5C31]"
                    : "text-[#141211]"
                }`}
              >
                {shippingInr === 0 ? "FREE" : formatInr(shippingInr)}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-[#FFFFFF] border border-[#E6DDD1] flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-medium text-[#141211]">
                  Cashfree Secure Checkout
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#1D5C31] font-medium">
                  <Lock size={11} weight="bold" aria-hidden="true" />
                  <span>Encrypted</span>
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FAF7F2] border border-[#E6DDD1] text-[10px] sm:text-[11px] text-[#141211]">
                  <UpiMark />
                  <span>UPI · GPay / PhonePe</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FAF7F2] border border-[#E6DDD1] text-[10px] sm:text-[11px] text-[#141211]">
                  <CreditCard size={13} className="text-[#42050A] shrink-0" aria-hidden="true" />
                  <span>Credit &amp; Debit Cards</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FAF7F2] border border-[#E6DDD1] text-[10px] sm:text-[11px] text-[#141211]">
                  <Bank size={13} className="text-[#42050A] shrink-0" aria-hidden="true" />
                  <span>Netbanking</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FAF7F2] border border-[#E6DDD1] text-[10px] sm:text-[11px] text-[#141211]">
                  <Wallet size={13} className="text-[#42050A] shrink-0" aria-hidden="true" />
                  <span>Wallets</span>
                </span>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-[#FBECEC] border border-[#E8BFC2] text-xs text-[#8B1A22]"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="hidden lg:flex btn-main button-md w-full justify-center py-3.5 disabled:opacity-60"
            >
              <Lock size={16} weight="bold" aria-hidden="true" />
              <span className="font-numeric">
                {submitting
                  ? "Connecting Cashfree Checkout..."
                  : `Pay ${formatInr(totalInr)} securely`}
              </span>
            </button>

            <p className="inline-flex items-center justify-center text-center gap-1.5 text-xs text-[#5C554F]">
              <span>Powered by</span>
              <Image
                src="/brand/cashfree-logo.png"
                alt="Cashfree"
                width={84}
                height={14}
                className="h-3.5 w-auto object-contain"
              />
            </p>
          </section>
        </form>

        {/* Right Column: Luxury Order Summary Card */}
        <aside className="order-1 lg:order-2 lg:col-span-5 lg:sticky lg:top-24 p-4 sm:p-6 rounded-xl sm:rounded-2xl bg-[#FFFFFF] border border-[#E6DDD1] shadow-soft flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F3ECE1]">
            <h2 className="font-editorial heading-5 text-[#141211]">
              Order Summary ({items.reduce((s, i) => s + i.quantity, 0)})
            </h2>
            <button
              type="button"
              onClick={() => setSummaryOpen((prev) => !prev)}
              aria-expanded={summaryOpen}
              className="lg:hidden inline-flex items-center gap-1.5 text-xs font-medium text-[#42050A] cursor-pointer"
            >
              <span className="font-numeric font-semibold">{formatInr(totalInr)}</span>
              <CaretDown
                size={14}
                className={`transition-transform duration-200 ${
                  summaryOpen ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>

          <div className={`${summaryOpen ? "flex" : "hidden"} lg:flex flex-col gap-4`}>
            {/* Free shipping progress indicator */}
            <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-[#141211] font-medium">
                  <Truck size={13} className="text-[#42050A] shrink-0" aria-hidden="true" />
                  {remainingForFreeShipping === 0 ? (
                    <span className="text-[#1D5C31]">
                      Free domestic shipping unlocked
                    </span>
                  ) : (
                    <span>
                      Add{" "}
                      <strong className="font-numeric text-[#42050A]">
                        {formatInr(remainingForFreeShipping)}
                      </strong>{" "}
                      more for free shipping
                    </span>
                  )}
                </span>
                <span className="font-numeric text-[10px] text-[#827A73]">
                  {freeShippingProgressPct}%
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#EFE6D8] overflow-hidden">
                <div
                  style={{ width: `${freeShippingProgressPct}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    remainingForFreeShipping === 0 ? "bg-[#1D5C31]" : "bg-[#42050A]"
                  }`}
                />
              </div>
            </div>

            <ul className="flex flex-col gap-3 max-h-[340px] overflow-y-auto pr-1">
              {items.map((item) => {
                const maxQty = isBuyNow
                  ? buyNowMaxQty
                  : getItemMaxQty(item.slug, item.size);
                return (
                  <li
                    key={`${item.slug}-${item.size}`}
                    className="flex items-start gap-3 pb-3 border-b border-[#E8E2D9] last:border-0 last:pb-0"
                  >
                    <Link
                      href={`/products/${item.slug}`}
                      aria-label={`View ${item.name}`}
                      className="relative w-16 h-20 rounded-lg overflow-hidden shrink-0 bg-[#FAF7F2] border border-[#E6DDD1] hover:opacity-90 transition-opacity"
                    >
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="72px"
                        className="object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/products/${item.slug}`}
                        className="text-sm font-medium text-[#141211] hover:text-[#42050A] transition-colors truncate block"
                      >
                        {item.name}
                      </Link>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-[#5C554F]">
                        <span className="px-1.5 py-0.5 rounded bg-[#FAF7F2] border border-[#E6DDD1] text-[10px] font-medium text-[#141211]">
                          Size {item.size}
                        </span>
                        <span className="font-numeric text-[11px]">
                          {formatInr(item.priceInr ?? 1499)} each
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mt-2">
                        <div className="inline-flex items-center rounded-lg border border-[#E6DDD1] bg-[#FAF7F2]">
                          <button
                            type="button"
                            onClick={() => {
                              if (isBuyNow) {
                                setBuyNowQty((q) => Math.max(1, q - 1));
                              } else {
                                bag.updateQuantity(item.slug, item.size, -1);
                              }
                            }}
                            disabled={item.quantity <= 1}
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="p-1.5 text-[#141211] hover:text-[#42050A] disabled:opacity-35 cursor-pointer"
                          >
                            <Minus size={12} weight="bold" />
                          </button>
                          <span className="px-2.5 text-xs font-numeric font-semibold text-[#141211]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              if (isBuyNow) {
                                setBuyNowQty((q) => Math.min(maxQty, q + 1));
                              } else {
                                bag.updateQuantity(item.slug, item.size, 1);
                              }
                            }}
                            disabled={item.quantity >= maxQty}
                            aria-label={`Increase quantity of ${item.name}`}
                            className="p-1.5 text-[#141211] hover:text-[#42050A] disabled:opacity-35 cursor-pointer"
                          >
                            <Plus size={12} weight="bold" />
                          </button>
                        </div>

                        {!isBuyNow && (
                          <button
                            type="button"
                            onClick={() => bag.removeItem(item.slug, item.size)}
                            aria-label={`Remove ${item.name} from checkout`}
                            className="p-1.5 rounded-lg text-[#827A73] hover:text-[#8B1A22] hover:bg-[#FBECEC]/60 transition-colors cursor-pointer"
                          >
                            <Trash size={13} />
                          </button>
                        )}
                      </div>
                    </div>

                    <span className="text-sm font-numeric font-semibold text-[#141211] shrink-0">
                      {formatInr((item.priceInr ?? 1499) * item.quantity)}
                    </span>
                  </li>
                );
              })}
            </ul>

          {/* Coupon input */}
          {couponCode ? (
            <div className="px-3 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#42050A]/30 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Tag size={15} weight="fill" className="text-[#42050A]" />
                <div className="truncate text-xs">
                  <strong className="text-[#42050A]">{couponCode}</strong>
                  <span className="text-[#5C554F] ml-1.5">
                    {couponMessage}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  removeCoupon();
                  setPromoMsg(null);
                }}
                className="text-xs text-[#42050A] underline cursor-pointer"
              >
                Remove
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <form onSubmit={handleApplyPromo} className="flex gap-1.5">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="Coupon code"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-[#D4C8B8] text-sm sm:text-xs uppercase placeholder:normal-case focus-ring"
                />
                <button
                  type="submit"
                  disabled={couponBusy}
                  className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg border border-[#42050A]/30 bg-[#FFFFFF] text-[#42050A] text-xs font-medium hover:bg-[#42050A] hover:text-[#FAF7F2] transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                >
                  {couponBusy ? "..." : "Apply"}
                </button>
              </form>

              <button
                type="button"
                onClick={handleToggleCoupons}
                aria-expanded={couponsOpen}
                className="inline-flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-[#FAF7F2] border border-[#E6DDD1] text-[11px] text-[#42050A] hover:border-[#42050A]/40 transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Tag size={13} weight="regular" aria-hidden="true" />
                  <span>View available coupons</span>
                </span>
                <CaretDown
                  size={13}
                  className={`transition-transform duration-200 ${
                    couponsOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {couponsOpen && (
                <div className="flex flex-col gap-2 pt-1">
                  {loadingCoupons ? (
                    <p className="text-xs text-[#5C554F] px-1 py-2">
                      Loading available coupons...
                    </p>
                  ) : !availableCoupons || availableCoupons.length === 0 ? (
                    <p className="text-xs text-[#5C554F] px-1 py-2">
                      No active coupons available right now.
                    </p>
                  ) : (
                    availableCoupons.map((c) => {
                      const eligible = subtotalInr >= c.minOrderInr;
                      const needed = Math.max(0, c.minOrderInr - subtotalInr);
                      return (
                        <div
                          key={c.code}
                          className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#E6DDD1] flex items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-semibold text-xs text-[#42050A]">
                                {c.code}
                              </span>
                              <span className="text-[11px] font-numeric text-[#5C554F]">
                                · Min {formatInr(c.minOrderInr)}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#5C554F] mt-0.5 leading-snug">
                              {c.description}
                            </p>
                            {!eligible && (
                              <p className="text-[10px] font-numeric text-[#8B1A22] mt-0.5">
                                Add {formatInr(needed)} more to unlock
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={!eligible || couponBusy}
                            onClick={() => applyPromoCode(c.code)}
                            className="btn-main button-xsm px-3 py-1.5 shrink-0 disabled:opacity-45 disabled:cursor-not-allowed"
                          >
                            Apply
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}

          {promoMsg && !promoMsg.ok && (
            <p className="text-xs text-[#8B1A22]">{promoMsg.text}</p>
          )}
          </div>

          <div className="pt-3 border-t border-[#E8E2D9] flex flex-col gap-2 text-sm">
            <div className="flex justify-between text-[#5C554F]">
              <span>Subtotal</span>
              <span className="text-[#141211] font-numeric font-medium">
                {formatInr(subtotalInr)}
              </span>
            </div>
            {discountInr > 0 && (
              <div className="flex justify-between text-[#42050A] font-medium">
                <span>Discount ({couponCode})</span>
                <span className="font-numeric">-{formatInr(discountInr)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5C554F]">
              <span>Domestic Shipping</span>
              <span className="text-[#141211] font-numeric">
                {shippingInr === 0 ? "Free" : formatInr(shippingInr)}
              </span>
            </div>
            <div className="flex justify-between items-baseline pt-3 border-t border-[#E8E2D9] mt-1">
              <div>
                <span className="font-semibold text-[#141211]">Total Payable</span>
                <p className="text-[11px] text-[#827A73]">
                  Inclusive of {settings.gstPercent}% GST
                </p>
              </div>
              <span className="font-numeric text-lg sm:text-2xl font-semibold tracking-tight text-[#42050A]">
                {formatInr(totalInr)}
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile sticky Pay bar */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 px-3.5 py-2.5 bg-[#FAF7F2]/95 backdrop-blur-md border-t border-[#E6DDD1] shadow-[0_-8px_24px_-12px_rgba(20,18,17,0.18)] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-[#5C554F]">
            Total payable
          </p>
          <p className="font-numeric text-lg font-semibold text-[#42050A] leading-tight">
            {formatInr(totalInr)}
          </p>
        </div>
        <button
          type="submit"
          form="checkout-form"
          disabled={submitting}
          className="btn-main button-sm px-5 py-2.5 shrink-0 justify-center disabled:opacity-60"
        >
          <Lock size={14} weight="bold" aria-hidden="true" />
          <span>{submitting ? "Connecting..." : "Pay securely"}</span>
        </button>
      </div>

      {/* Centered payment loading overlay while Cashfree popup initializes */}
      {submitting && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-50 bg-[#141211]/35 backdrop-blur-md flex items-center justify-center px-4"
        >
          <div className="w-full max-w-xs rounded-2xl bg-[#FAF7F2]/95 border border-[#E6DDD1] shadow-2xl px-6 py-6 text-center flex flex-col items-center gap-3.5">
            <div className="relative w-12 h-12 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-2 border-[#E6DDD1]" />
              <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#42050A] border-r-[#42050A]/60 animate-spin" />
              <Lock
                size={18}
                weight="fill"
                className="text-[#42050A] animate-pulse"
                aria-hidden="true"
              />
            </div>

            <div className="flex flex-col gap-1">
              <p className="font-editorial text-lg font-medium text-[#141211] leading-snug">
                Loading payment...
              </p>
              <p className="text-xs text-[#5C554F]">
                Opening secure Cashfree checkout
              </p>
            </div>

            <div className="inline-flex items-center gap-1.5 pt-1 text-[11px] text-[#827A73]">
              <span>Powered by</span>
              <Image
                src="/brand/cashfree-logo.png"
                alt="Cashfree"
                width={72}
                height={12}
                className="h-3 w-auto object-contain opacity-90"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 px-4 text-center text-sm text-[#5C554F]">
          Loading checkout...
        </div>
      }
    >
      <CheckoutPageInner />
    </Suspense>
  );
}
