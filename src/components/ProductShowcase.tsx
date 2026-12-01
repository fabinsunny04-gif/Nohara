"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, MagnifyingGlass, X } from "@phosphor-icons/react";
import type { NoharaProduct, ProductSilhouetteTag } from "@/lib/types";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "./ProductCard";
import { RevealSection } from "./RevealSection";

const DEFAULT_FILTERS: ProductSilhouetteTag[] = [
  "Bell sleeves",
  "Halter neck",
  "Noodle strap",
  "Corset back",
];

interface ProductShowcaseProps {
  showViewAllLink?: boolean;
  excludeSlugs?: string[];
  homeOnly?: boolean;
  enableSearch?: boolean;
  productsOverride?: NoharaProduct[];
  totalCountOverride?: number;
}

export function ProductShowcase({
  showViewAllLink = true,
  excludeSlugs,
  homeOnly = false,
  enableSearch = false,
  productsOverride,
  totalCountOverride,
}: ProductShowcaseProps) {
  const { products: storeProducts } = useStore();
  const allProducts = productsOverride ?? storeProducts;

  const [selectedFilter, setSelectedFilter] = useState<
    "All" | ProductSilhouetteTag
  >("All");
  const [searchQuery, setSearchQuery] = useState("");

  const handleFilterChange = (filter: "All" | ProductSilhouetteTag) => {
    if (filter === selectedFilter) return;
    setSelectedFilter(filter);
  };

  const baseCatalog = useMemo(
    () =>
      homeOnly
        ? allProducts.filter((p) =>
            excludeSlugs?.length
              ? !excludeSlugs.includes(p.slug)
              : p.showOnHome !== false
          )
        : excludeSlugs?.length
          ? allProducts.filter((p) => !excludeSlugs.includes(p.slug))
          : allProducts,
    [allProducts, excludeSlugs, homeOnly]
  );

  const filters = useMemo(() => {
    const seen = new Set<string>(DEFAULT_FILTERS.map((f) => f.toLowerCase()));
    const dynamicTags: ProductSilhouetteTag[] = [...DEFAULT_FILTERS];
    for (const product of baseCatalog) {
      for (const rawTag of product.tags || []) {
        const trimmed = rawTag.trim();
        if (!trimmed) continue;
        const key = trimmed.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          dynamicTags.push(trimmed);
        }
      }
    }
    return ["All", ...dynamicTags] as Array<"All" | ProductSilhouetteTag>;
  }, [baseCatalog]);

  const searchIndex = useMemo(() => {
    if (!enableSearch) return null;
    return new Map(
      baseCatalog.map((p) => [
        p.slug,
        [
          p.name,
          p.slug,
          p.category,
          p.shortDescription,
          p.neckline,
          p.sleeveStyle,
          p.backDetail,
          p.printPalette,
          p.fabricNote,
          p.featuredOn || "",
          ...p.tags,
        ]
          .join(" ")
          .toLowerCase(),
      ])
    );
  }, [baseCatalog, enableSearch]);

  const searchTokens = useMemo(
    () =>
      searchQuery
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean),
    [searchQuery]
  );

  const filteredProducts = useMemo(() => {
    const bySilhouette =
      selectedFilter === "All"
        ? baseCatalog
        : baseCatalog.filter((p) => p.tags.includes(selectedFilter));

    if (!enableSearch || searchTokens.length === 0 || !searchIndex) {
      return bySilhouette;
    }

    return bySilhouette.filter((p) => {
      const searchable = searchIndex.get(p.slug) || "";
      return searchTokens.every((token) => searchable.includes(token));
    });
  }, [baseCatalog, enableSearch, searchIndex, searchTokens, selectedFilter]);

  const hasActiveFilters =
    selectedFilter !== "All" || (enableSearch && searchTokens.length > 0);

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

          {enableSearch && (
            <div className="w-full max-w-xs sm:max-w-sm mx-auto">
              <label htmlFor="collection-search" className="sr-only">
                Search short kurtis by name, print, neckline, or cut
              </label>
              <div className="relative flex items-center rounded-full bg-[#FAF7F2] border border-[#E6DDD1] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-within:border-[#42050A] focus-within:bg-[#FFFFFF] focus-within:shadow-sm">
                <MagnifyingGlass
                  size={14}
                  weight="regular"
                  aria-hidden="true"
                  className="ml-3.5 text-[#42050A]/75 shrink-0"
                />
                <input
                  id="collection-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search kurtis, prints, cuts..."
                  className="w-full bg-transparent px-2.5 py-1.5 sm:py-2 text-xs sm:text-[13px] text-[#141211] placeholder:text-[#827A73] focus:outline-none"
                />
                {searchQuery.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search query"
                    className="mr-1.5 p-1 rounded-full text-[#5C554F] hover:text-[#42050A] hover:bg-[#FAF7F2] transition-colors focus-ring cursor-pointer"
                  >
                    <X size={13} weight="bold" aria-hidden="true" />
                  </button>
                )}
              </div>
              {hasActiveFilters && (
                <p className="text-[11px] text-[#827A73] mt-1.5 font-numeric">
                  Showing {filteredProducts.length} of {baseCatalog.length} pieces
                </p>
              )}
            </div>
          )}

          <div className="w-full flex justify-center mt-1 sm:mt-2">
            <div
              role="tablist"
              aria-label="Filter kurtis by silhouette"
              className="inline-flex flex-nowrap sm:flex-wrap items-center gap-1 p-1 rounded-none bg-[#FAF7F2] border border-[#E6DDD1] max-w-full overflow-x-auto no-scrollbar"
            >
              {filters.map((filter) => {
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

        {filteredProducts.length === 0 ? (
          <div className="p-8 rounded-none bg-[#FAF7F2] border border-[#E6DDD1] text-center">
            <p className="title-2 text-[#141211]">
              {searchQuery.trim()
                ? `No pieces match "${searchQuery.trim()}"`
                : "No pieces match this cut"}
            </p>
            <p className="caption-2 text-[#5C554F] mt-1">
              Try clearing your search or switching back to all silhouettes.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                handleFilterChange("All");
              }}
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
              <span>Explore all {totalCountOverride ?? allProducts.length} pieces</span>
              <ArrowRight size={14} weight="regular" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </RevealSection>
  );
}
