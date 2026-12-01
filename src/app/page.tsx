import { HeroSection } from "@/components/HeroSection";
import { ProductShowcase } from "@/components/ProductShowcase";
import { ProblemSolution } from "@/components/ProblemSolution";
import { TaglineReveal } from "@/components/TaglineReveal";
import { ReelsLookbook } from "@/components/ReelsLookbook";
import { BenefitsGrid } from "@/components/BenefitsGrid";
import { CommunityProof } from "@/components/CommunityProof";
import { FaqSection } from "@/components/FaqSection";
import { FinalCta } from "@/components/FinalCta";
import {
  getStorefrontData,
  toShowcaseCardProducts,
} from "@/lib/store-data";

export const revalidate = 60;

export default async function HomePage() {
  const storefront = await getStorefrontData();
  const isDefaultSource = storefront.dataSource === "defaults";
  const defaultExcluded = new Set(["noor", "meher", "mastani"]);
  const homeProducts = toShowcaseCardProducts(
    storefront.products.filter((p) =>
      isDefaultSource ? !defaultExcluded.has(p.slug) : p.showOnHome !== false
    ),
    false
  );

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: storefront.faqs.slice(0, 6).map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <HeroSection
        desktopUrl={storefront.settings.heroDesktopUrl}
        mobileUrl={storefront.settings.heroMobileUrl}
      />
      <ProductShowcase
        homeOnly
        productsOverride={homeProducts}
        totalCountOverride={storefront.products.length}
      />
      <ProblemSolution />
      <TaglineReveal />
      <ReelsLookbook reels={storefront.reels} />
      <BenefitsGrid />
      <CommunityProof spotlights={storefront.spotlights} />
      <FaqSection faqs={storefront.faqs} />
      <FinalCta />
    </>
  );
}
