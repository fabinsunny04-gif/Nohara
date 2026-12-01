"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { CheckCircle, Clock, WarningCircle } from "@phosphor-icons/react";
import { useBag } from "@/context/BagContext";
import { formatInr, type OrderRecord } from "@/lib/types";

function CheckoutStatusInner() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order_id") || "";
  const flow = searchParams.get("flow") || "bag";
  const { clearBag } = useBag();
  const clearedRef = useRef(false);

  const [loading, setLoading] = useState(() => Boolean(orderId));
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState(() =>
    orderId ? "" : "Missing Cashfree order reference."
  );

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(
          `/api/checkout/verify?order_id=${encodeURIComponent(orderId)}`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as {
          order?: OrderRecord;
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok || !data.order) {
          setErrorMsg(data.error || "Unable to verify order.");
          return;
        }
        setOrder(data.order);
        if (
          data.order.paymentStatus === "paid" &&
          flow !== "buy_now" &&
          !clearedRef.current
        ) {
          clearedRef.current = true;
          clearBag();
        }
      } catch {
        if (!cancelled) {
          setErrorMsg("Network error checking payment status.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [orderId, flow, clearBag]);

  if (loading) {
    return (
      <div className="py-24 px-4 max-w-xl mx-auto text-center">
        <Clock size={36} className="text-[#42050A] mx-auto mb-3 animate-pulse" />
        <h1 className="font-editorial heading-3 text-[#141211]">
          Verifying your Cashfree payment...
        </h1>
        <p className="body-6 text-[#5C554F] mt-2">
          Confirming transaction status and updating inventory cleanly.
        </p>
      </div>
    );
  }

  if (errorMsg || !order) {
    return (
      <div className="py-20 px-4 max-w-xl mx-auto text-center">
        <WarningCircle size={36} className="text-[#8B1A22] mx-auto mb-3" />
        <h1 className="font-editorial heading-3 text-[#141211]">
          Could not verify order
        </h1>
        <p className="body-6 text-[#5C554F] mt-2">{errorMsg}</p>
        <div className="flex justify-center gap-3 mt-6">
          <Link href="/checkout" className="btn-main button-sm">
            Back to checkout
          </Link>
          <Link href="/account?tab=orders" className="btn-secondary button-sm">
            My orders
          </Link>
        </div>
      </div>
    );
  }

  const isPaid = order.paymentStatus === "paid";

  return (
    <div className="py-7 sm:py-16 px-3.5 sm:px-8 max-w-3xl mx-auto">
      <div className="p-4 sm:p-8 rounded-xl sm:rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] shadow-soft">
        <div className="flex items-start gap-3 sm:gap-4 pb-5 sm:pb-6 border-b border-[#E6DDD1]">
          {isPaid ? (
            <CheckCircle
              size={28}
              weight="fill"
              className="text-[#1D5C31] shrink-0 mt-0.5 sm:mt-1 sm:w-8 sm:h-8"
            />
          ) : order.paymentStatus === "pending" ? (
            <Clock
              size={28}
              weight="fill"
              className="text-[#805500] shrink-0 mt-0.5 sm:mt-1 sm:w-8 sm:h-8"
            />
          ) : (
            <WarningCircle
              size={28}
              weight="fill"
              className="text-[#8B1A22] shrink-0 mt-0.5 sm:mt-1 sm:w-8 sm:h-8"
            />
          )}

          <div className="min-w-0">
            <span className="caption-5 uppercase tracking-[0.16em] text-[#42050A] font-numeric">
              {order.orderNumber}
            </span>
            <h1 className="font-editorial heading-3 sm:heading-2 text-[#141211] mt-1">
              {isPaid
                ? "Thank you — your order is confirmed"
                : order.paymentStatus === "pending"
                  ? "Payment verification pending"
                  : "Payment did not complete"}
            </h1>
            <p className="text-xs sm:body-6 text-[#5C554F] mt-1.5">
              {isPaid
                ? `We received ${formatInr(order.totalInr)} via Cashfree. Your kurtis are now queued for dispatch.`
                : "You can retry payment from checkout or check status in a moment."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 sm:py-5 border-b border-[#E6DDD1] text-sm">
          <div>
            <p className="caption-5 uppercase tracking-wider text-[#827A73]">
              Delivery Address
            </p>
            <p className="font-medium text-[#141211] mt-1">
              {order.shippingAddress.fullName}
            </p>
            <p className="text-[#5C554F] text-xs mt-0.5 leading-relaxed">
              {order.shippingAddress.line1}
              {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ""}
              <br />
              {order.shippingAddress.city}, {order.shippingAddress.state} -{" "}
              {order.shippingAddress.pincode}
              <br />
              Phone: <span className="font-numeric">{order.customerPhone}</span>
            </p>
          </div>

          <div>
            <p className="caption-5 uppercase tracking-wider text-[#827A73]">
              Payment Summary
            </p>
            <div className="mt-1 flex flex-col gap-1 text-xs">
              <div className="flex justify-between">
                <span className="text-[#5C554F]">Subtotal</span>
                <span className="font-numeric">{formatInr(order.subtotalInr)}</span>
              </div>
              {order.discountInr > 0 && (
                <div className="flex justify-between text-[#42050A]">
                  <span>Coupon ({order.couponCode})</span>
                  <span className="font-numeric">-{formatInr(order.discountInr)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#5C554F]">Shipping</span>
                <span className="font-numeric">
                  {order.shippingInr === 0 ? "Free" : formatInr(order.shippingInr)}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-sm text-[#141211] pt-1">
                <span>Total</span>
                <span className="font-numeric">{formatInr(order.totalInr)}</span>
              </div>
              {order.cashfreePaymentId && (
                <p className="text-[11px] font-mono text-[#5C554F] mt-1 break-all">
                  Ref: {order.cashfreePaymentId}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="py-4 sm:py-5 flex flex-col gap-2.5">
          {(order.items || []).map((item, idx) => (
            <div
              key={item.id || `${item.productSlug}-${idx}`}
              className="flex items-center gap-3 p-2.5 rounded-lg bg-[#FFFFFF] border border-[#E8E2D9]"
            >
              {item.imageUrl && (
                <div className="relative w-12 h-16 rounded overflow-hidden shrink-0">
                  <Image
                    src={item.imageUrl}
                    alt={item.productName}
                    fill
                    sizes="60px"
                    className="object-cover"
                  />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#141211] truncate">
                  {item.productName}
                </p>
                <p className="text-xs text-[#5C554F]">
                  Size {item.size} × {item.quantity}
                </p>
              </div>
              <span className="text-sm font-numeric font-semibold shrink-0">
                {formatInr(item.lineTotalInr)}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-3 sm:pt-4 flex flex-col sm:flex-row gap-2.5 sm:gap-3">
          {!isPaid && (
            <Link href="/checkout" className="btn-main button-sm w-full sm:w-auto justify-center">
              Retry payment
            </Link>
          )}
          <Link href="/account" className="btn-main button-sm w-full sm:w-auto justify-center">
            My orders & receipts
          </Link>
          <Link href="/collection" className="btn-secondary button-sm w-full sm:w-auto justify-center">
            Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutStatusPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-sm text-[#5C554F]">
          Checking payment status...
        </div>
      }
    >
      <CheckoutStatusInner />
    </Suspense>
  );
}
