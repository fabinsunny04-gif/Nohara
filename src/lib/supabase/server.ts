import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import {
  getSupabasePublicConfig,
  isSupabaseAuthCookieName,
  isSupabaseConfigured,
} from "./config";
import type { UserProfile } from "@/lib/types";

export async function createServerSupabaseClient() {
  if (!isSupabaseConfigured()) return null;
  const { url, anonKey } = getSupabasePublicConfig();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called inside a Server Component where mutating cookies is not allowed
        }
      },
    },
  });
}

export async function getAuthenticatedUserId(): Promise<{
  userId: string | null;
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>;
}> {
  if (!isSupabaseConfigured()) {
    return { userId: null, supabase: null };
  }
  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore
    .getAll()
    .some((c) => c.value.length > 0 && isSupabaseAuthCookieName(c.name));
  if (!hasAuthCookie) {
    return { userId: null, supabase: null };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { userId: null, supabase: null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { userId: user?.id ?? null, supabase };
}

export const getAuthenticatedSession = cache(async (): Promise<{
  userId: string | null;
  email: string | null;
  profile: UserProfile | null;
  isAdmin: boolean;
}> => {
  if (!isSupabaseConfigured()) {
    return { userId: null, email: null, profile: null, isAdmin: false };
  }
  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore
    .getAll()
    .some((c) => c.value.length > 0 && isSupabaseAuthCookieName(c.name));
  if (!hasAuthCookie) {
    return { userId: null, email: null, profile: null, isAdmin: false };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { userId: null, email: null, profile: null, isAdmin: false };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { userId: null, email: null, profile: null, isAdmin: false };
  }

  const { data: row } = await supabase
    .from("profiles")
    .select("id, email, full_name, phone, role, default_address")
    .eq("id", user.id)
    .maybeSingle();

  const profile: UserProfile = {
    id: user.id,
    email: row?.email ?? user.email ?? null,
    fullName:
      row?.full_name ?? (user.user_metadata?.full_name as string) ?? "",
    phone: row?.phone ?? (user.user_metadata?.phone as string) ?? "",
    role: row?.role === "admin" ? "admin" : "customer",
    defaultAddress: row?.default_address ?? null,
  };

  return {
    userId: user.id,
    email: profile.email,
    profile,
    isAdmin: profile.role === "admin",
  };
});
