import type { PuraskProduct } from "@/lib/catalog";

export type TryOnRegion =
  | "upper-body"
  | "lower-body"
  | "full-body"
  | "footwear"
  | "accessory";

export type CategorySupportStatus = "ACTIVE" | "EXPERIMENTAL" | "COMING_SOON";

export interface CategoryTryOnSpec {
  region: TryOnRegion;
  status: CategorySupportStatus;
  anchorNote: string;
}

/**
 * Category-specific rendering & support matrix.
 * Upper-body (T-shirts, Hoodies, Jackets, Sweatshirts) is the primary tested milestone.
 */
export function getCategoryTryOnSpec(category: PuraskProduct["category"]): CategoryTryOnSpec {
  switch (category) {
    case "Oversized T-shirts":
    case "Premium Hoodies":
    case "Streetwear Jackets":
    case "Sweatshirts":
    case "Limited Edition Drops":
      return {
        region: "upper-body",
        status: "ACTIVE",
        anchorNote: "Anchored to shoulders & torso landmarks (local MediaPipe Pose).",
      };
    case "Cargo Pants":
    case "Baggy Jeans":
      return {
        region: "lower-body",
        status: "EXPERIMENTAL",
        anchorNote: "Experimental hip-to-ankle overlay; requires full-body framing.",
      };
    case "Co-ord Sets & Tracksuits":
      return {
        region: "full-body",
        status: "EXPERIMENTAL",
        anchorNote: "Experimental shoulder-to-ankle full-body alignment; requires full-body framing.",
      };
    case "Accessories":
      return {
        region: "accessory",
        status: "EXPERIMENTAL",
        anchorNote: "Experimental head/torso overlay.",
      };
    default:
      return {
        region: "upper-body",
        status: "ACTIVE",
        anchorNote: "Anchored to upper-body landmarks.",
      };
  }
}

/**
 * Modular provider adapter interface so a future real-time AI video try-on
 * backend can replace the free local MediaPipe + Canvas engine without rebuilding UI.
 */
export interface TryOnEngineAdapter {
  id: string;
  name: string;
  isFreeLocal: boolean;
  requiresConsentForUpload: boolean;
}

export const LOCAL_MEDIAPIPE_ADAPTER: TryOnEngineAdapter = {
  id: "local-mediapipe-canvas",
  name: "PURASK Local MediaPipe Pose + Canvas Engine (Free)",
  isFreeLocal: true,
  requiresConsentForUpload: false,
};
