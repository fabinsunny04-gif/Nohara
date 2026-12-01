"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowsClockwise,
  CaretDown,
  Check,
  Dress,
  Heart,
  Palette,
  Play,
  Ruler,
  Scissors,
  ShoppingBag,
  SlidersHorizontal,
  Sparkle,
  Truck,
} from "@phosphor-icons/react";
import {
  formatInr,
  type NoharaProduct,
  type ProductRatingSummary,
  type ProductSize,
} from "@/lib/types";
import { useBag } from "@/context/BagContext";
import { useWishlist } from "@/context/WishlistContext";
import { useStore } from "@/context/StoreContext";
import { usePrefersReducedMotion } from "@/lib/motion";
import { ProductCard } from "./ProductCard";
import { StarRatingDisplay } from "./StarRating";
import { ProductReviewsSection } from "./ProductReviewsSection";

const LazySizeGuideModal = dynamic(
  () => import("./SizeGuideModal").then((mod) => mod.SizeGuideModal),
  { ssr: false }
);

interface ProductDetailClientProps {
  product: NoharaProduct;
  relatedProducts: NoharaProduct[];
}

export function ProductDetailClient({
  product,
  relatedProducts,
}: ProductDetailClientProps) {
  const router = useRouter();
  const { addItem } = useBag();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { settings, trackEvent } = useStore();
  const shouldReduceMotion = usePrefersReducedMotion();
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [visitedSlides, setVisitedSlides] = useState<number[]>([0]);
  const [selectedSize, setSelectedSize] = useState<ProductSize | null>(null);
  const [sizeError, setSizeError] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [sizeGuideMounted, setSizeGuideMounted] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<number | null>(0);
  const [liveRatingSummary, setLiveRatingSummary] = useState<
    ProductRatingSummary | undefined
  >(product.ratingSummary);
  const sizePickerRef = useRef<HTMLDivElement>(null);

  const selectMediaIndex = (idx: number) => {
    setActiveMediaIndex(idx);
    setVisitedSlides((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
  };

  useEffect(() => {
    trackEvent({
      eventType: "product_view",
      productSlug: product.slug,
    });
  }, [product.slug, trackEvent]);

  const selectedVariant = selectedSize
    ? product.variants?.find((v) => v.size === selectedSize)
    : undefined;
  const activePriceInr =
    selectedVariant?.priceOverrideInr ?? product.priceInr;
  const activeStockQty = selectedVariant ? selectedVariant.stockQty : null;
  const isOutOfStock = Boolean(
    selectedVariant && (!selectedVariant.isActive || selectedVariant.stockQty <= 0)
  );
  const wishlisted = isWishlisted(product.slug);

  const requireSizeSelected = (): ProductSize | null => {
    if (!selectedSize) {
      setSizeError(true);
      sizePickerRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return null;
    }
    return selectedSize;
  };

  const handleAddToBag = () => {
    const size = requireSizeSelected();
    if (!size || isOutOfStock) return;
    addItem({
      slug: product.slug,
      name: product.name,
      size,
      image: product.primaryImage,
      priceInr: activePriceInr,
      priceLabel: formatInr(activePriceInr),
    });
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
  };

  const handleBuyNow = () => {
    const size = requireSizeSelected();
    if (!size || isOutOfStock) return;
    trackEvent({
      eventType: "checkout_started",
      productSlug: product.slug,
      metadata: { size, mode: "buy_now" },
    });
    router.push(
      `/checkout?buy_now=${encodeURIComponent(product.slug)}&size=${encodeURIComponent(size)}`
    );
  };

  const accordions = [
    {
      title: "Fit and construction",
      icon: <Ruler size={15} weight="regular" className="text-[#42050A]" aria-hidden="true" />,
      body: (
        <p className="body-6 text-[#5C554F]">{product.fitGuidance}</p>
      ),
    },
    {
      title: "Fabric and wash care",
      icon: <Sparkle size={15} weight="regular" className="text-[#42050A]" aria-hidden="true" />,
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
      icon: <Truck size={15} weight="regular" className="text-[#42050A]" aria-hidden="true" />,
      body: (
        <p className="body-6 text-[#5C554F]">
          Standard domestic delivery window: {settings.shippingTimeline}. Free shipping on orders above{" "}
          {formatInr(settings.freeShippingThresholdInr)}. Unworn garments with intact tags qualify for size exchange within{" "}
          {settings.returnWindow}.
        </p>
      ),
    },
  ];

  return (
    <div className="pt-3 pb-28 sm:pt-6 sm:pb-24 px-3.5 sm:px-8 max-w-[1380px] mx-auto">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 sm:gap-3 mb-3 sm:mb-5 caption-5 sm:caption-4 text-[#5C554F]"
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 xl:gap-12 items-start">
        <div className="lg:col-span-6 lg:sticky lg:top-24 flex flex-col-reverse sm:flex-row sm:items-start justify-center lg:justify-start gap-2.5 sm:gap-3.5">
          {product.gallery.length > 1 && (
            <div
              role="list"
              aria-label="Product angle thumbnails"
              className="flex flex-wrap sm:flex-nowrap sm:flex-col gap-1.5 sm:overflow-y-auto sm:max-h-[680px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden justify-center sm:justify-start w-full sm:w-[64px] xl:w-[70px] shrink-0"
            >
              {product.gallery.map((media, idx) => {
                const isSelected = idx === activeMediaIndex;
                return (
                  <button
                    key={`${media.src}-${idx}`}
                    type="button"
                    onClick={() => selectMediaIndex(idx)}
                    aria-label={`View ${media.label}`}
                    aria-current={isSelected ? "true" : undefined}
                    className={`w-[54px] sm:w-full shrink-0 group p-1 rounded-lg sm:rounded-xl border flex flex-col gap-0.5 text-left focus-ring cursor-pointer transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isSelected
                        ? "border-[#42050A] bg-[#42050A] text-[#FAF7F2]"
                        : "border-[#E6DDD1] bg-[#FFFFFF] text-[#5C554F] hover:border-[#42050A]/50"
                    }`}
                  >
                    <div className="relative aspect-[3/4] sm:aspect-[4/5] w-full rounded-lg overflow-hidden bg-[#F3ECE1]">
                      <Image
                        src={
                          media.type === "video"
                            ? media.poster || product.primaryImage
                            : media.src
                        }
                        alt={media.label}
                        fill
                        sizes="72px"
                        className="object-cover"
                      />
                      {media.type === "video" && (
                        <span className="absolute inset-0 flex items-center justify-center bg-[#141211]/35 text-[#FFFFFF]">
                          <Play size={16} weight="fill" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <span className="px-0.5 text-[10px] leading-tight truncate">
                      {media.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="w-full max-w-[400px] sm:max-w-[440px] lg:max-w-[min(520px,54svh)] mx-auto sm:mx-0 p-1.5 sm:p-2 rounded-xl sm:rounded-2xl bg-[#FAF7F2] border border-[#E6DDD1] shadow-soft">
            <div className="relative aspect-[4/5] sm:aspect-[3/4] w-full rounded-lg overflow-hidden bg-[#FAF7F2]">
              <button
                type="button"
                onClick={() => toggleWishlist(product.slug)}
                aria-label={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
                aria-pressed={wishlisted}
                className={`absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-20 w-9 h-9 rounded-full border backdrop-blur-md shadow-sm inline-flex items-center justify-center transition-all duration-200 active:scale-95 focus-ring cursor-pointer ${
                  wishlisted
                    ? "bg-[#FAF7F2]/95 border-[#42050A] text-[#42050A]"
                    : "bg-[#FFFFFF]/88 border-[#E6DDD1] text-[#141211] hover:border-[#42050A] hover:text-[#42050A]"
                }`}
              >
                <Heart
                  size={18}
                  weight={wishlisted ? "fill" : "regular"}
                  aria-hidden="true"
                />
              </button>

              {product.gallery.map((media, idx) => {
                const isActive = idx === activeMediaIndex;
                const shouldMountSlide =
                  isActive ||
                  Math.abs(idx - activeMediaIndex) <= 1 ||
                  visitedSlides.includes(idx);
                if (!shouldMountSlide) return null;

                return (
                  <div
                    key={`${media.src}-${idx}`}
                    aria-hidden={!isActive}
                    className={`absolute inset-0 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive
                        ? "opacity-100 scale-100 z-10"
                        : `opacity-0 pointer-events-none z-0 ${
                            shouldReduceMotion ? "" : "scale-[1.01]"
                          }`
                    }`}
                  >
                    {media.type === "video" ? (
                      isActive ? (
                        <video
                          src={media.src}
                          poster={media.poster}
                          controls
                          autoPlay
                          muted
                          loop
                          playsInline
                          aria-label={media.alt}
                          className="w-full h-full object-contain"
                        />
                      ) : null
                    ) : (
                      <Image
                        src={media.src || product.primaryImage}
                        alt={media.alt || product.name}
                        fill
                        sizes="(max-width: 640px) 400px, (max-width: 1024px) 440px, 520px"
                        quality={85}
                        loading={idx === 0 || isActive ? "eager" : "lazy"}
                        fetchPriority={idx === 0 ? "high" : "low"}
                        className="object-contain"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 lg:sticky lg:top-24 flex flex-col gap-5 sm:gap-6">
          {/* 1. Title & Price */}
          <div className="order-1">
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

            <a
              href="#customer-reviews"
              className="mt-2 inline-flex items-center gap-2 text-xs text-[#5C554F] hover:text-[#42050A] transition-colors focus-ring rounded"
            >
              <StarRatingDisplay
                rating={liveRatingSummary?.averageRating ?? 0}
                size={14}
              />
              {liveRatingSummary && liveRatingSummary.reviewCount > 0 ? (
                <span className="font-numeric">
                  <strong className="text-[#141211]">
                    {liveRatingSummary.averageRating.toFixed(1)}
                  </strong>{" "}
                  / 5 ({liveRatingSummary.reviewCount}{" "}
                  {liveRatingSummary.reviewCount === 1 ? "review" : "reviews"})
                </span>
              ) : (
                <span>No reviews yet · Be the first to rate</span>
              )}
            </a>

            <div className="flex flex-wrap items-baseline gap-2.5 sm:gap-3 mt-2.5 sm:mt-3">
              <span className="title-1 font-numeric text-[#141211]">
                {formatInr(activePriceInr)}
              </span>
              {product.compareAtPriceInr &&
                product.compareAtPriceInr > activePriceInr && (
                  <span className="body-4 font-numeric text-[#827A73] line-through">
                    {formatInr(product.compareAtPriceInr)}
                  </span>
                )}
              <span className="caption-5 text-[#827A73]">
                Inclusive of all taxes · Free shipping above{" "}
                <span className="font-numeric">
                  {formatInr(settings.freeShippingThresholdInr)}
                </span>
              </span>
            </div>
          </div>

          {/* 2. Size Selection & Actions (Right below price on mobile!) */}
          <div
            ref={sizePickerRef}
            className="order-2 lg:order-4 flex flex-col gap-3.5 sm:gap-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="caption-4 uppercase tracking-[0.1em] text-[#141211]">
                Select size{selectedSize ? ` · ${selectedSize}` : ""}{" "}
                <span className="normal-case font-normal text-[#5C554F] ml-1">
                  {!selectedSize
                    ? "(Choose XS–XXL)"
                    : isOutOfStock
                      ? "(Out of stock)"
                      : activeStockQty !== null && activeStockQty <= 5
                        ? `(Only ${activeStockQty} left)`
                        : "(In stock)"}
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setSizeGuideMounted(true);
                  setSizeGuideOpen(true);
                }}
                onPointerEnter={() => {
                  void import("./SizeGuideModal");
                }}
                className="inline-flex items-center gap-1 caption-4 text-[#42050A] underline underline-offset-4 focus-ring cursor-pointer"
              >
                <Ruler size={14} weight="regular" aria-hidden="true" />
                <span>Size guide</span>
              </button>
            </div>

            <div
              className={`grid grid-cols-6 gap-2 rounded-lg transition-all ${
                sizeError ? "p-1.5 -m-1.5 ring-1 ring-[#8B1A22] bg-[#FBECEC]/40" : ""
              }`}
              role="radiogroup"
              aria-label="Select garment size"
            >
              {product.sizes.map((size) => {
                const active = selectedSize === size;
                const variant = product.variants?.find((v) => v.size === size);
                const soldOut = Boolean(
                  variant && (!variant.isActive || variant.stockQty <= 0)
                );
                return (
                  <button
                    key={size}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setSelectedSize(size);
                      setSizeError(false);
                    }}
                    className={`py-2 px-2 rounded-sm border button-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] focus-ring cursor-pointer ${
                      active
                        ? "bg-[#42050A] border-[#42050A] text-[#FAF8F5]"
                        : soldOut
                          ? "bg-[#FAF8F5] border-[#E8E2D9] text-[#A2988E] line-through"
                          : "bg-[#FFFFFF] border-[#E8E2D9] text-[#141211] hover:border-[#141211]"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            {sizeError && (
              <p role="alert" className="text-xs font-medium text-[#8B1A22]">
                Please select a size to add to bag or buy now.
              </p>
            )}

            {/* Desktop inline Add to bag & Buy now buttons */}
            <div className="hidden lg:grid lg:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleAddToBag}
                disabled={isOutOfStock}
                className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-lg bg-[#FFFFFF] border border-[#42050A]/40 text-[#42050A] button-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#42050A] hover:bg-[#FAF7F2] active:scale-[0.98] focus-ring cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {isOutOfStock ? (
                  <span>Sold out in {selectedSize}</span>
                ) : justAdded ? (
                  <>
                    <Check size={16} weight="bold" aria-hidden="true" />
                    <span>Saved to bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag size={16} weight="regular" aria-hidden="true" />
                    <span>
                      {selectedSize ? `Add to bag · ${selectedSize}` : "Add to bag"}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleBuyNow}
                disabled={isOutOfStock}
                className="btn-main button-md w-full justify-center py-3 px-4 disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:translate-y-0"
              >
                <span className="font-numeric">
                  {isOutOfStock
                    ? `Unavailable in ${selectedSize}`
                    : `Buy now · ${formatInr(activePriceInr)}`}
                </span>
                {!isOutOfStock && (
                  <ArrowRight size={16} weight="regular" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 caption-5 text-[#5C554F]">
              <span className="inline-flex items-center gap-1.5">
                <Truck size={14} weight="regular" className="text-[#42050A]" aria-hidden="true" />
                <span>Ships in {settings.shippingTimeline}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ArrowsClockwise size={14} weight="regular" className="text-[#42050A]" aria-hidden="true" />
                <span>Easy {settings.returnWindow} size exchanges</span>
              </span>
            </div>
          </div>

          {/* 3. Editorial Description */}
          <div className="order-3 lg:order-2 flex flex-col gap-2">
            <p className="body-6 sm:body-3 text-[#5C554F]">
              {product.shortDescription}
            </p>
            <p className="caption-2 sm:body-6 text-[#5C554F]">
              {product.editorialNote}
            </p>
          </div>

          {/* 4. Product Details Grid with small icons */}
          <div className="order-4 lg:order-3 pt-4 pb-4 border-y border-[#E8E2D9]">
            <dl className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 p-1.5 rounded-md bg-[#FAF7F2] border border-[#E6DDD1] text-[#42050A] shrink-0">
                  <Dress size={14} weight="regular" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="caption-5 text-[#827A73]">Neckline</dt>
                  <dd className="title-4 text-[#141211] mt-0.5">{product.neckline}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 p-1.5 rounded-md bg-[#FAF7F2] border border-[#E6DDD1] text-[#42050A] shrink-0">
                  <Scissors size={14} weight="regular" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="caption-5 text-[#827A73]">Sleeves</dt>
                  <dd className="title-4 text-[#141211] mt-0.5">{product.sleeveStyle}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 p-1.5 rounded-md bg-[#FAF7F2] border border-[#E6DDD1] text-[#42050A] shrink-0">
                  <SlidersHorizontal size={14} weight="regular" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="caption-5 text-[#827A73]">Back design</dt>
                  <dd className="title-4 text-[#141211] mt-0.5">{product.backDetail}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 p-1.5 rounded-md bg-[#FAF7F2] border border-[#E6DDD1] text-[#42050A] shrink-0">
                  <Palette size={14} weight="regular" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="caption-5 text-[#827A73]">Print palette</dt>
                  <dd className="title-4 text-[#141211] mt-0.5">{product.printPalette}</dd>
                </div>
              </div>
            </dl>
          </div>

          {/* 5. Accordions */}
          <div className="order-5">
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
                    <span className="inline-flex items-center gap-2 title-4 text-[#141211]">
                      {item.icon}
                      <span>{item.title}</span>
                    </span>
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

      <ProductReviewsSection
        productSlug={product.slug}
        productName={product.name}
        initialRatingSummary={product.ratingSummary}
        onSummaryChange={setLiveRatingSummary}
      />

      <section aria-labelledby="related-heading" className="mt-14 sm:mt-24">
        <div className="h-px w-full bg-[#E8E2D9] mb-8 sm:mb-12" aria-hidden="true" />
        <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <span className="caption-5 sm:caption-4 tracking-[0.2em] uppercase text-[#42050A]">
              BROWSE MORE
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

      {sizeGuideMounted && (
        <LazySizeGuideModal
          open={sizeGuideOpen}
          onClose={() => setSizeGuideOpen(false)}
        />
      )}

      {/* Mobile fixed bottom action bar for Add to bag & Buy now */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 px-3.5 py-2.5 bg-[#FAF7F2]/95 backdrop-blur-md border-t border-[#E6DDD1] shadow-[0_-8px_24px_-12px_rgba(20,18,17,0.18)]">
        <div className="grid grid-cols-2 gap-2.5 max-w-lg mx-auto">
          <button
            type="button"
            onClick={handleAddToBag}
            disabled={isOutOfStock}
            className="inline-flex items-center justify-center gap-1.5 w-full py-3 px-3 rounded-lg bg-[#FFFFFF] border border-[#42050A]/40 text-[#42050A] button-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#42050A] hover:bg-[#FAF7F2] active:scale-[0.98] focus-ring cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {isOutOfStock ? (
              <span>Sold out</span>
            ) : justAdded ? (
              <>
                <Check size={15} weight="bold" aria-hidden="true" />
                <span>Saved to bag</span>
              </>
            ) : (
              <>
                <ShoppingBag size={15} weight="regular" aria-hidden="true" />
                <span>{selectedSize ? `Add (${selectedSize})` : "Add to bag"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleBuyNow}
            disabled={isOutOfStock}
            className="btn-main button-sm w-full justify-center py-3 px-3 disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <span className="font-numeric">
              {isOutOfStock ? "Unavailable" : `Buy now · ${formatInr(activePriceInr)}`}
            </span>
            {!isOutOfStock && (
              <ArrowRight size={14} weight="regular" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
