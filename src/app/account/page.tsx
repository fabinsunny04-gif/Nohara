import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthenticatedSession } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AccountPortalClient } from "@/components/AccountPortalClient";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="py-20 px-4 max-w-xl mx-auto text-center">
        <h1 className="font-editorial heading-3 text-[#141211]">
          Account portal unavailable in offline defaults
        </h1>
        <p className="body-6 text-[#5C554F] mt-2">
          Connect your Supabase project keys in `.env.local` and run the SQL migration to activate customer accounts, wishlists, and order history.
        </p>
        <Link href="/collection" className="btn-main button-sm mt-6">
          Browse collection
        </Link>
      </div>
    );
  }

  const session = await getAuthenticatedSession();
  if (!session.userId || !session.profile) {
    redirect("/login?next=/account");
  }

  return <AccountPortalClient initialProfile={session.profile} />;
}
