import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DEFAULT_PRODUCTS } from "@/lib/catalog-defaults";
import {
  getRelatedStoreProducts,
  getStoreProductBySlug,
  toShowcaseCardProducts,
} from "@/lib/store-data";
import { ProductDetailClient } from "@/components/ProductDetailClient";

export const revalidate = 60;

export function generateStaticParams() {
  return DEFAULT_PRODUCTS.map((product) => ({
    slug: product.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getStoreProductBySlug(slug);
  if (!product) {
    return {
      title: "Piece not found | Nohara by Kezeiah",
    };
  }
  return {
    title: `${product.name} | Nohara by Kezeiah`,
    description: product.shortDescription,
    openGraph: {
      title: `${product.name} | Nohara by Kezeiah`,
      description: product.shortDescription,
      images: [product.primaryImage],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getStoreProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const relatedProducts = toShowcaseCardProducts(
    await getRelatedStoreProducts(product.slug, 4),
    false
  );

  const productSchema =
    product.ratingSummary && product.ratingSummary.reviewCount > 0
      ? {
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          description: product.shortDescription,
          image: [product.primaryImage],
          offers: {
            "@type": "Offer",
            priceCurrency: "INR",
            price: product.priceInr,
            availability: "https://schema.org/InStock",
          },
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.ratingSummary.averageRating,
            reviewCount: product.ratingSummary.reviewCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : null;

  return (
    <>
      {productSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
        />
      )}
      <ProductDetailClient product={product} relatedProducts={relatedProducts} />
    </>
  );
}
