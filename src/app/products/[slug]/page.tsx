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

  return (
    <ProductDetailClient product={product} relatedProducts={relatedProducts} />
  );
}
