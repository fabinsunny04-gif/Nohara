"use client";

import React, { memo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, Star } from "@phosphor-icons/react";
import { formatInr, type NoharaProduct } from "@/lib/types";
import { useWishlist } from "@/context/WishlistContext";

interface ProductCardProps {
  product: NoharaProduct;
}

export const ProductCard = memo(function ProductCard({ product }: ProductCardProps) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const hasAlternate = product.hoverImage !== product.primaryImage;
  const wishlisted = isWishlisted(product.slug);
  const [hoverActivated, setHoverActivated] = useState(false);
  const [hoverLoaded, setHoverLoaded] = useState(false);

  const hasVariants = (product.variants?.length ?? 0) > 0;
  const totalStock = hasVariants
    ? (product.variants ?? []).reduce((sum, v) => sum + (v.isActive ? v.stockQty : 0), 0)
    : 1;
  const isSoldOut = hasVariants && totalStock === 0;

  return (
    <article
      onPointerEnter={(e) => {
        if (hasAlternate && e.pointerType !== "touch") {
          setHoverActivated(true);
        }
      }}
      onFocus={() => {
        if (hasAlternate) setHoverActivated(true);
      }}
      className="group relative rounded-none overflow-hidden bg-[#F3ECE1] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-soft"
    >
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleWishlist(product.slug);
        }}
        aria-label={
          wishlisted
            ? `Remove ${product.name} from wishlist`
            : `Add ${product.name} to wishlist`
        }
        aria-pressed={wishlisted}
        className={`absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full backdrop-blur-md inline-flex items-center justify-center transition-all duration-300 cursor-pointer focus-ring ${
          wishlisted
            ? "bg-[#42050A] text-[#DFBE8E]"
            : "bg-[#FAF7F2]/85 text-[#42050A] hover:bg-[#FFFFFF]"
        }`}
      >
        <Heart
          size={15}
          weight={wishlisted ? "fill" : "regular"}
          aria-hidden="true"
        />
      </button>

      {isSoldOut && (
        <span className="absolute top-2.5 left-2.5 z-20 px-2 py-0.5 bg-[#141211]/85 text-[#FAF7F2] text-[10px] uppercase tracking-wider font-medium">
          Sold out
        </span>
      )}

      <Link
        href={`/products/${product.slug}`}
        className="block relative aspect-[3/4] w-full rounded-none overflow-hidden focus-ring"
      >
        <Image
          src={product.primaryImage}
          alt={product.gallery[0]?.alt || product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className={`object-cover transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            hasAlternate && hoverLoaded
              ? "group-hover:opacity-0 group-hover:scale-[1.03]"
              : "group-hover:scale-[1.03]"
          }`}
        />
        {hasAlternate && hoverActivated && (
          <Image
            src={product.hoverImage}
            alt={`${product.name} alternate angle`}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            onLoad={() => setHoverLoaded(true)}
            className={`object-cover opacity-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              hoverLoaded ? "group-hover:opacity-100 group-hover:scale-[1.03]" : ""
            }`}
          />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 sm:h-2/5 bg-gradient-to-t from-[#160205]/92 via-[#160205]/45 to-transparent"
        />

        <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-4 flex flex-col gap-0.5 sm:gap-1">
          {product.ratingSummary && product.ratingSummary.reviewCount > 0 && (
            <div className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-numeric font-medium text-[#DFBE8E]">
              <Star
                size={11}
                weight="fill"
                className="text-[#DFBE8E] shrink-0"
                aria-hidden="true"
              />
              <span>{product.ratingSummary.averageRating.toFixed(1)}</span>
              <span className="text-[#EFE6D8]/75">
                ({product.ratingSummary.reviewCount})
              </span>
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-2">
            <h3 className="text-[13px] leading-tight sm:text-sm font-medium text-[#FAF7F2] truncate group-hover:text-[#DFBE8E] transition-colors duration-300">
              {product.name}
            </h3>
            <div className="flex items-baseline gap-1.5 shrink-0">
              <span className="text-[11px] sm:text-sm font-semibold text-[#DFBE8E]">
                {product.priceLabel}
              </span>
              {product.compareAtPriceInr &&
                product.compareAtPriceInr > product.priceInr && (
                  <span className="text-[10px] text-[#EFE6D8]/70 line-through">
                    {formatInr(product.compareAtPriceInr)}
                  </span>
                )}
            </div>
          </div>
          <p className="text-[11px] sm:text-xs text-[#EFE6D8]/90 truncate">
            <span className="sm:hidden">{product.tags.join(" · ")}</span>
            <span className="hidden sm:inline">
              {product.neckline} · {product.sleeveStyle}
            </span>
          </p>
        </div>
      </Link>
    </article>
  );
});

export function ProductCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="aspect-[3/4] w-full rounded-none bg-[#EFE6D8] animate-pulse"
    />
  );
}
