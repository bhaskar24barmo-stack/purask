export type CameraFacing = "user" | "environment";

export interface CameraResult {
  stream: MediaStream | null;
  error: string | null;
}

export async function startCameraStream(
  facingMode: CameraFacing = "user"
): Promise<CameraResult> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    return {
      stream: null,
      error: "Camera API is unavailable in this browser or requires HTTPS.",
    };
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });
    return { stream, error: null };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Camera access denied.";
    if (msg.toLowerCase().includes("permission") || msg.toLowerCase().includes("denied")) {
      return {
        stream: null,
        error: "Camera permission was denied. Enable camera access or use the 3D fallback preview below.",
      };
    }
    return {
      stream: null,
      error: `Could not start camera: ${msg}`,
    };
  }
}

export function stopCameraStream(stream: MediaStream | null) {
  if (!stream) return;
  stream.getTracks().forEach((track) => track.stop());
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
