"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle, ShieldCheck } from "@phosphor-icons/react";
import { RevealSection } from "./RevealSection";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function FinalCta() {
  const [email, setEmail] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setErrorMsg("Enter an email address to receive drop updates.");
      return;
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      setErrorMsg("Enter a valid email address such as name@domain.com.");
      return;
    }
    setErrorMsg("");
    setSubmittedEmail(trimmed);
    setEmail("");
  };

  return (
    <RevealSection className="py-10 sm:py-20 px-3.5 sm:px-8 bg-[#FFFFFF]">
      <div className="max-w-[1440px] mx-auto rounded-xl sm:rounded-2xl bg-[#42050A] border border-[#560910] shadow-maroon-card p-5 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center">
        <div className="lg:col-span-7 flex flex-col items-start gap-3.5 sm:gap-4 text-[#FAF7F2]">
          <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1 rounded-lg sm:rounded-full bg-[#560910] border border-[#6D1018]">
            <ShieldCheck size={14} weight="fill" className="text-[#DFBE8E] shrink-0" aria-hidden="true" />
            <span className="text-[10px] sm:text-xs tracking-[0.12em] sm:tracking-[0.16em] uppercase text-[#DFBE8E]">
              TRANSPARENT SIZING · EXCHANGE POLICY {"{{returnWindow}}"}
            </span>
          </div>

          <h2 className="font-editorial text-2xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-balance text-[#FAF7F2] max-w-[600px]">
            Find your next staple short kurti
          </h2>
          <p className="body-6 sm:body-3 text-[#EFE6D8] max-w-[540px]">
            Inspect front, side, and corset back angles across every silhouette, check XS to XXL fit notes, and keep your shortlist saved for upcoming D2C checkout.
          </p>
          <div className="pt-1 sm:pt-2">
            <Link href="#collection" className="btn-gold button-sm sm:button-md">
              <span>Explore collection</span>
              <ArrowRight size={15} weight="regular" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 p-4 sm:p-8 rounded-xl bg-[#FAF7F2] border border-[#E6DDD1]">
          <h3 className="font-editorial heading-5 text-[#42050A]">
            Early drop list
          </h3>
          <p className="body-6 text-[#5C554F] mt-1">
            Be first to know when restocks arrive and direct checkout opens.
          </p>

          {submittedEmail ? (
            <div
              role="status"
              className="mt-4 p-4 rounded-lg bg-[#FFFFFF] border border-[#E6DDD1] flex items-start gap-3"
            >
              <CheckCircle
                size={18}
                weight="fill"
                className="text-[#42050A] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="body-4 text-[#141211]">
                  Drop alert saved for {submittedEmail}
                </p>
                <p className="caption-2 text-[#5C554F] mt-1">
                  You are on the list for restocks and direct store launch updates.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-col gap-3">
              <div>
                <label htmlFor="drop-alert-email" className="sr-only">
                  Email address for drop updates
                </label>
                <input
                  id="drop-alert-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  placeholder="you@example.com"
                  aria-invalid={Boolean(errorMsg)}
                  aria-describedby={errorMsg ? "drop-email-error" : undefined}
                  className="w-full px-3 py-2 rounded-lg border border-[#D4C8B8] bg-[#FFFFFF] text-[#141211] body-6 placeholder:text-[#827A73] focus-ring"
                />
                {errorMsg && (
                  <p
                    id="drop-email-error"
                    role="alert"
                    className="caption-4 text-[#8B1A22] mt-2"
                  >
                    {errorMsg}
                  </p>
                )}
              </div>
              <button type="submit" className="btn-main button-sm w-full justify-center">
                Join drop list
              </button>
            </form>
          )}
        </div>
      </div>
    </RevealSection>
  );
}
