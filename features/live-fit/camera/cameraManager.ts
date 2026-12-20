import type { CameraErrorKind } from "@/types/live-fit";
import { checkCameraCapabilities, classifyCameraError } from "./cameraPermissions";

export type CameraFacing = "user" | "environment";

export interface CameraStartResult {
  stream: MediaStream | null;
  error: string | null;
  errorKind?: CameraErrorKind;
}

/**
 * Starts a local WebRTC camera stream with mobile-friendly resolution.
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
    return {
      stream: null,
      error: classified.message,
      errorKind: classified.kind,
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
