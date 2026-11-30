"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  CaretDown,
  Check,
  Play,
  Ruler,
  ShoppingBag,
} from "@phosphor-icons/react";
import type { NoharaProduct, ProductSize } from "@/data/catalog";
import { useBag } from "@/context/BagContext";
import { SizeGuideModal } from "./SizeGuideModal";
import { ProductCard } from "./ProductCard";

interface ProductDetailClientProps {
  product: NoharaProduct;
  relatedProducts: NoharaProduct[];
}

export function ProductDetailClient({
  product,
  relatedProducts,
}: ProductDetailClientProps) {
  const { addItem } = useBag();
  const shouldReduceMotion = useReducedMotion();
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<ProductSize>("M");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<number | null>(0);

  const activeMedia = product.gallery[activeMediaIndex] || product.gallery[0];

  const handleAddToBag = () => {
    addItem({
      slug: product.slug,
      name: product.name,
      size: selectedSize,
      image: product.primaryImage,
      priceLabel: product.priceLabel,
    });
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
  };

  const accordions = [
    {
      title: "Fit and construction",
      body: (
        <p className="body-6 text-[#5C554F]">{product.fitGuidance}</p>
      ),
    },
    {
      title: "Fabric and wash care",
      body: (
        <div className="flex flex-col gap-2">
          <p className="body-6 text-[#5C554F]">
            Material specification: {product.fabricNote}
          </p>
          <ul className="list-disc pl-6 flex flex-col gap-1 body-6 text-[#5C554F]">
            {product.washCare.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ),
    },
    {
      title: "Shipping and size exchanges",
      body: (
        <p className="body-6 text-[#5C554F]">
          Standard domestic delivery window: {"{{shippingTimeline}}"}. Unused garments with intact tags qualify for size exchange within {"{{returnWindow}}"} once direct checkout launches.
        </p>
      ),
    },
  ];

  return (
    <div className="pt-4 pb-16 sm:pt-12 sm:pb-24 px-3.5 sm:px-8 max-w-[1440px] mx-auto">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 sm:gap-3 mb-4 sm:mb-8 caption-5 sm:caption-4 text-[#5C554F]"
      >
        <Link
          href="/collection"
          className="inline-flex items-center gap-1.5 sm:gap-2 text-[#141211] hover:text-[#42050A] transition-colors duration-300 focus-ring"
        >
          <ArrowLeft size={14} weight="regular" aria-hidden="true" />
          <span>Collection</span>
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[#141211] truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start">
        <div className="lg:col-span-7 flex flex-col gap-3 sm:gap-4">
          <div className="p-1.5 sm:p-2 rounded-xl sm:rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] shadow-soft">
            <div className="relative aspect-[4/5] sm:aspect-[3/4] w-full rounded-lg overflow-hidden bg-[#F3ECE1]">
              <AnimatePresence initial={false} mode="wait">
                <motion.div
                  key={`${activeMedia?.src}-${activeMediaIndex}`}
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.01 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0"
                >
                  {activeMedia?.type === "video" ? (
                    <video
                      src={activeMedia.src}
                      poster={activeMedia.poster}
                      controls
                      autoPlay
                      muted
                      loop
                      playsInline
                      aria-label={activeMedia.alt}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Image
                      src={activeMedia?.src || product.primaryImage}
                      alt={activeMedia?.alt || product.name}
                      fill
                      sizes="(max-width: 1024px) 100vw, 55vw"
                      className="object-cover"
                      priority
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {product.gallery.length > 1 && (
            <div
              role="list"
              aria-label="Product angle thumbnails"
              className="grid grid-cols-4 sm:grid-cols-5 gap-2 sm:gap-3"
            >
              {product.gallery.map((media, idx) => {
                const isSelected = idx === activeMediaIndex;
                return (
                  <button
                    key={`${media.src}-${idx}`}
                    type="button"
                    onClick={() => setActiveMediaIndex(idx)}
                    aria-label={`View ${media.label}`}
                    aria-current={isSelected ? "true" : undefined}
                    className={`group p-1 rounded-xl border flex flex-col gap-1 text-left focus-ring cursor-pointer transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isSelected
                        ? "border-[#42050A] bg-[#42050A] text-[#FAF7F2]"
                        : "border-[#E6DDD1] bg-[#FFFFFF] text-[#5C554F] hover:border-[#42050A]/50"
                    }`}
                  >
                    <div className="relative aspect-[3/4] w-full rounded-lg overflow-hidden bg-[#F3ECE1]">
                      <Image
                        src={
                          media.type === "video"
                            ? media.poster || product.primaryImage
                            : media.src
                        }
                        alt={media.label}
                        fill
                        sizes="120px"
                        className="object-cover"
                      />
                      {media.type === "video" && (
                        <span className="absolute inset-0 flex items-center justify-center bg-[#141211]/35 text-[#FFFFFF]">
                          <Play size={18} weight="fill" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <span className="px-1 caption-5 truncate">
                      {media.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-24 flex flex-col gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="caption-4 tracking-[0.18em] uppercase text-[#42050A]">
                {product.category}
              </span>
              {product.featuredOn && (
                <span className="caption-5 text-[#5C554F]">
                  · Featured on {product.featuredOn}
                </span>
              )}
            </div>

            <h1 className="font-editorial heading-2 text-[#141211] mt-2">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-3 mt-3">
              <span className="title-1 text-[#141211]">
                {product.priceLabel}
              </span>
              <span className="caption-5 text-[#827A73]">
                Tax and shipping finalized at D2C checkout
              </span>
            </div>

            <p className="body-3 text-[#5C554F] mt-4">
              {product.shortDescription}
            </p>
            <p className="body-6 text-[#5C554F] mt-2">
              {product.editorialNote}
            </p>
          </div>

          <div className="h-px w-full bg-[#E8E2D9]" aria-hidden="true" />

          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="caption-5 text-[#827A73]">Neckline</dt>
              <dd className="title-4 text-[#141211] mt-1">{product.neckline}</dd>
            </div>
            <div>
              <dt className="caption-5 text-[#827A73]">Sleeves</dt>
              <dd className="title-4 text-[#141211] mt-1">{product.sleeveStyle}</dd>
            </div>
            <div>
              <dt className="caption-5 text-[#827A73]">Back design</dt>
              <dd className="title-4 text-[#141211] mt-1">{product.backDetail}</dd>
            </div>
            <div>
              <dt className="caption-5 text-[#827A73]">Print palette</dt>
              <dd className="title-4 text-[#141211] mt-1">{product.printPalette}</dd>
            </div>
          </dl>

          <div className="h-px w-full bg-[#E8E2D9]" aria-hidden="true" />

          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="caption-4 uppercase tracking-[0.1em] text-[#141211]">
                Select size · {selectedSize}
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1 caption-4 text-[#42050A] underline underline-offset-4 focus-ring cursor-pointer"
              >
                <Ruler size={14} weight="regular" aria-hidden="true" />
                <span>Size guide</span>
              </button>
            </div>

            <div
              className="grid grid-cols-6 gap-2"
              role="radiogroup"
              aria-label="Select garment size"
            >
              {product.sizes.map((size) => {
                const active = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedSize(size)}
                    className={`py-2 px-2 rounded-sm border button-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] focus-ring cursor-pointer ${
                      active
                        ? "bg-[#42050A] border-[#42050A] text-[#FAF8F5]"
                        : "bg-[#FFFFFF] border-[#E8E2D9] text-[#141211] hover:border-[#141211]"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleAddToBag}
              className="btn-main button-md w-full justify-center py-3"
            >
              {justAdded ? (
                <>
                  <Check size={16} weight="bold" aria-hidden="true" />
                  <span>Saved to bag</span>
                </>
              ) : (
                <>
                  <ShoppingBag size={16} weight="regular" aria-hidden="true" />
                  <span>Add to bag · Size {selectedSize}</span>
                </>
              )}
            </button>

            <p className="caption-5 text-[#827A73]">
              Selected pieces stay saved inside your bag ahead of direct store launch.
            </p>
          </div>

          <div>
            {accordions.map((item, idx) => {
              const isOpen = openAccordion === idx;
              return (
                <div key={item.title}>
                  <div className="h-px w-full bg-[#E8E2D9]" aria-hidden="true" />
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenAccordion(isOpen ? null : idx)}
                    className="w-full py-4 text-left flex items-center justify-between gap-4 focus-ring cursor-pointer"
                  >
                    <span className="title-4 text-[#141211]">{item.title}</span>
                    <CaretDown
                      size={16}
                      weight="regular"
                      aria-hidden="true"
                      className={`text-[#42050A] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isOpen ? "rotate-180" : "rotate-0"
                      }`}
                    />
                  </button>
                  {isOpen && <div className="pb-4">{item.body}</div>}
                </div>
              );
            })}
            <div className="h-px w-full bg-[#E8E2D9]" aria-hidden="true" />
          </div>
        </div>
      </div>

      <section aria-labelledby="related-heading" className="mt-14 sm:mt-24">
        <div className="h-px w-full bg-[#E8E2D9] mb-8 sm:mb-12" aria-hidden="true" />
        <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <span className="caption-5 sm:caption-4 tracking-[0.2em] uppercase text-[#42050A]">
              COMPLETE THE LOOK
            </span>
            <h2 id="related-heading" className="font-editorial heading-4 sm:heading-3 text-[#141211] mt-1">
              More from Nohara
            </h2>
          </div>
          <Link href="/collection" className="btn-secondary button-sm shrink-0">
            View all
          </Link>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {relatedProducts.map((item) => (
            <ProductCard key={item.slug} product={item} />
          ))}
        </div>
      </section>

      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
      />
    </div>
  );
}
