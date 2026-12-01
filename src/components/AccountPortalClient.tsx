"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Package,
  Receipt,
  Heart,
  User as UserIcon,
  SignOut,
  ShieldCheck,
  ShoppingBag,
  Trash,
  ArrowUpRight,
} from "@phosphor-icons/react";
import { useStore } from "@/context/StoreContext";
import { useWishlist } from "@/context/WishlistContext";
import { useBag } from "@/context/BagContext";
import {
  formatInr,
  type OrderRecord,
  type ProductSize,
  type ShippingAddress,
  type UserProfile,
} from "@/lib/types";

type AccountTab = "orders" | "transactions" | "wishlist" | "profile";

const STATUS_BADGE: Record<string, string> = {
  paid: "bg-[#EBF6EE] text-[#1D5C31] border-[#BCE0C5]",
  pending: "bg-[#FEF7E6] text-[#805500] border-[#F1D99C]",
  failed: "bg-[#FBECEC] text-[#8B1A22] border-[#E8BFC2]",
  refunded: "bg-[#EFE6D8] text-[#42050A] border-[#D4C8B8]",
  confirmed: "bg-[#EBF6EE] text-[#1D5C31] border-[#BCE0C5]",
  packed: "bg-[#EFF4FA] text-[#1F4A7C] border-[#C5D8EC]",
  shipped: "bg-[#EFF4FA] text-[#1F4A7C] border-[#C5D8EC]",
  delivered: "bg-[#42050A] text-[#FAF7F2] border-[#42050A]",
  cancelled: "bg-[#FBECEC] text-[#8B1A22] border-[#E8BFC2]",
};

function AccountPortalInner({ initialProfile }: { initialProfile: UserProfile }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab") as AccountTab | null;

  const { products, signOut, refreshProfile } = useStore();
  const { slugs: wishlistSlugs, toggleWishlist } = useWishlist();
  const { items: bagItems, addItem, openBag, totalInr } = useBag();

  const validTabParam =
    tabParam && ["orders", "transactions", "wishlist", "profile"].includes(tabParam)
      ? tabParam
      : null;

  const [selectedTab, setSelectedTab] = useState<AccountTab | null>(null);
  const activeTab: AccountTab = selectedTab ?? validTabParam ?? "orders";
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, ProductSize>>({});

  // Profile & Address form
  const [fullName, setFullName] = useState(initialProfile.fullName || "");
  const [phone, setPhone] = useState(initialProfile.phone || "");
  const [address, setAddress] = useState<ShippingAddress>(
    initialProfile.defaultAddress || {
      fullName: initialProfile.fullName || "",
      phone: initialProfile.phone || "",
      email: initialProfile.email || "",
      line1: "",
      line2: "",
      city: "",
      state: "",
      pincode: "",
    }
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/account/orders", { cache: "no-store" });
        if (!cancelled && res.ok) {
          const json = (await res.json()) as { orders?: OrderRecord[] };
          setOrders(json.orders || []);
        }
      } finally {
        if (!cancelled) setLoadingOrders(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const wishlistProducts = useMemo(
    () => products.filter((p) => wishlistSlugs.includes(p.slug)),
    [products, wishlistSlugs]
  );

  const allTransactions = useMemo(
    () =>
      orders
        .flatMap((o) =>
          (o.transactions || []).map((tx) => ({
            ...tx,
            orderNumber: o.orderNumber,
          }))
        )
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
    [orders]
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setSaveMessage("");
    try {
      const res = await fetch("/api/account/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          defaultAddress: { ...address, fullName, phone, email: initialProfile.email || address.email },
        }),
      });
      if (res.ok) {
        setSaveMessage("Saved profile & shipping details.");
        await refreshProfile();
      } else {
        setSaveMessage("Could not update profile.");
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
    router.refresh();
  };

  const tabs: Array<{ id: AccountTab; label: string; icon: React.ReactNode }> = [
    { id: "orders", label: `Orders (${orders.length})`, icon: <Package size={16} /> },
    {
      id: "transactions",
      label: `Transactions (${allTransactions.length})`,
      icon: <Receipt size={16} />,
    },
    {
      id: "wishlist",
      label: `Wishlist (${wishlistProducts.length})`,
      icon: <Heart size={16} />,
    },
    { id: "profile", label: "Profile & Bag", icon: <UserIcon size={16} /> },
  ];

  return (
    <div className="py-6 sm:py-14 px-3.5 sm:px-8 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3.5 sm:gap-4 pb-5 sm:pb-6 border-b border-[#E6DDD1]">
        <div>
          <span className="caption-5 tracking-[0.2em] uppercase text-[#42050A]">
            CUSTOMER PORTAL
          </span>
          <h1 className="font-editorial heading-3 sm:heading-2 text-[#141211] mt-1">
            {fullName || initialProfile.email || "Your account"}
          </h1>
          <p className="caption-2 text-[#5C554F] mt-1 break-all sm:break-normal">
            {initialProfile.email}
            {phone ? ` · ${phone}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {initialProfile.role === "admin" && (
            <Link href="/admin" className="btn-main button-sm flex-1 sm:flex-initial justify-center">
              <ShieldCheck size={15} weight="fill" />
              <span>Admin Dashboard</span>
            </Link>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="btn-secondary button-sm flex-1 sm:flex-initial justify-center"
          >
            <SignOut size={15} />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2 mt-5 sm:mt-6 -mx-3.5 px-3.5 sm:mx-0 sm:px-0 pb-1">
        {tabs.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSelectedTab(t.id);
                if (tabParam) router.replace("/account");
              }}
              className={`inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 rounded-lg text-xs font-medium uppercase tracking-wider border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? "bg-[#42050A] border-[#42050A] text-[#FAF7F2]"
                  : "bg-[#FAF7F2] border-[#E6DDD1] text-[#141211] hover:border-[#42050A]/50"
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Orders Tab */}
      {activeTab === "orders" && (
        <div className="mt-6 flex flex-col gap-4">
          {loadingOrders ? (
            <div className="p-8 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1] text-sm text-[#5C554F]">
              Loading your orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="p-10 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1] text-center">
              <h2 className="font-editorial heading-5 text-[#141211]">
                No orders yet
              </h2>
              <p className="body-6 text-[#5C554F] mt-2">
                When you place an order, you can track shipping and view Cashfree receipts here.
              </p>
              <Link href="/collection" className="btn-main button-sm mt-5">
                Explore short kurtis
              </Link>
            </div>
          ) : (
            orders.map((order) => (
              <article
                key={order.id}
                className="p-5 sm:p-6 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col gap-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E6DDD1]">
                  <div>
                    <p className="title-3 text-[#141211]">{order.orderNumber}</p>
                    <p className="caption-5 text-[#5C554F]">
                      Placed{" "}
                      {new Date(order.createdAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium uppercase border ${
                        STATUS_BADGE[order.paymentStatus] || "bg-[#FFFFFF]"
                      }`}
                    >
                      Payment: {order.paymentStatus}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium uppercase border ${
                        STATUS_BADGE[order.fulfillmentStatus] || "bg-[#FFFFFF]"
                      }`}
                    >
                      Order: {order.fulfillmentStatus}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-7 flex flex-col gap-2.5">
                    {(order.items || []).map((item, idx) => (
                      <div
                        key={item.id || `${item.productSlug}-${idx}`}
                        className="flex items-center gap-3 p-2.5 rounded-lg bg-[#FFFFFF] border border-[#E8E2D9]"
                      >
                        {item.imageUrl && (
                          <div className="relative w-12 h-16 rounded overflow-hidden shrink-0 bg-[#F3ECE1]">
                            <Image
                              src={item.imageUrl}
                              alt={item.productName}
                              fill
                              sizes="64px"
                              className="object-cover"
                            />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <Link
                            href={`/products/${item.productSlug}`}
                            className="text-sm font-medium text-[#141211] hover:text-[#42050A] truncate block"
                          >
                            {item.productName}
                          </Link>
                          <p className="text-xs text-[#5C554F]">
                            Size {item.size} × {item.quantity}
                          </p>
                          {order.paymentStatus === "paid" && (
                            <Link
                              href={`/products/${item.productSlug}#customer-reviews`}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#42050A] hover:underline mt-0.5"
                            >
                              <span>Rate &amp; review</span>
                              <ArrowUpRight size={11} />
                            </Link>
                          )}
                        </div>
                        <span className="text-sm font-semibold text-[#141211]">
                          {formatInr(item.lineTotalInr)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="md:col-span-5 p-4 rounded-xl bg-[#FFFFFF] border border-[#E8E2D9] flex flex-col justify-between gap-3 text-xs">
                    <div className="flex flex-col gap-1">
                      <p className="font-semibold text-[#141211] uppercase tracking-wider text-[11px]">
                        Delivery & Tracking
                      </p>
                      <p className="text-[#5C554F]">
                        {order.shippingAddress.fullName},{" "}
                        {order.shippingAddress.line1}, {order.shippingAddress.city}{" "}
                        - {order.shippingAddress.pincode}
                      </p>
                      {order.trackingNumber && (
                        <p className="text-[#42050A] font-medium mt-1">
                          {order.shippingCourier || "Courier"} · AWB{" "}
                          {order.trackingNumber}
                          {order.trackingUrl && (
                            <a
                              href={order.trackingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 ml-2 underline"
                            >
                              Track <ArrowUpRight size={12} />
                            </a>
                          )}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-[#E8E2D9] flex flex-col gap-1">
                      <div className="flex justify-between text-[#5C554F]">
                        <span>Subtotal</span>
                        <span>{formatInr(order.subtotalInr)}</span>
                      </div>
                      {order.discountInr > 0 && (
                        <div className="flex justify-between text-[#42050A]">
                          <span>Coupon ({order.couponCode})</span>
                          <span>-{formatInr(order.discountInr)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-[#5C554F]">
                        <span>Shipping</span>
                        <span>
                          {order.shippingInr === 0
                            ? "Free"
                            : formatInr(order.shippingInr)}
                        </span>
                      </div>
                      <div className="flex justify-between font-semibold text-sm text-[#141211] pt-1">
                        <span>Total Paid</span>
                        <span>{formatInr(order.totalInr)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* Transactions Tab */}
      {activeTab === "transactions" && (
        <div className="mt-5 sm:mt-6 rounded-xl sm:rounded-2xl border border-[#E6DDD1] bg-[#FFFFFF] overflow-hidden">
          {allTransactions.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5C554F]">
              No payment transactions recorded yet.
            </div>
          ) : (
            <>
              <div className="sm:hidden flex flex-col divide-y divide-[#E8E2D9]">
                {allTransactions.map((tx) => (
                  <div key={tx.id} className="p-4 flex flex-col gap-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-numeric font-semibold text-sm text-[#141211]">
                        {tx.orderNumber}
                      </span>
                      <span className="font-numeric font-semibold text-sm text-[#42050A]">
                        {formatInr(tx.amountInr)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[#5C554F]">
                      <span className="capitalize">
                        {tx.paymentMethod || tx.gateway} ·{" "}
                        {new Date(tx.createdAt).toLocaleString("en-IN", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] uppercase border shrink-0 ${
                          tx.status === "SUCCESS"
                            ? STATUS_BADGE.paid
                            : tx.status === "REFUNDED"
                              ? STATUS_BADGE.refunded
                              : STATUS_BADGE.failed
                        }`}
                      >
                        {tx.status}
                      </span>
                    </div>
                    {(tx.cfPaymentId || tx.cashfreeOrderId) && (
                      <p className="font-mono text-[11px] text-[#827A73] break-all">
                        Ref: {tx.cfPaymentId || tx.cashfreeOrderId}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[#FAF7F2] border-b border-[#E6DDD1] text-[#42050A] uppercase text-[11px] tracking-wider">
                      <th className="py-3 px-4">Order</th>
                      <th className="py-3 px-4">Payment ID</th>
                      <th className="py-3 px-4">Method</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allTransactions.map((tx) => (
                      <tr
                        key={tx.id}
                        className="border-b border-[#E8E2D9] last:border-0"
                      >
                        <td className="py-3 px-4 font-numeric font-medium text-[#141211]">
                          {tx.orderNumber}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#5C554F]">
                          {tx.cfPaymentId || tx.cashfreeOrderId || "—"}
                        </td>
                        <td className="py-3 px-4 capitalize text-[#5C554F]">
                          {tx.paymentMethod || tx.gateway}
                        </td>
                        <td className="py-3 px-4 font-numeric font-semibold text-[#141211]">
                          {formatInr(tx.amountInr)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] uppercase border ${
                              tx.status === "SUCCESS"
                                ? STATUS_BADGE.paid
                                : tx.status === "REFUNDED"
                                  ? STATUS_BADGE.refunded
                                  : STATUS_BADGE.failed
                            }`}
                          >
                            {tx.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#5C554F]">
                          {new Date(tx.createdAt).toLocaleString("en-IN", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Wishlist Tab */}
      {activeTab === "wishlist" && (
        <div className="mt-5 sm:mt-6">
          {wishlistProducts.length === 0 ? (
            <div className="p-8 sm:p-10 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1] text-center">
              <h2 className="font-editorial heading-5 text-[#141211]">
                Your wishlist is empty
              </h2>
              <p className="body-6 text-[#5C554F] mt-2">
                Tap the heart icon on any silhouette to bookmark it for later.
              </p>
              <Link href="/collection" className="btn-main button-sm mt-5">
                Browse kurtis
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {wishlistProducts.map((p) => {
                const chosenSize = selectedSizes[p.slug] || "M";
                return (
                  <div
                    key={p.slug}
                    className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1] flex gap-3 items-center"
                  >
                    <Link
                      href={`/products/${p.slug}`}
                      className="relative w-20 h-28 sm:w-24 sm:h-32 rounded-lg overflow-hidden shrink-0 bg-[#F3ECE1]"
                    >
                      <Image
                        src={p.primaryImage}
                        alt={p.name}
                        fill
                        sizes="110px"
                        className="object-cover"
                      />
                    </Link>
                    <div className="flex-1 min-w-0 flex flex-col gap-2">
                      <div>
                        <Link
                          href={`/products/${p.slug}`}
                          className="title-4 text-[#141211] hover:text-[#42050A] block truncate"
                        >
                          {p.name}
                        </Link>
                        <p className="text-sm font-numeric font-semibold text-[#42050A]">
                          {p.priceLabel}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <select
                          aria-label={`Size for ${p.name}`}
                          value={chosenSize}
                          onChange={(e) =>
                            setSelectedSizes((prev) => ({
                              ...prev,
                              [p.slug]: e.target.value as ProductSize,
                            }))
                          }
                          className="px-2 py-1.5 rounded border border-[#D4C8B8] bg-[#FFFFFF] text-xs"
                        >
                          {p.sizes.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            addItem({
                              slug: p.slug,
                              name: p.name,
                              size: chosenSize,
                              image: p.primaryImage,
                              priceInr: p.priceInr,
                              priceLabel: p.priceLabel,
                            })
                          }
                          className="btn-main button-xsm flex-1 justify-center"
                        >
                          <ShoppingBag size={13} />
                          <span>Add</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleWishlist(p.slug)}
                          aria-label={`Remove ${p.name}`}
                          className="p-1.5 rounded border border-[#E6DDD1] bg-[#FFFFFF] text-[#5C554F] hover:text-[#8B1A22] cursor-pointer"
                        >
                          <Trash size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Profile & Saved Bag Tab */}
      {activeTab === "profile" && (
        <div className="mt-5 sm:mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-7 p-4 sm:p-6 rounded-xl sm:rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col gap-3.5 sm:gap-4"
          >
            <h2 className="font-editorial heading-5 text-[#141211]">
              Saved delivery details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="caption-5 block mb-1">Full name</label>
                <input
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2.5 sm:py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-base sm:text-sm focus-ring"
                />
              </div>
              <div>
                <label className="caption-5 block mb-1">Mobile number</label>
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2.5 sm:py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-base sm:text-sm focus-ring"
                />
              </div>
            </div>

            <div>
              <label className="caption-5 block mb-1">Address line 1</label>
              <input
                type="text"
                autoComplete="street-address"
                value={address.line1}
                onChange={(e) => setAddress({ ...address, line1: e.target.value })}
                className="w-full px-3 py-2.5 sm:py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-base sm:text-sm focus-ring"
              />
            </div>

            <div>
              <label className="caption-5 block mb-1">Address line 2</label>
              <input
                type="text"
                autoComplete="address-line2"
                value={address.line2 || ""}
                onChange={(e) => setAddress({ ...address, line2: e.target.value })}
                className="w-full px-3 py-2.5 sm:py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-base sm:text-sm focus-ring"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="caption-5 block mb-1">City</label>
                <input
                  type="text"
                  autoComplete="address-level2"
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                  className="w-full px-3 py-2.5 sm:py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-base sm:text-sm focus-ring"
                />
              </div>
              <div>
                <label className="caption-5 block mb-1">Pincode</label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={6}
                  value={address.pincode}
                  onChange={(e) =>
                    setAddress({
                      ...address,
                      pincode: e.target.value.replace(/\D/g, ""),
                    })
                  }
                  className="w-full px-3 py-2.5 sm:py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-base sm:text-sm focus-ring"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="caption-5 block mb-1">State</label>
                <input
                  type="text"
                  autoComplete="address-level1"
                  value={address.state}
                  onChange={(e) => setAddress({ ...address, state: e.target.value })}
                  className="w-full px-3 py-2.5 sm:py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-base sm:text-sm focus-ring"
                />
              </div>
            </div>

            {saveMessage && (
              <p className="text-xs text-[#245C36]">{saveMessage}</p>
            )}

            <button
              type="submit"
              disabled={savingProfile}
              className="btn-main button-sm w-full sm:w-auto sm:self-start justify-center"
            >
              {savingProfile ? "Saving..." : "Save address"}
            </button>
          </form>

          <div className="lg:col-span-5 p-4 sm:p-6 rounded-xl sm:rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col justify-between gap-4">
            <div>
              <h2 className="font-editorial heading-5 text-[#141211]">
                Synced shopping bag
              </h2>
              <p className="body-6 text-[#5C554F] mt-1 font-numeric">
                {bagItems.length === 0
                  ? "Your bag is currently empty."
                  : `${bagItems.reduce((s, i) => s + i.quantity, 0)} items saved · Total ${formatInr(totalInr)}`}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={openBag}
                className="btn-secondary button-sm w-full sm:w-auto justify-center"
              >
                Open bag drawer
              </button>
              {bagItems.length > 0 && (
                <Link href="/checkout" className="btn-main button-sm w-full sm:w-auto justify-center">
                  Checkout now
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AccountPortalClient({
  initialProfile,
}: {
  initialProfile: UserProfile;
}) {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm">Loading...</div>}>
      <AccountPortalInner initialProfile={initialProfile} />
    </Suspense>
  );
}
