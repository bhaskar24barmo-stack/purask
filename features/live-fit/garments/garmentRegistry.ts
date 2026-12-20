import type { PuraskProduct } from "@/lib/catalog";
import type {
  GarmentAnchorConfig,
  ProductTryOnMetadata,
  TryOnCategory,
} from "@/types/live-fit";

const DEFAULT_ANCHORS: Record<TryOnCategory, GarmentAnchorConfig> = {
  upper_body: {
    widthFactor: 1.92,
    offsetYRatio: -0.11,
    aspectRatio: 0.85,
  },
  lower_body: {
    widthFactor: 2.05,
    offsetYRatio: -0.05,
    aspectRatio: 0.65,
  },
  full_body: {
    widthFactor: 2.0,
    offsetYRatio: -0.08,
    aspectRatio: 0.56,
  },
  accessory: {
    widthFactor: 1.2,
    offsetYRatio: 0,
    aspectRatio: 1.0,
  },
};

export function inferTryOnCategory(product: PuraskProduct): TryOnCategory {
  if (product.tryOn?.tryOnCategory) {
    return product.tryOn.tryOnCategory;
  }
  switch (product.category) {
    case "Cargo Pants":
    case "Baggy Jeans":
      return "lower_body";
    case "Co-ord Sets & Tracksuits":
      return "full_body";
    case "Accessories":
      return "accessory";
    case "Oversized T-shirts":
    case "Premium Hoodies":
    case "Streetwear Jackets":
    case "Sweatshirts":
    case "Limited Edition Drops":
    default:
      return "upper_body";
  }
}

export function getProductTryOnMetadata(
  product: PuraskProduct
): ProductTryOnMetadata {
  const category = inferTryOnCategory(product);
  const defaults = DEFAULT_ANCHORS[category];
  const custom = product.tryOn;

  const isAccessory = category === "accessory";
  const enabled = custom?.tryOnEnabled ?? !isAccessory;

  return {
    tryOnEnabled: enabled,
    tryOnCategory: category,
    tryOnMode: custom?.tryOnMode ?? (enabled ? "image_2d" : "none"),
    tryOnImageUrl: custom?.tryOnImageUrl ?? product.images.front ?? product.images.main,
    tryOnModelUrl: custom?.tryOnModelUrl,
    tryOnAnchorConfig: custom?.tryOnAnchorConfig ?? defaults,
    tryOnSupportedColours:
      custom?.tryOnSupportedColours ?? product.colors.map((c) => c.name),
    tryOnAssetStatus:
      custom?.tryOnAssetStatus ??
      (category === "upper_body"
        ? "ACTIVE"
        : isAccessory
        ? "UNAVAILABLE"
        : "EXPERIMENTAL"),
  };
}
