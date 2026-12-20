export type TryOnCategory = "upper_body" | "lower_body" | "full_body" | "accessory";

export type TryOnMode = "none" | "image_2d" | "model_3d";

export type TryOnAssetStatus = "ACTIVE" | "EXPERIMENTAL" | "UNAVAILABLE";

export type TryOnStatus =
  | "READY"
  | "INITIALIZING"
  | "TRACKING"
  | "TRACKING_LOST"
  | "CAMERA_ERROR";

export type CameraErrorKind =
  | "PERMISSION_DENIED"
  | "NO_CAMERA"
  | "IN_USE"
  | "UNSUPPORTED"
  | "UNKNOWN";

export interface GarmentAnchorConfig {
  /** Multiplier relative to shoulder width (upper/full) or hip width (lower). */
  widthFactor: number;
  /** Vertical offset ratio relative to garment height. */
  offsetYRatio: number;
  /** Default aspect ratio fallback if sprite dimensions are unavailable. */
  aspectRatio: number;
}

export interface ProductTryOnMetadata {
  tryOnEnabled: boolean;
  tryOnCategory: TryOnCategory;
  tryOnMode: TryOnMode;
  tryOnImageUrl: string;
  tryOnModelUrl?: string;
  tryOnAnchorConfig: GarmentAnchorConfig;
  tryOnSupportedColours: string[];
  tryOnAssetStatus: TryOnAssetStatus;
}
