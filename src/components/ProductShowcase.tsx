"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { PRODUCTS, type ProductSilhouetteTag } from "@/data/catalog";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";
import { RevealSection } from "./RevealSection";

const FILTERS: Array<"All" | ProductSilhouetteTag> = [
  "All",
  "Bell sleeves",
  "Halter neck",
  "Noodle strap",
  "Corset back",
];

interface ProductShowcaseProps {
  showViewAllLink?: boolean;
  excludeSlugs?: string[];
}

export function ProductShowcase({
  showViewAllLink = true,
  excludeSlugs,
}: ProductShowcaseProps) {
  const [selectedFilter, setSelectedFilter] = useState<
    "All" | ProductSilhouetteTag
  >("All");
  const [isFiltering, setIsFiltering] = useState(false);

  const handleFilterChange = (filter: "All" | ProductSilhouetteTag) => {
    if (filter === selectedFilter) return;
    setIsFiltering(true);
    setSelectedFilter(filter);
    window.setTimeout(() => setIsFiltering(false), 200);
  };

  const baseCatalog = excludeSlugs?.length
    ? PRODUCTS.filter((p) => !excludeSlugs.includes(p.slug))
    : PRODUCTS;

  const filteredProducts =
    selectedFilter === "All"
      ? baseCatalog
      : baseCatalog.filter((p) => p.tags.includes(selectedFilter));

  return (
    <RevealSection
      id="collection"
      immediate
      className="bg-[#FFFFFF] pt-4 pb-10 sm:pt-11 sm:pb-16 px-3.5 sm:px-8"
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="flex flex-col items-center text-center gap-3 sm:gap-4 mb-7 sm:mb-10">
          <span className="text-[11px] sm:text-xs font-normal tracking-[0.2em] sm:tracking-[0.22em] uppercase text-[#42050A]">
            FRESH DROPS · ROOTED BUT NEVER BASIC
          </span>
          <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-balance text-[#141211]">
            Signature short kurtis
          </h2>

          <div className="w-full flex justify-center mt-1 sm:mt-2">
            <div
              role="tablist"
              aria-label="Filter kurtis by silhouette"
              className="inline-flex flex-nowrap sm:flex-wrap items-center gap-1 p-1 rounded-none bg-[#FAF7F2] border border-[#E6DDD1] max-w-full overflow-x-auto no-scrollbar"
            >
              {FILTERS.map((filter) => {
                const active = selectedFilter === filter;
                return (
                  <button
                    key={filter}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleFilterChange(filter)}
                    className={`px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-none text-[11px] sm:text-xs font-medium uppercase tracking-[0.08em] whitespace-nowrap shrink-0 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-ring cursor-pointer ${
                      active
                        ? "bg-[#42050A] text-[#FAF7F2]"
                        : "text-[#5C554F] hover:text-[#42050A]"
                    }`}
                  >
                    {filter}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {isFiltering ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {[0, 1, 2, 3].map((idx) => (
              <ProductCardSkeleton key={idx} />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-8 rounded-none bg-[#FAF7F2] border border-[#E6DDD1] text-center">
            <p className="title-2 text-[#141211]">No pieces match this cut</p>
            <button
              type="button"
              onClick={() => handleFilterChange("All")}
              className="btn-main button-sm mt-4"
            >
              Show all pieces
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        )}

        {showViewAllLink && (
          <div className="mt-8 sm:mt-12 flex justify-center">
            <Link href="/collection" className="btn-secondary button-sm rounded-none">
              <span>Explore all {PRODUCTS.length} pieces</span>
              <ArrowRight size={14} weight="regular" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </RevealSection>
  );
}
