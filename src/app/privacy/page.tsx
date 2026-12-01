import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { getStoreSettings } from "@/lib/store-data";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Privacy Policy | Nohara by Kezeiah",
  description:
    "Privacy policy for Nohara by Kezeiah online store, accounts, and Cashfree D2C payments.",
};

export default async function PrivacyPage() {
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
        Privacy policy
      </h1>
      <p className="caption-2 text-[#5C554F] mt-2">
        Effective date: December 1, 2026 · {settings.brandName}
      </p>

      <div className="mt-10 flex flex-col gap-8">
        <section>
          <div className="h-px w-full bg-[#E8E2D9] mb-6" aria-hidden="true" />
          <h2 className="title-2 text-[#141211]">1. Orders, accounts & payments</h2>
          <p className="body-6 text-[#5C554F] mt-2">
            When you create an account, save wishlist items, or place an order, we collect your name, email, phone number, and delivery address solely to process fulfillment, order tracking, and exchanges. Online payments are processed securely via Cashfree Payments; card/UPI credentials are never stored on Nohara servers.
          </p>
        </section>

        <section>
          <div className="h-px w-full bg-[#E8E2D9] mb-6" aria-hidden="true" />
          <h2 className="title-2 text-[#141211]">2. Bag sync & drop alert emails</h2>
          <p className="body-6 text-[#5C554F] mt-2">
            Your shopping bag and wishlist stay saved locally in browser storage and sync to your account when logged in. Drop list emails are used strictly for restock and new launch notifications.
          </p>
        </section>

        <section>
          <div className="h-px w-full bg-[#E8E2D9] mb-6" aria-hidden="true" />
          <h2 className="title-2 text-[#141211]">3. Contact details</h2>
          <p className="body-6 text-[#5C554F] mt-2">
            For questions regarding privacy, refunds, or store orders, reach{" "}
            {settings.brandName} at {settings.contactEmail}.
          </p>
        </section>
      </div>
    </div>
  );
}
