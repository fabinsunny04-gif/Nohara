import { requireAdminPageAccess } from "@/lib/admin-page-auth";
import { getAdminProductsPerformance } from "@/lib/admin-analytics";
import { AdminProductsPerformanceClient } from "@/components/admin/AdminProductsPerformanceClient";

export const dynamic = "force-dynamic";

export default async function AdminProductsPerformancePage() {
  const access = await requireAdminPageAccess("/admin/products-performance");
  if (!access.ok) {
    return access.fallback;
  }

  const data = await getAdminProductsPerformance(access.adminDb, "all");

  return (
    <AdminProductsPerformanceClient
      initialData={data}
      adminEmail={access.profile.email}
    />
  );
}
