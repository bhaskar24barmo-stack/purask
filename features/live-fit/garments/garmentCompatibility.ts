import type { PuraskProduct } from "@/lib/catalog";
import type { TryOnCategory } from "@/types/live-fit";
import { getProductTryOnMetadata } from "./garmentRegistry";

export interface CompatibilityResult {
  compatible: boolean;
  category: TryOnCategory;
  supports2D: boolean;
  supports3D: boolean;
  reason: string;
}

export function checkGarmentCompatibility(
  product: PuraskProduct
): CompatibilityResult {
  const meta = getProductTryOnMetadata(product);
  const supports2D = meta.tryOnEnabled && Boolean(meta.tryOnImageUrl);
  const supports3D =
    meta.tryOnEnabled &&
    (meta.tryOnCategory === "upper_body" ||
      meta.tryOnCategory === "full_body" ||
      Boolean(meta.tryOnModelUrl));

  return {
    compatible: meta.tryOnEnabled && (supports2D || supports3D),
    category: meta.tryOnCategory,
    supports2D,
    supports3D,
    reason: meta.tryOnEnabled
      ? `Compatible with ${meta.tryOnCategory.replace("_", " ")} renderer.`
      : "Try-on disabled for this product.",
  };
}

export function isProductTryOnCompatible(product: PuraskProduct): boolean {
  return checkGarmentCompatibility(product).compatible;
}
