import { getStorefrontDataUncached } from "@/lib/store-data";
import { requireAdminPageAccess } from "@/lib/admin-page-auth";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const access = await requireAdminPageAccess("/admin");
  if (!access.ok) {
    return access.fallback;
  }

  const storefront = await getStorefrontDataUncached();

  return (
    <AdminDashboardClient
      adminProfile={access.profile}
      initialSettings={storefront.settings}
      initialSizeGuide={storefront.sizeGuideRows}
      initialFaqs={storefront.faqs}
    />
  );
}
