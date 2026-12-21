"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CameraErrorKind } from "@/types/live-fit";
import {
  hasMultipleVideoInputs,
  startCameraStream,
  stopCameraStream,
  type CameraFacing,
} from "../camera/cameraManager";
import {
  checkCameraCapabilities,
  queryCameraPermissionState,
  type CameraPermissionState,
} from "../camera/cameraPermissions";

export type CameraLifecycleStatus =
  | "IDLE"
  | "REQUESTING"
  | "ACTIVE"
  | "STOPPED"
  | "ERROR";

export interface UseCameraOptions {
  initialFacing?: CameraFacing;
  lowPower?: boolean;
}

export function useCamera(options: UseCameraOptions = {}) {
  const { initialFacing = "user", lowPower = false } = options;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sessionIdRef = useRef(0);

  const [status, setStatus] = useState<CameraLifecycleStatus>("IDLE");
  const [facing, setFacing] = useState<CameraFacing>(initialFacing);
  const [permissionState, setPermissionState] =
    useState<CameraPermissionState>("unknown");
  const [canSwitchCamera, setCanSwitchCamera] = useState(false);
  const [resolution, setResolution] = useState<{ width: number; height: number } | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<CameraErrorKind | null>(null);
  const [rawErrorName, setRawErrorName] = useState<string | null>(null);

  const refreshPermission = useCallback(async () => {
    const state = await queryCameraPermissionState();
    setPermissionState(state);
    return state;
  }, []);

  useEffect(() => {
    let cancelled = false;
    void queryCameraPermissionState().then((state) => {
      if (!cancelled) setPermissionState(state);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const stopCamera = useCallback(() => {
    sessionIdRef.current += 1;
    stopCameraStream(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
    setResolution(null);
    setStatus((prev) => (prev === "IDLE" ? "IDLE" : "STOPPED"));
  }, []);

  const startCamera = useCallback(
    async (targetFacing: CameraFacing = facing) => {
      // Stop any existing stream first so only one stream runs at a time
      stopCameraStream(streamRef.current);
      streamRef.current = null;
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }

      const mySession = ++sessionIdRef.current;
      setStatus("REQUESTING");
      setError(null);
      setErrorKind(null);
      setRawErrorName(null);
      setResolution(null);
      setFacing(targetFacing);

      const cap = checkCameraCapabilities();
      if (!cap.supported) {
        setStatus("ERROR");
        setErrorKind("UNSUPPORTED");
        setRawErrorName(cap.isSecureContext ? "NotSupportedError" : "SecurityError");
        setError(cap.reason ?? "Camera unavailable.");
        return false;
      }

      const result = await startCameraStream(targetFacing, lowPower);

      // Guard against StrictMode / rapid clicks / unmount while awaiting getUserMedia
      if (mySession !== sessionIdRef.current) {
        stopCameraStream(result.stream);
        return false;
      }

      await refreshPermission();

      if (!result.stream || result.error) {
        setStatus("ERROR");
        setErrorKind(result.errorKind ?? "UNKNOWN");
        setRawErrorName(result.rawErrorName ?? "UnknownError");
        setError(result.error ?? "Camera initialization failed.");
        return false;
      }

      streamRef.current = result.stream;

      // Enumerate cameras AFTER permission is granted so mobile browsers reveal all lenses
      const multi = await hasMultipleVideoInputs();
      if (mySession !== sessionIdRef.current) {
        stopCameraStream(result.stream);
        streamRef.current = null;
        return false;
      }
      setCanSwitchCamera(multi);

      const videoEl = videoRef.current;
      if (!videoEl) {
        stopCameraStream(result.stream);
        streamRef.current = null;
        setStatus("ERROR");
        setErrorKind("UNKNOWN");
        setRawErrorName("VideoElementMissing");
        setError("Video preview element is not mounted.");
        return false;
      }

      videoEl.srcObject = result.stream;

      try {
        await new Promise<void>((resolve, reject) => {
          let settled = false;
          const finish = (ok: boolean, reason?: string) => {
            if (settled) return;
            settled = true;
            videoEl.removeEventListener("loadedmetadata", onMeta);
            videoEl.removeEventListener("error", onErr);
            window.clearTimeout(timer);
            if (ok) resolve();
            else reject(new Error(reason ?? "Video metadata timeout"));
          };

          const onMeta = () => {
            if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
              finish(true);
            }
          };

          const onErr = () => {
            finish(false, "HTMLVideoElement failed to decode camera stream.");
          };

          const timer = window.setTimeout(() => {
            if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
              finish(true);
            } else {
              finish(false, "Timed out waiting for camera video dimensions.");
            }
          }, 4000);

          if (videoEl.readyState >= 1 && videoEl.videoWidth > 0) {
            finish(true);
          } else {
            videoEl.addEventListener("loadedmetadata", onMeta);
            videoEl.addEventListener("error", onErr);
          }
        });

        await videoEl.play();
      } catch (playErr) {
        if (mySession !== sessionIdRef.current) return false;
        stopCameraStream(result.stream);
        streamRef.current = null;
        videoEl.srcObject = null;
        const msg =
          playErr instanceof Error ? playErr.message : "Video playback failed.";
        setStatus("ERROR");
        setErrorKind("UNKNOWN");
        setRawErrorName("VideoInitError");
        setError(msg);
        return false;
      }

      if (mySession !== sessionIdRef.current) {
        stopCameraStream(result.stream);
        return false;
      }

      setResolution({
        width: videoEl.videoWidth,
        height: videoEl.videoHeight,
      });
      setStatus("ACTIVE");
      return true;
    },
    [facing, lowPower, refreshPermission]
  );

  const switchCamera = useCallback(async () => {
    const nextFacing: CameraFacing = facing === "user" ? "environment" : "user";
    stopCamera();
    await new Promise((r) => window.setTimeout(r, 80));
    return startCamera(nextFacing);
  }, [facing, startCamera, stopCamera]);

  // Guaranteed cleanup on unmount
  useEffect(() => {
    return () => {
      sessionIdRef.current += 1;
      stopCameraStream(streamRef.current);
      streamRef.current = null;
    };
  }, []);

  return {
    videoRef,
    status,
    facing,
    permissionState,
    canSwitchCamera,
    resolution,
    error,
    errorKind,
    rawErrorName,
    startCamera,
    stopCamera,
    switchCamera,
  };
}
