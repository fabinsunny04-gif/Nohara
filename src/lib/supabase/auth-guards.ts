import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  getAuthenticatedSession,
  getAuthenticatedUserId,
} from "./server";
import { createAdminClient } from "./admin";
import type { UserProfile } from "@/lib/types";

type ServerClient = NonNullable<
  Awaited<ReturnType<typeof createServerSupabaseClient>>
>;

export async function requireUserId(): Promise<
  | { ok: true; userId: string; supabase: ServerClient }
  | { ok: false; response: NextResponse }
> {
  const { userId, supabase } = await getAuthenticatedUserId();
  if (!userId || !supabase) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }
  return { ok: true, userId, supabase };
}

export async function requireUser(): Promise<
  | { ok: true; userId: string; profile: UserProfile }
  | { ok: false; response: NextResponse }
> {
  const session = await getAuthenticatedSession();
  if (!session.userId || !session.profile) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }
  return { ok: true, userId: session.userId, profile: session.profile };
}

export async function requireAdmin(): Promise<
  | {
      ok: true;
      userId: string;
      profile: UserProfile;
      adminDb: NonNullable<ReturnType<typeof createAdminClient>>;
    }
  | { ok: false; response: NextResponse }
> {
  const session = await getAuthenticatedSession();
  if (!session.userId || !session.profile) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }
  if (!session.isAdmin) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Admin permissions required" },
        { status: 403 }
      ),
    };
  }
  const adminDb = createAdminClient();
  if (!adminDb) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "SUPABASE_SERVICE_ROLE_KEY is missing on the server" },
        { status: 500 }
      ),
    };
  }
  return {
    ok: true,
    userId: session.userId,
    profile: session.profile,
    adminDb,
  };
}
