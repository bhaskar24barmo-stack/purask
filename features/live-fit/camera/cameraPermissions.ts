import type { CameraErrorKind } from "@/types/live-fit";

export type CameraPermissionState =
  | "granted"
  | "denied"
  | "prompt"
  | "unsupported"
  | "unknown";

export interface CameraCapabilityReport {
  supported: boolean;
  isSecureContext: boolean;
  hasMediaDevices: boolean;
  hasGetUserMedia: boolean;
  reason: string | null;
}

export function checkCameraCapabilities(): CameraCapabilityReport {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return {
      supported: false,
      isSecureContext: false,
      hasMediaDevices: false,
      hasGetUserMedia: false,
      reason: "Browser environment required.",
    };
  }

  const secure =
    window.isSecureContext ||
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  const hasMediaDevices = Boolean(navigator.mediaDevices);
  const hasGetUserMedia = Boolean(navigator.mediaDevices?.getUserMedia);

  if (!secure) {
    return {
      supported: false,
      isSecureContext: false,
      hasMediaDevices,
      hasGetUserMedia,
      reason: "Camera access requires an HTTPS connection (or localhost).",
    };
  }

  if (!hasMediaDevices || !hasGetUserMedia) {
    return {
      supported: false,
      isSecureContext: true,
      hasMediaDevices,
      hasGetUserMedia,
      reason:
        "This browser does not expose navigator.mediaDevices.getUserMedia.",
    };
  }

  return {
    supported: true,
    isSecureContext: true,
    hasMediaDevices,
    hasGetUserMedia,
    reason: null,
  };
}

export async function queryCameraPermissionState(): Promise<CameraPermissionState> {
  if (typeof navigator === "undefined") return "unsupported";
  if (!navigator.mediaDevices?.getUserMedia) return "unsupported";
  if (!navigator.permissions?.query) return "unknown";

  try {
    const status = await navigator.permissions.query({
      name: "camera" as PermissionName,
    });
    if (
      status.state === "granted" ||
      status.state === "denied" ||
      status.state === "prompt"
    ) {
      return status.state;
    }
    return "unknown";
  } catch {
    // Safari / iOS Safari does not always support permissions.query({ name: 'camera' })
    return "unknown";
  }
}

export function classifyCameraError(err: unknown): {
  kind: CameraErrorKind;
  rawName: string;
  message: string;
} {
  const rawName =
    err instanceof DOMException
      ? err.name
      : err instanceof Error
      ? err.name
      : "UnknownError";
  const msg = err instanceof Error ? err.message : String(err ?? "");
  const lower = `${rawName} ${msg}`.toLowerCase();

  if (
    rawName === "NotAllowedError" ||
    rawName === "PermissionDeniedError" ||
    lower.includes("notallowed") ||
    lower.includes("permission") ||
    lower.includes("denied")
  ) {
    return {
      kind: "PERMISSION_DENIED",
      rawName,
      message:
        "NotAllowedError: Camera permission was denied. Enable camera access in browser site settings and retry.",
    };
  }

  if (
    rawName === "NotFoundError" ||
    rawName === "DevicesNotFoundError" ||
    lower.includes("notfound") ||
    lower.includes("requested device not found")
  ) {
    return {
      kind: "NO_CAMERA",
      rawName,
      message:
        "NotFoundError: No camera hardware was detected on this device.",
    };
  }

  if (
    rawName === "NotReadableError" ||
    rawName === "TrackStartError" ||
    lower.includes("notreadable") ||
    lower.includes("in use") ||
    lower.includes("could not start video source")
  ) {
    return {
      kind: "IN_USE",
      rawName,
      message:
        "NotReadableError: Camera is already in use by another app or tab, or failed to start.",
    };
  }

  if (
    rawName === "OverconstrainedError" ||
    rawName === "SecurityError" ||
    rawName === "NotSupportedError" ||
    lower.includes("overconstrained") ||
    lower.includes("security")
  ) {
    return {
      kind: "UNSUPPORTED",
      rawName,
      message: `${rawName}: Camera constraints or HTTPS security requirements are not supported by this device/browser.`,
    };
  }

  return {
    kind: "UNKNOWN",
    rawName,
    message: msg ? `${rawName}: ${msg}` : `${rawName}: Could not initialize camera stream.`,
  };
}
