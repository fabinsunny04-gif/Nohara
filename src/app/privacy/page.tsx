import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";

export const metadata: Metadata = {
  title: "Privacy Policy | Nohara by Kezeiah",
  description:
    "Privacy policy for the Nohara by Kezeiah clothing showcase and upcoming direct to consumer storefront.",
};

export default function PrivacyPage() {
  return (
    <div className="py-16 sm:py-24 px-4 sm:px-8 max-w-3xl mx-auto">
      <Link
        href="/"
        className="inline-flex items-center gap-2 caption-4 text-[#141211] hover:text-[#42050A] transition-colors duration-300 focus-ring"
      >
        <ArrowLeft size={14} weight="regular" aria-hidden="true" />
        <span>Return home</span>
      </Link>

      <h1 className="font-editorial heading-2 text-[#141211] mt-6">
        Privacy policy
      </h1>
      <p className="caption-2 text-[#5C554F] mt-2">
        Effective date: November 30, 2026 · Nohara by Kezeiah
      </p>

      <div className="mt-10 flex flex-col gap-8">
        <section>
          <div className="h-px w-full bg-[#E8E2D9] mb-6" aria-hidden="true" />
          <h2 className="title-2 text-[#141211]">1. Information stored locally</h2>
          <p className="body-6 text-[#5C554F] mt-2">
            Your selected garment pieces, sizes, and bag counts are stored only inside your browser local storage so your bag remains intact across page visits. No payment card numbers or sensitive personal records are collected on this showcase site.
          </p>
        </section>

        <section>
          <div className="h-px w-full bg-[#E8E2D9] mb-6" aria-hidden="true" />
          <h2 className="title-2 text-[#141211]">2. Drop alert emails</h2>
          <p className="body-6 text-[#5C554F] mt-2">
            If you submit an email address for early drop notifications, it will be used exclusively for product restock and online store launch updates once checkout goes live.
          </p>
        </section>

        <section>
          <div className="h-px w-full bg-[#E8E2D9] mb-6" aria-hidden="true" />
          <h2 className="title-2 text-[#141211]">3. Contact details</h2>
          <p className="body-6 text-[#5C554F] mt-2">
            For questions regarding privacy or upcoming store orders, reach Nohara by Kezeiah at {"{{contactEmail}}"}.
          </p>
        </section>
      </div>
    </div>
  );
}
