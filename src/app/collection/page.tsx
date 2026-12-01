import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { ProductShowcase } from "@/components/ProductShowcase";
import { FinalCta } from "@/components/FinalCta";
import {
  getStorefrontData,
  toShowcaseCardProducts,
} from "@/lib/store-data";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Full Collection | Nohara by Kezeiah",
  description:
    "Browse every Nohara short kurti silhouette including Kalyani, Duah, Noor, Meher, Zalima, Chandhini, Gulabi, Mastani, Sheela, Roohi, and featured creator looks.",
};

export default async function CollectionPage() {
  const storefront = await getStorefrontData();
  const collectionProducts = toShowcaseCardProducts(storefront.products, true);

  return (
    <div className="pt-6 sm:pt-12">
      <div className="max-w-[1440px] mx-auto px-3.5 sm:px-8 pb-8 sm:pb-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2 caption-4 text-[#141211] hover:text-[#42050A] transition-colors duration-300 focus-ring"
        >
          <ArrowLeft size={14} weight="regular" aria-hidden="true" />
          <span>Back to home</span>
        </Link>

        <div className="mt-6 max-w-[680px]">
          <h1 className="font-editorial heading-1 text-[#141211] mt-1">
            Every silhouette in one place
          </h1>
          <p className="text-xs sm:text-base leading-relaxed text-[#5C554F] mt-2.5 sm:mt-3">
            Filter across flared bell sleeves, backless halter cuts, open corset backs, and slender noodle straps, or open any piece for multi angle galleries and sizing specs.
          </p>
        </div>
      </div>

      <ProductShowcase
        showViewAllLink={false}
        enableSearch
        productsOverride={collectionProducts}
      />
      <FinalCta />
    </div>
  );
}
