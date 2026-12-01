"use client";

import React, { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeSlash,
  Heart,
  Package,
  ShieldCheck,
  Sparkle,
} from "@phosphor-icons/react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { useStore } from "@/context/StoreContext";

function GoogleGlyph() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");
  const nextPath = rawNext || "/account";
  const callbackError = searchParams.get("error") || "";
  const { refreshProfile } = useStore();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState(callbackError);
  const [infoMsg, setInfoMsg] = useState("");

  const configured = isSupabaseConfigured();

  /** Lazy-loads the browser Supabase client only when auth is initiated. */
  const loadSupabaseClient = async () => {
    const { createClient } = await import("@/lib/supabase/client");
    const supabase = createClient();
    if (!supabase) {
      setErrorMsg(
        "Supabase credentials are not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
      );
      return null;
    }
    return supabase;
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg("");
    setInfoMsg("");
    const supabase = await loadSupabaseClient();
    if (!supabase) return;

    setGoogleBusy(true);
    try {
      const origin = window.location.origin;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });
      if (error) {
        setErrorMsg(error.message);
        setGoogleBusy(false);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not connect to Google."
      );
      setGoogleBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    const supabase = await loadSupabaseClient();
    if (!supabase) return;

    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        const loadedProfile = await refreshProfile();
        const targetPath =
          (!rawNext || rawNext === "/account") && loadedProfile?.role === "admin"
            ? "/admin"
            : nextPath;
        router.push(targetPath);
        router.refresh();
      } else {
        if (!fullName.trim()) {
          setErrorMsg("Please enter your full name.");
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              phone: phone.trim(),
            },
          },
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        if (data.session) {
          const loadedProfile = await refreshProfile();
          const targetPath =
            (!rawNext || rawNext === "/account") && loadedProfile?.role === "admin"
              ? "/admin"
              : nextPath;
          router.push(targetPath);
          router.refresh();
        } else {
          setInfoMsg(
            "Account created! Check your email inbox to confirm your address, then sign in."
          );
          setMode("signin");
        }
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="py-6 sm:py-14 px-3.5 sm:px-8 max-w-4xl mx-auto">
      <div className="mb-4 sm:mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 caption-4 text-[#141211] hover:text-[#42050A] focus-ring"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Back to store</span>
        </Link>
      </div>

      <div className="rounded-2xl overflow-hidden border border-[#E6DDD1] shadow-soft bg-[#FFFFFF] grid grid-cols-1 lg:grid-cols-12">
        {/* Left Editorial Brand Panel */}
        <aside className="lg:col-span-5 bg-[#42050A] text-[#FAF7F2] p-5 sm:p-8 flex flex-col justify-between gap-6 relative overflow-hidden">
          <div className="flex flex-col gap-3 sm:gap-4 relative z-10">
            <Image
              src="/brand/nohara-wordmark-gold.png"
              alt="Nohara by Kezeiah"
              width={132}
              height={26}
              className="h-5 sm:h-6 w-auto object-contain self-start"
            />
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#560910] border border-[#6D1018] self-start mt-1">
              <Sparkle size={12} weight="fill" className="text-[#DFBE8E]" aria-hidden="true" />
              <span className="text-[10px] tracking-[0.18em] uppercase text-[#DFBE8E]">
                MODERN · ROOTED · OURS
              </span>
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium tracking-tight text-[#FAF7F2] leading-snug">
              Your personal Nohara wardrobe & order hub
            </h2>
            <p className="text-xs sm:text-sm text-[#EFE6D8]/85 leading-relaxed">
              Sign in or create an account in seconds with Google or email.
            </p>
          </div>

          <ul className="hidden sm:flex flex-col gap-3 pt-4 border-t border-[#560910] text-xs text-[#EFE6D8] relative z-10">
            <li className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-[#560910] border border-[#6D1018] text-[#DFBE8E] inline-flex items-center justify-center shrink-0">
                <Package size={14} aria-hidden="true" />
              </span>
              <span>Live order tracking, courier AWBs & Cashfree receipts</span>
            </li>
            <li className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-[#560910] border border-[#6D1018] text-[#DFBE8E] inline-flex items-center justify-center shrink-0">
                <Heart size={14} weight="fill" aria-hidden="true" />
              </span>
              <span>Wishlist & bag synced seamlessly across devices</span>
            </li>
            <li className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-[#560910] border border-[#6D1018] text-[#DFBE8E] inline-flex items-center justify-center shrink-0">
                <ShieldCheck size={14} weight="fill" aria-hidden="true" />
              </span>
              <span>Saved delivery addresses for 1-tap express checkout</span>
            </li>
          </ul>
        </aside>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 bg-[#FAF7F2] p-5 sm:p-8 lg:p-10 flex flex-col justify-center">
          <div>
            <span className="caption-5 tracking-[0.2em] uppercase text-[#42050A]">
              {mode === "signin" ? "MEMBER SIGN IN" : "JOIN NOHARA"}
            </span>
            <h1 className="font-editorial heading-3 text-[#141211] mt-1">
              {mode === "signin" ? "Welcome back" : "Create your account"}
            </h1>
          </div>

          {!configured && (
            <div className="mt-4 p-3 rounded-lg bg-[#FFFFFF] border border-[#D4C8B8] text-xs text-[#42050A]">
              Supabase environment variables are not connected yet. Connect `.env.local` to enable live sign-in.
            </div>
          )}

          {/* Segmented Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EFE6D8] mt-5">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg("");
              }}
              className={`py-2 text-xs font-medium uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                mode === "signin"
                  ? "bg-[#42050A] text-[#FAF7F2] shadow-sm"
                  : "text-[#5C554F] hover:text-[#141211]"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setErrorMsg("");
              }}
              className={`py-2 text-xs font-medium uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                mode === "signup"
                  ? "bg-[#42050A] text-[#FAF7F2] shadow-sm"
                  : "text-[#5C554F] hover:text-[#141211]"
              }`}
            >
              Create account
            </button>
          </div>

          {/* Continue with Google */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={googleBusy || busy}
            className="mt-5 w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl bg-[#FFFFFF] border border-[#D4C8B8] text-sm font-medium text-[#141211] shadow-xs hover:border-[#42050A] hover:bg-[#FFFFFF] active:scale-[0.99] transition-all focus-ring cursor-pointer disabled:opacity-60"
          >
            <GoogleGlyph />
            <span>
              {googleBusy ? "Connecting to Google..." : "Continue with Google"}
            </span>
          </button>

          <div className="relative flex items-center justify-center my-5">
            <div className="h-px w-full bg-[#E6DDD1]" aria-hidden="true" />
            <span className="px-3 bg-[#FAF7F2] text-[11px] uppercase tracking-widest text-[#827A73] whitespace-nowrap">
              or with email
            </span>
            <div className="h-px w-full bg-[#E6DDD1]" aria-hidden="true" />
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            {mode === "signup" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="caption-5 text-[#141211] block mb-1">
                    Full name *
                  </label>
                  <input
                    type="text"
                    autoComplete="name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Kezeiah Anna"
                    className="w-full px-3 py-2.5 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-base sm:text-sm focus-ring"
                  />
                </div>
                <div>
                  <label className="caption-5 text-[#141211] block mb-1">
                    Phone number
                  </label>
                  <div className="flex items-center rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] focus-within:ring-2 focus-within:ring-[#42050A] focus-within:ring-offset-1 overflow-hidden">
                    <span className="px-2.5 py-2.5 text-xs font-numeric font-medium text-[#5C554F] bg-[#FAF7F2] border-r border-[#E6DDD1] select-none">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9876543210"
                      className="w-full px-3 py-2.5 bg-transparent text-base sm:text-sm focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="caption-5 text-[#141211] block mb-1">
                Email address *
              </label>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2.5 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-base sm:text-sm focus-ring"
              />
            </div>

            <div>
              <label className="caption-5 text-[#141211] block mb-1">
                Password *
              </label>
              <div className="relative flex items-center">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    mode === "signin" ? "current-password" : "new-password"
                  }
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-3 pr-10 py-2.5 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-base sm:text-sm focus-ring"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 p-1.5 text-[#5C554F] hover:text-[#42050A] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeSlash size={16} aria-hidden="true" />
                  ) : (
                    <Eye size={16} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="text-xs text-[#8B1A22] bg-[#FBECEC] border border-[#E8BFC2] p-2.5 rounded-lg"
              >
                {errorMsg}
              </p>
            )}
            {infoMsg && (
              <p
                role="status"
                className="text-xs text-[#245C36] bg-[#EEF7F0] border border-[#BCE0C5] p-2.5 rounded-lg"
              >
                {infoMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || googleBusy}
              className="btn-main button-md w-full justify-center py-3 mt-1 disabled:opacity-60"
            >
              <span>
                {busy
                  ? "Please wait..."
                  : mode === "signin"
                    ? "Sign in with email"
                    : "Create account"}
              </span>
              <ArrowRight size={15} weight="regular" aria-hidden="true" />
            </button>
          </form>

          <p className="mt-5 pt-4 border-t border-[#E6DDD1] text-[11px] text-[#5C554F] leading-relaxed">
            {mode === "signup"
              ? "By clicking Create account or continuing with Google, you agree to Nohara’s "
              : "By signing in or continuing with Google, you agree to Nohara’s "}
            <Link
              href="/terms"
              className="text-[#42050A] underline underline-offset-2 hover:text-[#5B0A12]"
            >
              Terms &amp; Conditions
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="text-[#42050A] underline underline-offset-2 hover:text-[#5B0A12]"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-[#5C554F]">
          Loading sign-in...
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}
