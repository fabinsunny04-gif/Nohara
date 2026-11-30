"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import type { NoharaProduct } from "@/data/catalog";

interface ProductCardProps {
  product: NoharaProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const hasAlternate = product.hoverImage !== product.primaryImage;

  return (
    <article className="group relative rounded-none overflow-hidden bg-[#F3ECE1] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-soft">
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
            hasAlternate
              ? "group-hover:opacity-0 group-hover:scale-[1.03]"
              : "group-hover:scale-[1.03]"
          }`}
        />
        {hasAlternate && (
          <Image
            src={product.hoverImage}
            alt={`${product.name} alternate angle`}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover opacity-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 group-hover:scale-[1.03]"
          />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 sm:h-2/5 bg-gradient-to-t from-[#160205]/92 via-[#160205]/45 to-transparent"
        />

        <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-4 flex flex-col gap-0.5 sm:gap-1">
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-2">
            <h3 className="text-[13px] leading-tight sm:text-sm font-medium text-[#FAF7F2] truncate group-hover:text-[#DFBE8E] transition-colors duration-300">
              {product.name}
            </h3>
            <span className="text-[11px] sm:text-sm font-semibold text-[#DFBE8E] shrink-0">
              {product.priceLabel}
            </span>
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
}

export function ProductCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="aspect-[3/4] w-full rounded-none bg-[#EFE6D8] animate-pulse"
    />
  );
}
