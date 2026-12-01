import seedData from "./catalog-seed.json";
import {
  ALL_SIZES,
  type CommunitySpotlightItem,
  type FaqItem,
  type NoharaProduct,
  type ReelShowcaseItem,
  type SizeGuideRow,
  type StoreSettings,
} from "./types";

export { ALL_SIZES };
export const DEFAULT_STORE_SETTINGS =
  seedData.DEFAULT_STORE_SETTINGS as StoreSettings;
export const DEFAULT_SIZE_GUIDE_ROWS =
  seedData.DEFAULT_SIZE_GUIDE_ROWS as SizeGuideRow[];
export const DEFAULT_PRODUCTS = seedData.DEFAULT_PRODUCTS as NoharaProduct[];
export const DEFAULT_REELS = seedData.DEFAULT_REELS as ReelShowcaseItem[];
export const DEFAULT_SPOTLIGHTS =
  seedData.DEFAULT_SPOTLIGHTS as CommunitySpotlightItem[];
export const DEFAULT_FAQS = seedData.DEFAULT_FAQS as FaqItem[];

export function getDefaultProductBySlug(
  slug: string
): NoharaProduct | undefined {
  const normalized = slug === "crimson-diamond-corset" ? "chandhini" : slug;
  return DEFAULT_PRODUCTS.find((p) => p.slug === normalized);
}
