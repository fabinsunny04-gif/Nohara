import React from "react";
import { getImageProps } from "next/image";

interface HeroSectionProps {
  desktopUrl?: string;
  mobileUrl?: string;
}

export function HeroSection({
  desktopUrl = "/hero/baddie-hero.webp",
  mobileUrl = "/hero/hero-baddies-mobile.jpg",
}: HeroSectionProps) {
  const common = {
    alt: "Nohara illustrated metro editorial showcasing six patterned short kurtis",
    fill: true,
    sizes: "100vw",
    quality: 85,
  };

  const {
    props: { srcSet: desktopSrcSet },
  } = getImageProps({
    ...common,
    src: desktopUrl,
  });

  const {
    props: { srcSet: mobileSrcSet, ...mobileImgProps },
  } = getImageProps({
    ...common,
    src: mobileUrl,
    loading: "eager",
    fetchPriority: "high",
  });

  return (
    <section
      aria-label="Nohara editorial showcase"
      className="relative w-full bg-[#FAF7F2] overflow-hidden"
    >
      <h1 className="sr-only">
        Nohara by Kezeiah Contemporary Short Kurtis
      </h1>

      <div className="relative w-full aspect-[4/5] md:aspect-auto md:h-[72svh] md:min-h-[480px] md:max-h-[700px]">
        <picture>
          <source media="(min-width: 768px)" srcSet={desktopSrcSet} sizes="100vw" />
          <img
            {...mobileImgProps}
            srcSet={mobileSrcSet}
            alt={common.alt}
            className="object-cover object-center md:object-[center_32%]"
          />
        </picture>
      </div>
    </section>
  );
}
