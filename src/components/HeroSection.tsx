import React from "react";
import Image from "next/image";

export function HeroSection() {
  return (
    <section
      aria-label="Nohara editorial showcase"
      className="relative w-full bg-[#FAF7F2] overflow-hidden"
    >
      <h1 className="sr-only">
        Nohara by Kezeiah Contemporary Short Kurtis
      </h1>

      <div className="relative w-full aspect-[4/5] md:hidden">
        <Image
          src="/hero/hero-baddies-mobile.jpg"
          alt="Nohara illustrated metro editorial showcasing six patterned short kurtis"
          fill
          sizes="100vw"
          priority
          className="object-cover object-center"
        />
      </div>

      <div className="hidden md:block relative w-full h-[72svh] min-h-[480px] max-h-[700px]">
        <Image
          src="/hero/baddie-hero.webp"
          alt="Nohara illustrated metro editorial showcasing six patterned short kurtis"
          fill
          sizes="100vw"
          priority
          className="object-cover object-[center_32%]"
        />
      </div>
    </section>
  );
}
