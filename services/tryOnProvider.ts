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

export const FASHN_AI_ADAPTER: TryOnEngineAdapter = {
  id: "fashn-tryon-v1.6",
  name: "FASHN AI Virtual Try-On (tryon-v1.6)",
  isFreeLocal: false,
  requiresConsentForUpload: true,
};

export type FashnCategory = "tops" | "bottoms" | "one-pieces" | "auto";

export function mapRegionToFashnCategory(region: TryOnRegion): FashnCategory {
  switch (region) {
    case "upper-body":
      return "tops";
    case "lower-body":
      return "bottoms";
    case "full-body":
      return "one-pieces";
    default:
      return "auto";
  }
}

export interface AiTryOnStatusResponse {
  id?: string;
  provider?: "fashn" | "hf-idm-vton";
  status?: "starting" | "in_queue" | "processing" | "completed" | "failed";
  output?: string[];
  error?: string | { name?: string; message?: string };
  configured?: boolean;
}

export async function runAiVirtualTryOn(params: {
  modelImage: string;
  garmentImage: string;
  garmentDescription?: string;
  category: FashnCategory;
}): Promise<AiTryOnStatusResponse> {
  const res = await fetch("/api/tryon", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return (await res.json()) as AiTryOnStatusResponse;
}

export async function pollAiVirtualTryOn(
  id: string,
  provider?: "fashn" | "hf-idm-vton"
): Promise<AiTryOnStatusResponse> {
  const qs = new URLSearchParams({ id });
  if (provider) qs.set("provider", provider);
  const res = await fetch(`/api/tryon/status?${qs.toString()}`);
  return (await res.json()) as AiTryOnStatusResponse;
}
