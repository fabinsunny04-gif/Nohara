"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { RevealSection } from "./RevealSection";

const CREATOR_SPOTLIGHTS = [
  {
    handle: "@theerrthaah",
    metric: "5,254 likes",
    image: "/products/theertha-look.jpg",
    alt: "Theertha wearing Nohara Chandhini noodle strap kurti styled with denim shorts",
    slug: "chandhini",
    note: "Paired with denim shorts and oxidized silver.",
  },
  {
    handle: "@charuu.g",
    metric: "1,041 likes",
    image: "/products/charu-front.jpg",
    alt: "Charu wearing Ivory Geometric Bell Sleeve Kurti with dark denim",
    slug: "ivory-diamond-bell",
    note: "Ivory geometric bell sleeves with wide jeans.",
  },
  {
    handle: "@vismayasasikumar",
    metric: "4 frame feature",
    image: "/products/vismaya-portrait.jpg",
    alt: "Vismaya Sasikumar wearing Chandhini Short Kurti by the water",
    slug: "chandhini",
    note: "Lakeside editorial highlighting the corset fit.",
  },
  {
    handle: "@janecthompson · @_angeline.viola_",
    metric: "Community baddies",
    image: "/products/customers-baddies.jpg",
    alt: "Nohara customers styling a monochrome square-neck kurti and Mastani outdoors",
    slug: "mastani",
    note: "Customers styling Nohara prints in daylight.",
  },
];

export function CommunityProof() {
  return (
    <RevealSection
      id="community"
      className="py-12 sm:py-24 px-3.5 sm:px-8 bg-[#FFFFFF]"
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-10">
          <div>
            <span className="caption-5 sm:caption-4 tracking-[0.2em] uppercase text-[#42050A]">
              COMMUNITY LOOKBOOK
            </span>
            <h2 className="font-editorial text-2xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-balance text-[#141211] mt-1 sm:mt-2">
              Worn by Nohara baddies
            </h2>
          </div>
          <p className="caption-2 sm:body-6 text-[#5C554F] max-w-[400px]">
            Real creator looks and verified post engagement from the Nohara community.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          {CREATOR_SPOTLIGHTS.map((spot) => (
            <Link
              key={spot.handle}
              href={`/products/${spot.slug}`}
              className="group p-1.5 sm:p-2 rounded-xl sm:rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] flex flex-col gap-2 sm:gap-3 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#42050A]/50 hover:shadow-soft focus-ring"
            >
              <div className="relative aspect-[3/4] w-full rounded-lg overflow-hidden bg-[#F3ECE1]">
                <Image
                  src={spot.image}
                  alt={spot.alt}
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                />
                <div className="absolute top-2 left-2 sm:top-3 sm:left-3 py-0.5 px-2 sm:py-1 sm:px-3 rounded-full bg-[#42050A]/90 backdrop-blur-md text-[#DFBE8E] text-[10px] sm:text-xs font-medium max-w-[calc(100%-16px)] truncate">
                  {spot.metric}
                </div>
              </div>
              <div className="px-1 sm:px-2 pb-1 sm:pb-2">
                <span className="text-xs sm:text-sm font-medium text-[#42050A] block truncate">
                  {spot.handle}
                </span>
                <p className="text-[11px] sm:text-sm text-[#5C554F] mt-0.5 sm:mt-1 line-clamp-2 leading-snug">
                  {spot.note}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </RevealSection>
  );
}
