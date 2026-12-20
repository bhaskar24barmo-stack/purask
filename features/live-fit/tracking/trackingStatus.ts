import type { TryOnStatus } from "@/types/live-fit";

export interface TrackingStatusInfo {
  status: TryOnStatus;
  label: string;
  hint: string;
}

export function getTrackingStatusInfo(status: TryOnStatus): TrackingStatusInfo {
  switch (status) {
    case "READY":
      return {
        status,
        label: "READY",
        hint: "Grant camera access to begin real-time local body tracking.",
      };
    case "INITIALIZING":
      return {
        status,
        label: "INITIALIZING",
        hint: "Loading MediaPipe Pose Landmarker locally in your browser...",
      };
    case "TRACKING":
      return {
        status,
        label: "TRACKING",
        hint: "Body locked. Move naturally — garment follows your landmarks.",
      };
    case "TRACKING_LOST":
      return {
        status,
        label: "TRACKING LOST",
        hint: "Step back so your shoulders, torso, or full body are clearly visible.",
      };
    case "CAMERA_ERROR":
      return {
        status,
        label: "CAMERA ERROR",
        hint: "Camera unavailable. Use the fallback preview or check permissions.",
      };
  }
}
