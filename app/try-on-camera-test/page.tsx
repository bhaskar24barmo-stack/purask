"use client";

import Link from "next/link";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { useCamera } from "@/features/live-fit/hooks/useCamera";
import { checkCameraCapabilities } from "@/features/live-fit/camera/cameraPermissions";
import { cn } from "@/lib/utils";

export default function TryOnCameraTestPage() {
  const {
    videoRef,
    status,
    facing,
    permissionState,
    canSwitchCamera,
    resolution,
    error,
    rawErrorName,
    startCamera,
    stopCamera,
    switchCamera,
  } = useCamera({ initialFacing: "user" });

  const caps = checkCameraCapabilities();

  return (
    <section className="flex min-h-[100svh] flex-col bg-obsidian text-bone pt-16">
      {/* Diagnostic Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-industrial/25 bg-graphite/60 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Logo variant="wordmark" className="h-5 w-auto" />
          <span className="border border-industrial/40 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-chrome">
            CAMERA ENGINE DIAGNOSTIC
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.2em]",
              status === "ACTIVE"
                ? "bg-bone text-obsidian"
                : status === "ERROR"
                ? "bg-burgundy text-bone"
                : "border border-industrial/40 text-chrome"
            )}
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                status === "ACTIVE"
                  ? "bg-obsidian animate-pulse"
                  : status === "ERROR"
                  ? "bg-bone"
                  : "bg-chrome/60"
              )}
            />
            STATUS: {status}
          </span>
          <Link
            href="/live-fit"
            className="border border-industrial/40 px-2.5 py-1 text-[9px] uppercase tracking-[0.2em] text-chrome hover:border-bone hover:text-bone"
          >
            LIVE FIT →
          </Link>
        </div>
      </header>

      {/* Main Camera Viewport */}
      <div className="relative flex-1 overflow-hidden bg-[#050505]">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={cn(
            "h-full w-full object-cover",
            facing === "user" && "-scale-x-100",
            status !== "ACTIVE" && "opacity-0"
          )}
        />

        {status !== "ACTIVE" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
            {status === "ERROR" ? (
              <div className="max-w-md space-y-3 border border-burgundy/60 bg-obsidian/95 p-5">
                <div className="flex items-center justify-center gap-2 text-burgundy-hover">
                  <AlertTriangle className="h-5 w-5" />
                  <span className="text-xs font-bold uppercase tracking-[0.22em]">
                    {rawErrorName ?? "CAMERA ERROR"}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-chrome">{error}</p>
                <button
                  type="button"
                  onClick={() => void startCamera(facing)}
                  className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 bg-bone text-[10px] font-bold uppercase tracking-[0.24em] text-obsidian hover:bg-chrome"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> RETRY CAMERA
                </button>
              </div>
            ) : (
              <div className="max-w-sm space-y-3 border border-industrial/35 bg-graphite/60 p-6">
                <Camera className="mx-auto h-7 w-7 text-chrome" />
                <p className="text-xs uppercase tracking-[0.2em] text-bone">
                  {status === "REQUESTING"
                    ? "REQUESTING CAMERA PERMISSION..."
                    : "TAP START CAMERA TO VERIFY LIVE FEED"}
                </p>
                <button
                  type="button"
                  disabled={status === "REQUESTING"}
                  onClick={() => void startCamera(facing)}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 bg-bone text-[10px] font-bold uppercase tracking-[0.24em] text-obsidian hover:bg-chrome disabled:opacity-50"
                >
                  <Camera className="h-4 w-4" /> START CAMERA
                </button>
              </div>
            )}
          </div>
        )}

        {/* Live Telemetry Overlay */}
        <div className="pointer-events-none absolute left-3 top-3 space-y-1 border border-industrial/35 bg-obsidian/85 p-3 text-[10px] uppercase tracking-[0.16em] text-chrome backdrop-blur-sm">
          <p>
            PERMISSION: <span className="text-bone">{permissionState}</span>
          </p>
          <p>
            LENS: <span className="text-bone">{facing === "user" ? "FRONT (USER)" : "REAR (ENV)"}</span>
          </p>
          <p>
            RESOLUTION:{" "}
            <span className="text-bone">
              {resolution ? `${resolution.width} × ${resolution.height}` : "—"}
            </span>
          </p>
          <p>
            HTTPS / API:{" "}
            <span className="text-bone">
              {caps.isSecureContext ? "HTTPS OK" : "NO HTTPS"} ·{" "}
              {caps.hasGetUserMedia ? "getUserMedia OK" : "UNSUPPORTED"}
            </span>
          </p>
        </div>
      </div>

      {/* Bottom Controls */}
      <footer className="flex flex-wrap items-center justify-center gap-2.5 border-t border-industrial/25 bg-obsidian px-4 py-3">
        <button
          type="button"
          disabled={status === "REQUESTING"}
          onClick={() => void startCamera(facing)}
          className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 bg-bone px-5 text-[10px] font-bold uppercase tracking-[0.22em] text-obsidian hover:bg-chrome disabled:opacity-50"
        >
          <Camera className="h-3.5 w-3.5" /> START
        </button>

        <button
          type="button"
          disabled={status !== "ACTIVE" && status !== "REQUESTING"}
          onClick={stopCamera}
          className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 border border-burgundy px-5 text-[10px] font-bold uppercase tracking-[0.22em] text-bone hover:bg-burgundy disabled:opacity-40"
        >
          <CameraOff className="h-3.5 w-3.5" /> STOP
        </button>

        <button
          type="button"
          disabled={!canSwitchCamera && status !== "ACTIVE"}
          onClick={() => void switchCamera()}
          className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 border border-chrome/50 px-5 text-[10px] font-semibold uppercase tracking-[0.22em] text-bone hover:border-bone disabled:opacity-40"
        >
          <RefreshCw className="h-3.5 w-3.5" /> SWITCH LENS
        </button>
      </footer>
    </section>
  );
}
