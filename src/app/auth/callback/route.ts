import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext) return "/account";
  const trimmed = rawNext.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  return "/account";
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const nextPath = getSafeNextPath(requestUrl.searchParams.get("next"));
  const errorDesc =
    requestUrl.searchParams.get("error_description") ||
    requestUrl.searchParams.get("error");

  const origin =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || requestUrl.origin;

  if (errorDesc) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(errorDesc)}&next=${encodeURIComponent(nextPath)}`
    );
  }

  if (code) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        let targetPath = nextPath;
        if (nextPath === "/account") {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (user) {
            const { data: profile } = await supabase
              .from("profiles")
              .select("role")
              .eq("id", user.id)
              .maybeSingle();
            if (profile?.role === "admin") {
              targetPath = "/admin";
            }
          }
        }
        return NextResponse.redirect(`${origin}${targetPath}`);
      }
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent(error.message)}&next=${encodeURIComponent(nextPath)}`
      );
    }
  }

  return NextResponse.redirect(`${origin}/login?next=${encodeURIComponent(nextPath)}`);
}
