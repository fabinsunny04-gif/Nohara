export function getSupabasePublicConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
  return { url, anonKey };
}

export function getSupabaseServiceConfig() {
  const { url, anonKey } = getSupabasePublicConfig();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  return { url, anonKey, serviceRoleKey };
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabasePublicConfig();
  return Boolean(
    url &&
      anonKey &&
      !url.includes("your-project-ref") &&
      !anonKey.includes("your-supabase-")
  );
}

export function isSupabaseAdminConfigured(): boolean {
  const { url, serviceRoleKey } = getSupabaseServiceConfig();
  return Boolean(
    url &&
      serviceRoleKey &&
      !url.includes("your-project-ref") &&
      !serviceRoleKey.includes("your-supabase-")
  );
}

/** True if a cookie name is a Supabase SSR session token (excluding PKCE verifiers). */
export function isSupabaseAuthCookieName(name: string): boolean {
  return (
    name.startsWith("sb-") &&
    name.includes("-auth-token") &&
    !name.includes("code-verifier")
  );
}

export function hasSupabaseAuthCookieInHeader(cookieHeader: string): boolean {
  if (!cookieHeader) return false;
  return cookieHeader.split(";").some((part) => {
    const eqIdx = part.indexOf("=");
    if (eqIdx <= 0) return false;
    const name = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    return val.length > 0 && isSupabaseAuthCookieName(name);
  });
}
