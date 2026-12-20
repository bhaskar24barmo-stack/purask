import type { CameraErrorKind } from "@/types/live-fit";

export interface CameraCapabilityReport {
  supported: boolean;
  isSecureContext: boolean;
  reason: string | null;
}

export function checkCameraCapabilities(): CameraCapabilityReport {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return { supported: false, isSecureContext: false, reason: "Browser environment required." };
  }

  const secure = window.isSecureContext || window.location.hostname === "localhost";
  if (!secure) {
    return {
      supported: false,
      isSecureContext: false,
      reason: "Camera access requires an HTTPS connection.",
    };
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return {
      supported: false,
      isSecureContext: true,
      reason: "This browser does not support WebRTC getUserMedia camera access.",
    };
  }

  return { supported: true, isSecureContext: true, reason: null };
}

export function classifyCameraError(err: unknown): {
  kind: CameraErrorKind;
  message: string;
} {
  const name = err instanceof DOMException ? err.name : "";
  const msg = err instanceof Error ? err.message : String(err ?? "");
  const lower = `${name} ${msg}`.toLowerCase();

  if (lower.includes("notallowed") || lower.includes("permission") || lower.includes("denied")) {
    return {
      kind: "PERMISSION_DENIED",
      message: "Camera permission was denied. Allow camera access in browser settings or continue with the 3D/2D fallback.",
    };
  }
  if (lower.includes("notfound") || lower.includes("devicesnotfound") || lower.includes("requested device not found")) {
    return {
      kind: "NO_CAMERA",
      message: "No camera hardware was detected on this device.",
    };
  }
  if (lower.includes("notreadable") || lower.includes("trackstart") || lower.includes("in use")) {
    return {
      kind: "IN_USE",
      message: "Your camera is currently in use by another app or browser tab. Close it and retry.",
    };
  }
  if (lower.includes("overconstrained") || lower.includes("notsupported") || lower.includes("security")) {
    return {
      kind: "UNSUPPORTED",
      message: "Camera constraints or HTTPS security requirements are not met on this browser.",
    };
  }
  return {
    kind: "UNKNOWN",
    message: msg || "Could not initialize camera stream.",
  };
}
