import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { getStoreSettings } from "@/lib/store-data";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Terms of Use | Nohara by Kezeiah",
  description:
    "Terms of use, shipping windows, and exchange policies for Nohara by Kezeiah.",
};

export default async function TermsPage() {
  const settings = await getStoreSettings();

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
        Terms of use
      </h1>
      <p className="caption-2 text-[#5C554F] mt-2">
        Effective date: December 1, 2026 · {settings.brandName}
      </p>

      <div className="mt-10 flex flex-col gap-8">
        <section>
          <div className="h-px w-full bg-[#E8E2D9] mb-6" aria-hidden="true" />
          <h2 className="title-2 text-[#141211]">
            1. Pricing, shipping & exchanges
          </h2>
          <p className="body-6 text-[#5C554F] mt-2">
            All listed prices are in Indian Rupees (INR) inclusive of applicable taxes ({settings.gstPercent}% GST). Domestic delivery typically takes {settings.shippingTimeline}. Unworn garments with intact tags qualify for size exchanges within {settings.returnWindow} of delivery by reaching {settings.contactEmail}.
          </p>
        </section>

        <section>
          <div className="h-px w-full bg-[#E8E2D9] mb-6" aria-hidden="true" />
          <h2 className="title-2 text-[#141211]">2. Brand imagery and designs</h2>
          <p className="body-6 text-[#5C554F] mt-2">
            All Nohara crests, wordmarks, product prints, editorial photography, and campaign reels remain the intellectual property of {settings.brandName} and participating creators.
          </p>
        </section>

        <section>
          <div className="h-px w-full bg-[#E8E2D9] mb-6" aria-hidden="true" />
          <h2 className="title-2 text-[#141211]">3. Sizing and color display</h2>
          <p className="body-6 text-[#5C554F] mt-2">
            Hand-block natural dye prints and outdoor daylight photography can vary slightly across calibrated screens. Refer to individual silhouette notes and size chart figures before checkout.
          </p>
        </section>
      </div>
    </div>
  );
}
