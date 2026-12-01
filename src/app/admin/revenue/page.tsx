import { requireAdminPageAccess } from "@/lib/admin-page-auth";
import { getAdminRevenueDetails } from "@/lib/admin-analytics";
import { AdminRevenueDetailClient } from "@/components/admin/AdminRevenueDetailClient";

export const dynamic = "force-dynamic";

export default async function AdminRevenuePage() {
  const access = await requireAdminPageAccess("/admin/revenue");
  if (!access.ok) {
    return access.fallback;
  }

  const data = await getAdminRevenueDetails(access.adminDb);

  return (
    <AdminRevenueDetailClient
      initialData={data}
      adminEmail={access.profile.email}
    />
  );
}
