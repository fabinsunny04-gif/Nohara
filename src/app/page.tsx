import { HeroSection } from "@/components/HeroSection";
import { ProductShowcase } from "@/components/ProductShowcase";
import { ProblemSolution } from "@/components/ProblemSolution";
import { TaglineReveal } from "@/components/TaglineReveal";
import { ReelsLookbook } from "@/components/ReelsLookbook";
import { BenefitsGrid } from "@/components/BenefitsGrid";
import { CommunityProof } from "@/components/CommunityProof";
import { FaqSection } from "@/components/FaqSection";
import { FinalCta } from "@/components/FinalCta";

export default function HomePage() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "How does the corset back adjust?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Lace up eyelets along the back let you adjust waist fit by up to two inches while keeping shoulder alignment structured.",
        },
      },
      {
        "@type": "Question",
        name: "Which size should I pick?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Choose your size by chest measurement in the XS to XXL size guide on each product page.",
        },
      },
      {
        "@type": "Question",
        name: "When will online checkout open?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Direct online payments and domestic shipping launch next. Items added to your bag stay saved locally.",
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <HeroSection />
      <ProductShowcase excludeSlugs={["noor", "meher", "mastani"]} />
      <ProblemSolution />
      <TaglineReveal />
      <ReelsLookbook />
      <BenefitsGrid />
      <CommunityProof />
      <FaqSection />
      <FinalCta />
    </>
  );
}
