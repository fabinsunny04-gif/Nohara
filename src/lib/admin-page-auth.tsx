import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldWarning } from "@phosphor-icons/react/dist/ssr";
import { getAuthenticatedSession } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import type { UserProfile } from "@/lib/types";

type AdminDbClient = NonNullable<ReturnType<typeof createAdminClient>>;

export type AdminPageAccessResult =
  | {
      ok: true;
      profile: UserProfile;
      adminDb: AdminDbClient;
    }
  | {
      ok: false;
      fallback: React.ReactNode;
    };

export async function requireAdminPageAccess(
  nextPath: string
): Promise<AdminPageAccessResult> {
  if (!isSupabaseConfigured() || !isSupabaseAdminConfigured()) {
    return {
      ok: false,
      fallback: (
        <div className="py-16 sm:py-24 px-4 max-w-2xl mx-auto">
          <div className="p-6 sm:p-8 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] shadow-soft">
            <span className="caption-5 uppercase tracking-[0.2em] text-[#42050A]">
              ADMIN SETUP REQUIRED
            </span>
            <h1 className="font-editorial heading-2 text-[#141211] mt-2">
              Connect Supabase & Cashfree to launch Admin
            </h1>
            <ol className="list-decimal pl-5 mt-4 flex flex-col gap-2 text-sm text-[#5C554F]">
              <li>
                Copy <code>.env.example</code> to <code>.env.local</code> and add your Supabase URL, Anon Key, Service Role Key, and Cashfree credentials.
              </li>
              <li>
                Run <code>supabase/migrations/001_nohara_ecommerce.sql</code> inside your Supabase SQL Editor.
              </li>
              <li>
                Sign up at <code>/login</code> with your owner email, set <code>ADMIN_EMAIL</code> in <code>.env.local</code>, and run <code>npm run seed:supabase</code> to upload images & seed all products.
              </li>
            </ol>
            <Link href="/" className="btn-main button-sm mt-6">
              Return to storefront
            </Link>
          </div>
        </div>
      ),
    };
  }

  const session = await getAuthenticatedSession();
  if (!session.userId || !session.profile) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  if (!session.isAdmin) {
    return {
      ok: false,
      fallback: (
        <div className="py-20 px-4 max-w-xl mx-auto">
          <div className="p-6 sm:p-8 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] text-center">
            <ShieldWarning size={36} className="text-[#8B1A22] mx-auto mb-3" />
            <h1 className="font-editorial heading-3 text-[#141211]">
              Admin access required
            </h1>
            <p className="body-6 text-[#5C554F] mt-2">
              Signed in as <strong>{session.profile.email}</strong> (role:{" "}
              <code>{session.profile.role}</code>).
            </p>
            <p className="text-xs text-[#5C554F] mt-3 bg-[#FFFFFF] p-3 rounded-lg border border-[#E8E2D9] font-mono text-left">
              update public.profiles set role = &apos;admin&apos; where email = &apos;
              {session.profile.email}&apos;;
            </p>
            <div className="flex justify-center gap-3 mt-6">
              <Link href="/account" className="btn-main button-sm">
                Go to my account
              </Link>
              <Link href="/" className="btn-secondary button-sm">
                Return home
              </Link>
            </div>
          </div>
        </div>
      ),
    };
  }

  const adminDb = createAdminClient();
  if (!adminDb) {
    return {
      ok: false,
      fallback: (
        <div className="py-20 px-4 max-w-xl mx-auto">
          <div className="p-6 rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] text-center text-sm text-[#5C554F]">
            Admin database client could not be initialized. Check <code>SUPABASE_SERVICE_ROLE_KEY</code>.
          </div>
        </div>
      ),
    };
  }

  return {
    ok: true,
    profile: session.profile,
    adminDb,
  };
}
