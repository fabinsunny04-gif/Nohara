import { NextResponse } from "next/server";
import {
  createAdminClient,
  createPublicSupabaseClient,
} from "@/lib/supabase/admin";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; source?: string };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const source = typeof body.source === "string" ? body.source : "final_cta";

    if (!EMAIL_RE.test(email)) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    const db = createAdminClient() || createPublicSupabaseClient();
    if (db) {
      const { error } = await db
        .from("drop_subscribers")
        .insert({ email, source });
      if (
        error &&
        error.code !== "23505" &&
        !error.message.toLowerCase().includes("duplicate")
      ) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    }

    return NextResponse.json({ ok: true, email });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save email" },
      { status: 500 }
    );
  }
}
