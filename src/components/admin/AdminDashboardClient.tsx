"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ChartLineUp,
  Package,
  Dress,
  Tag,
  SlidersHorizontal,
  ArrowsClockwise,
  Storefront,
} from "@phosphor-icons/react";
import type {
  CouponRecord,
  FaqItem,
  NoharaProduct,
  OrderRecord,
  SizeGuideRow,
  StoreSettings,
  UserProfile,
} from "@/lib/types";
import {
  AdminAnalyticsPanel,
  type OverviewPayload,
} from "./AdminAnalyticsPanel";

const PanelLoader = () => (
  <div className="p-8 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] text-sm text-[#5C554F]">
    Loading panel...
  </div>
);

const AdminOrdersPanel = dynamic(
  () => import("./AdminOrdersPanel").then((m) => m.AdminOrdersPanel),
  { loading: PanelLoader }
);
const AdminProductsPanel = dynamic(
  () => import("./AdminProductsPanel").then((m) => m.AdminProductsPanel),
  { loading: PanelLoader }
);
const AdminCouponsPanel = dynamic(
  () => import("./AdminCouponsPanel").then((m) => m.AdminCouponsPanel),
  { loading: PanelLoader }
);
const AdminCmsPanel = dynamic(
  () => import("./AdminCmsPanel").then((m) => m.AdminCmsPanel),
  { loading: PanelLoader }
);

type AdminTab = "analytics" | "orders" | "products" | "coupons" | "cms";

export function AdminDashboardClient({
  adminProfile,
  initialSettings,
  initialSizeGuide,
  initialFaqs,
}: {
  adminProfile: UserProfile;
  initialSettings: StoreSettings;
  initialSizeGuide: SizeGuideRow[];
  initialFaqs: FaqItem[];
}) {
  const [activeTab, setActiveTab] = useState<AdminTab>("analytics");
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [orders, setOrders] = useState<OrderRecord[] | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [products, setProducts] = useState<NoharaProduct[] | null>(null);
  const [coupons, setCoupons] = useState<CouponRecord[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.ok) {
      setOverview((await res.json()) as OverviewPayload);
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    const res = await fetch("/api/admin/orders", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { orders?: OrderRecord[] };
      setOrders(json.orders ?? []);
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    const res = await fetch("/api/admin/products", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { products?: NoharaProduct[] };
      setProducts(json.products ?? []);
    }
  }, []);

  const fetchCoupons = useCallback(async () => {
    const res = await fetch("/api/admin/coupons", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { coupons?: CouponRecord[] };
      setCoupons(json.coupons ?? []);
    }
  }, []);

  const loadAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const tasks: Array<Promise<void>> = [fetchOverview()];
      if (orders !== null || activeTab === "orders") {
        tasks.push(fetchOrders());
      }
      if (products !== null || activeTab === "products") {
        tasks.push(fetchProducts());
      }
      if (coupons !== null || activeTab === "coupons") {
        tasks.push(fetchCoupons());
      }
      await Promise.all(tasks);
    } finally {
      setRefreshing(false);
    }
  }, [activeTab, orders, products, coupons, fetchOverview, fetchOrders, fetchProducts, fetchCoupons]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<OverviewPayload>) : null))
      .then((data) => {
        if (!cancelled && data) setOverview(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const switchTab = (tab: AdminTab) => {
    setActiveTab(tab);
    if (tab === "orders" && orders === null) {
      void fetchOrders();
    } else if (tab === "products" && products === null) {
      void fetchProducts();
    } else if (tab === "coupons" && coupons === null) {
      void fetchCoupons();
    }
  };

  const handleOrderUpdated = (updated: OrderRecord) => {
    setOrders((prev) =>
      prev ? prev.map((o) => (o.id === updated.id ? updated : o)) : prev
    );
    void fetchOverview();
  };

  const ordersCount = orders !== null ? orders.length : (overview?.counts?.ordersCount ?? 0);
  const productsCount =
    products !== null ? products.length : (overview?.counts?.productsCount ?? 0);
  const couponsCount =
    coupons !== null ? coupons.length : (overview?.counts?.couponsCount ?? 0);

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: "analytics", label: "Analytics", icon: <ChartLineUp size={16} /> },
    { id: "orders", label: `Orders (${ordersCount})`, icon: <Package size={16} /> },
    { id: "products", label: `Products (${productsCount})`, icon: <Dress size={16} /> },
    { id: "coupons", label: `Coupons (${couponsCount})`, icon: <Tag size={16} /> },
    { id: "cms", label: "Store & CMS", icon: <SlidersHorizontal size={16} /> },
  ];

  return (
    <div className="py-6 sm:py-12 px-3.5 sm:px-8 max-w-[1440px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3.5 sm:gap-4 pb-5 sm:pb-6 border-b border-[#E6DDD1]">
        <div>
          <span className="caption-5 tracking-[0.2em] uppercase text-[#42050A]">
            NOHARA OPERATIONS & ANALYTICS
          </span>
          <h1 className="font-editorial heading-3 sm:heading-2 text-[#141211] mt-1">
            Store Admin Dashboard
          </h1>
          <p className="caption-5 sm:caption-2 text-[#5C554F] mt-1 break-all sm:break-normal">
            Signed in as {adminProfile.email} · Full Cashfree + Supabase live controls
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex gap-2">
          <button
            type="button"
            onClick={loadAll}
            disabled={refreshing}
            className="btn-secondary button-sm justify-center"
          >
            <ArrowsClockwise
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
          <Link href="/" className="btn-main button-sm justify-center">
            <Storefront size={15} />
            <span>Storefront</span>
          </Link>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2 my-4 sm:my-6 -mx-3.5 px-3.5 sm:mx-0 sm:px-0 pb-1">
        {tabs.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => switchTab(t.id)}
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

      {activeTab === "analytics" && (
        <AdminAnalyticsPanel
          data={overview}
          onOpenOrder={(order) => {
            setSelectedOrder(order);
            switchTab("orders");
          }}
        />
      )}

      {activeTab === "orders" && (
        <AdminOrdersPanel
          orders={orders ?? []}
          selectedOrder={selectedOrder}
          onSelectOrder={setSelectedOrder}
          onOrderUpdated={handleOrderUpdated}
        />
      )}

      {activeTab === "products" && (
        <AdminProductsPanel products={products ?? []} onReload={loadAll} />
      )}

      {activeTab === "coupons" && (
        <AdminCouponsPanel coupons={coupons ?? []} onReload={loadAll} />
      )}

      {activeTab === "cms" && (
        <AdminCmsPanel
          initialSettings={initialSettings}
          initialSizeGuide={initialSizeGuide}
          initialFaqs={initialFaqs}
          onReload={loadAll}
        />
      )}
    </div>
  );
}
