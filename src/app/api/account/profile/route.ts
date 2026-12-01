import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/auth-guards";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ShippingAddress } from "@/lib/types";

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  return NextResponse.json({ profile: auth.profile });
}

export async function PUT(request: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      fullName?: string;
      phone?: string;
      defaultAddress?: ShippingAddress | null;
    };

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase unavailable" },
        { status: 503 }
      );
    }

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name:
          typeof body.fullName === "string"
            ? body.fullName.trim()
            : auth.profile.fullName,
        phone:
          typeof body.phone === "string"
            ? body.phone.trim()
            : auth.profile.phone,
        default_address:
          body.defaultAddress !== undefined
            ? body.defaultAddress
            : auth.profile.defaultAddress,
      })
      .eq("id", auth.userId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update profile" },
      { status: 500 }
    );
  }
}
