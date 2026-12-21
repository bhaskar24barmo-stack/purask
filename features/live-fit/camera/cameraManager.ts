import type { CameraErrorKind } from "@/types/live-fit";
import { checkCameraCapabilities, classifyCameraError } from "./cameraPermissions";

export type CameraFacing = "user" | "environment";

export interface CameraStartResult {
  stream: MediaStream | null;
  error: string | null;
  errorKind?: CameraErrorKind;
  rawErrorName?: string;
}

/**
 * Starts a local WebRTC camera stream with automatic constraint fallback.
 * Never uploads frames; caller must call stopCameraStream on exit/unmount.
 */
export async function startCameraStream(
  facingMode: CameraFacing = "user",
  lowPower = false
): Promise<CameraStartResult> {
  const cap = checkCameraCapabilities();
  if (!cap.supported) {
    return {
      stream: null,
      error: cap.reason ?? "Camera unavailable.",
      errorKind: "UNSUPPORTED",
      rawErrorName: cap.isSecureContext ? "NotSupportedError" : "SecurityError",
    };
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: lowPower ? 640 : 1280 },
        height: { ideal: lowPower ? 480 : 720 },
      },
      audio: false,
    });
    return { stream, error: null };
  } catch (err) {
    const classified = classifyCameraError(err);

    // Retry with minimal constraints if OverconstrainedError occurs on mobile/legacy cams
    if (classified.rawName === "OverconstrainedError") {
      try {
        const fallbackStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
        return { stream: fallbackStream, error: null };
      } catch (fallbackErr) {
        const fbClassified = classifyCameraError(fallbackErr);
        return {
          stream: null,
          error: fbClassified.message,
          errorKind: fbClassified.kind,
          rawErrorName: fbClassified.rawName,
        };
      }
    }

    return {
      stream: null,
      error: classified.message,
      errorKind: classified.kind,
      rawErrorName: classified.rawName,
    };
  }
}

export function stopCameraStream(stream: MediaStream | null): void {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch {
      // Ignore already-stopped tracks
    }
  });
}

export async function hasMultipleVideoInputs(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) {
    return false;
  }
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((d) => d.kind === "videoinput").length > 1;
  } catch {
    return false;
  }
}
