"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import {
  Camera,
  CameraOff,
  RefreshCw,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Sparkles,
  X,
} from "lucide-react";
import { formatInr } from "@/lib/catalog";
import { useUniverse } from "@/lib/universe-store";
import {
  hasMultipleVideoInputs,
  startCameraStream,
  stopCameraStream,
  type CameraFacing,
} from "@/services/cameraService";
import {
  extractUpperBody,
  getPoseLandmarker,
} from "@/services/poseTrackingService";
import {
  computeSmoothedFit,
  createInitialFitState,
  type SmoothedFitTransform,
} from "@/services/garmentFittingService";
import { LiveFitGarment3D } from "./LiveFitGarment3D";
import { SizeAssistModal } from "./SizeAssistModal";
import type { SizeCode } from "@/data/sizeCharts";
import { cn } from "@/lib/utils";

const SIZE_SCALE_MAP: Record<string, number> = {
  XS: 0.9,
  S: 0.95,
  M: 1.0,
  L: 1.07,
  XL: 1.14,
};

export function LiveFitExperience() {
  const router = useRouter();
  const params = useSearchParams();
  const { products, addToCart } = useUniverse();

  const initialId = params.get("id");
  const [productIdx, setProductIdx] = useState(() => {
    const found = products.findIndex((p) => p.id === initialId);
    return found >= 0 ? found : 0;
  });
  const product = products[productIdx] ?? products[0];

  const [colorIdx, setColorIdx] = useState(0);
  const [size, setSize] = useState<SizeCode>("M");
  const [isJersey, setIsJersey] = useState(false);
  const [customText, setCustomText] = useState("PURASK");
  const [jerseyNumber, setJerseyNumber] = useState("07");
  const [customPanelOpen, setCustomPanelOpen] = useState(false);
  const [sizeAssistOpen, setSizeAssistOpen] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [scaleNudge, setScaleNudge] = useState(1.0);
  const [lightBoost, setLightBoost] = useState(0.85);

  // Camera & Pose Tracking State
  const [consentGiven, setConsentGiven] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facing, setFacing] = useState<CameraFacing>("user");
  const [canSwitchCamera, setCanSwitchCamera] = useState(false);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [fit, setFit] = useState<SmoothedFitTransform>(createInitialFitState);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const fitRef = useRef<SmoothedFitTransform>(createInitialFitState());
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const skelCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeColor = product.colors[colorIdx] ?? product.colors[0];

  const stopAll = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    stopCameraStream(streamRef.current);
    streamRef.current = null;
    setCameraActive(false);
  }, []);

  const startLiveSession = useCallback(
    async (mode: CameraFacing) => {
      stopAll();
      setConsentGiven(true);
      setCameraError(null);
      setTrackingLoading(true);

      const multi = await hasMultipleVideoInputs();
      setCanSwitchCamera(multi);

      const { stream, error } = await startCameraStream(mode);
      if (!stream || error) {
        setCameraError(error ?? "Camera unavailable.");
        setTrackingLoading(false);
        return;
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraActive(true);

      try {
        const landmarker = await getPoseLandmarker();
        setTrackingLoading(false);

        let lastTs = -1;
        const loop = () => {
          const video = videoRef.current;
          if (video && video.readyState >= 2) {
            const now = performance.now();
            if (now > lastTs) {
              lastTs = now;
              const upper = extractUpperBody(landmarker, video, now);
              const skelCanvas = skelCanvasRef.current;
              if (skelCanvas) {
                const sctx = skelCanvas.getContext("2d");
                if (sctx) {
                  sctx.clearRect(0, 0, skelCanvas.width, skelCanvas.height);
                  if (upper && showSkeleton) {
                    const mapX = (nx: number) =>
                      (mode === "user" ? 1 - nx : nx) * skelCanvas.width;
                    const mapY = (ny: number) => ny * skelCanvas.height;
                    const pts = [
                      upper.leftShoulder,
                      upper.rightShoulder,
                      upper.rightHip,
                      upper.leftHip,
                      upper.leftElbow,
                      upper.rightElbow,
                    ];
                    sctx.strokeStyle = "rgba(241, 240, 236, 0.55)";
                    sctx.lineWidth = 2;
                    sctx.beginPath();
                    sctx.moveTo(mapX(upper.leftShoulder.x), mapY(upper.leftShoulder.y));
                    sctx.lineTo(mapX(upper.rightShoulder.x), mapY(upper.rightShoulder.y));
                    sctx.lineTo(mapX(upper.rightHip.x), mapY(upper.rightHip.y));
                    sctx.lineTo(mapX(upper.leftHip.x), mapY(upper.leftHip.y));
                    sctx.closePath();
                    sctx.moveTo(mapX(upper.leftShoulder.x), mapY(upper.leftShoulder.y));
                    sctx.lineTo(mapX(upper.leftElbow.x), mapY(upper.leftElbow.y));
                    sctx.moveTo(mapX(upper.rightShoulder.x), mapY(upper.rightShoulder.y));
                    sctx.lineTo(mapX(upper.rightElbow.x), mapY(upper.rightElbow.y));
                    sctx.stroke();
                    sctx.fillStyle = "#C8C8C8";
                    pts.forEach((p) => {
                      sctx.beginPath();
                      sctx.arc(mapX(p.x), mapY(p.y), 4, 0, Math.PI * 2);
                      sctx.fill();
                    });
                  }
                }
              }
              if (upper) {
                const next = computeSmoothedFit(
                  fitRef.current,
                  upper,
                  mode === "user",
                  SIZE_SCALE_MAP[size] ?? 1.0
                );
                fitRef.current = next;
                setFit(next);
              }
            }
          }
          rafRef.current = requestAnimationFrame(loop);
        };
        rafRef.current = requestAnimationFrame(loop);
      } catch {
        setTrackingLoading(false);
        setCameraError(
          "Pose tracking model failed to load. Showing interactive 3D fallback."
        );
      }
    },
    [size, stopAll, showSkeleton]
  );

  // Clean up camera tracks on unmount/exit
  useEffect(() => {
    return () => stopAll();
  }, [stopAll]);

  const handleCapturePreview = () => {
    const out = document.createElement("canvas");
    out.width = 720;
    out.height = 960;
    const ctx = out.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#080808";
    ctx.fillRect(0, 0, 720, 960);

    if (cameraActive && videoRef.current && videoRef.current.videoWidth > 0) {
      ctx.save();
      if (facing === "user") {
        ctx.translate(720, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(videoRef.current, 0, 0, 720, 960);
      ctx.restore();
    }

    if (glCanvasRef.current) {
      ctx.drawImage(glCanvasRef.current, 0, 0, 720, 960);
    }

    const link = document.createElement("a");
    link.download = `purask-live-fit-${product.code}.png`;
    link.href = out.toDataURL("image/png");
    link.click();
  };

  const lowConfidence = cameraActive && !trackingLoading && fit.confidence < 0.35;

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-obsidian text-bone">
      {/* TOP HEADER */}
      <header
        className="relative z-20 flex items-center justify-between border-b border-industrial/25 bg-obsidian/90 px-4 py-3 backdrop-blur-md"
        style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
      >
        <div>
          <p className="text-[9px] uppercase tracking-[0.28em] text-chrome">
            YOUR STYLE. YOUR CAMERA. YOUR FIT.
          </p>
          <h1 className="font-[family-name:var(--font-condensed)] text-xl font-bold uppercase tracking-[0.12em]">
            PURASK LIVE FIT
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {cameraActive && (
            <span className="hidden items-center gap-1.5 border border-industrial/40 px-2.5 py-1 text-[9px] uppercase tracking-[0.2em] text-chrome sm:inline-flex">
              <span className="h-2 w-2 rounded-full bg-burgundy animate-pulse" />
              CAMERA ACTIVE (LOCAL)
            </span>
          )}
          {canSwitchCamera && cameraActive && (
            <button
              type="button"
              aria-label="Switch camera"
              onClick={() => {
                const next = facing === "user" ? "environment" : "user";
                setFacing(next);
                void startLiveSession(next);
              }}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-industrial/35 text-chrome hover:border-bone hover:text-bone"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          )}
          {cameraActive && (
            <button
              type="button"
              aria-label="Stop camera"
              onClick={stopAll}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-burgundy/60 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-bone"
            >
              <CameraOff className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">STOP</span>
            </button>
          )}
          <button
            type="button"
            aria-label="Close Live Fit"
            onClick={() => {
              stopAll();
              router.back();
            }}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-industrial/35 text-chrome hover:border-bone hover:text-bone"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* MAIN AR VIEWPORT */}
      <div className="relative flex-1 overflow-hidden bg-[#0a0a0a]">
        {/* Live Camera Video */}
        <video
          ref={videoRef}
          playsInline
          muted
          className={cn(
            "absolute inset-0 h-full w-full object-cover",
            facing === "user" && "-scale-x-100",
            !cameraActive && "hidden"
          )}
        />

        {/* Live Pose Skeleton HUD */}
        <canvas
          ref={skelCanvasRef}
          width={720}
          height={960}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 z-[5] h-full w-full object-cover",
            (!cameraActive || !showSkeleton) && "hidden"
          )}
        />

        {/* 3D Garment WebGL Overlay */}
        <div className="absolute inset-0 z-10">
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 0, 3.2], fov: 45 }}
            gl={{ alpha: true, preserveDrawingBuffer: true }}
            onCreated={({ gl }) => {
              glCanvasRef.current = gl.domElement;
            }}
          >
            <ambientLight intensity={lightBoost} />
            <directionalLight position={[4, 6, 4]} intensity={1.7} color="#F1F0EC" />
            <directionalLight position={[-4, -2, -2]} intensity={0.6} color="#C8C8C8" />
            <LiveFitGarment3D
              silhouette={product.silhouette}
              colorHex={activeColor.hex}
              fit={fit}
              customText={customText}
              jerseyNumber={isJersey ? jerseyNumber : ""}
              isJersey={isJersey}
              scaleNudge={scaleNudge}
              fallbackMode={!cameraActive}
            />
            {!cameraActive && <OrbitControls enablePan={false} enableZoom={false} />}
          </Canvas>
        </div>

        {/* Consent / Start Prompt Overlay */}
        {!consentGiven && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-obsidian/80 p-6 backdrop-blur-sm">
            <div className="max-w-md space-y-4 border border-industrial/40 bg-obsidian p-6 text-center">
              <ShieldCheck className="mx-auto h-8 w-8 text-chrome" />
              <h2 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.06em]">
                ENABLE CAMERA FOR LIVE FIT
              </h2>
              <p className="text-xs leading-relaxed text-chrome">
                PURASK processes your camera feed locally in your browser using
                MediaPipe Pose. Zero video or body images are uploaded or stored.
              </p>
              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => void startLiveSession(facing)}
                  className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 bg-bone text-xs font-bold uppercase tracking-[0.24em] text-obsidian hover:bg-chrome"
                >
                  <Camera className="h-4 w-4" /> START CAMERA TRY-ON
                </button>
                <button
                  type="button"
                  onClick={() => setConsentGiven(true)}
                  className="min-h-[42px] cursor-pointer border border-industrial/40 text-[10px] font-semibold uppercase tracking-[0.22em] text-chrome hover:border-bone hover:text-bone"
                >
                  USE 3D FALLBACK WITHOUT CAMERA
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Loading / Repositioning / Error Notices */}
        {trackingLoading && (
          <div className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center">
            <span className="border border-chrome/40 bg-obsidian/85 px-4 py-2 text-[10px] uppercase tracking-[0.24em] text-bone">
              INITIALIZING POSE TRACKING...
            </span>
          </div>
        )}

        {lowConfidence && (
          <div className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center px-4">
            <span className="border border-burgundy/60 bg-obsidian/90 px-4 py-2 text-center text-[10px] uppercase tracking-[0.2em] text-bone">
              STEP BACK SLIGHTLY SO YOUR SHOULDERS & TORSO ARE VISIBLE
            </span>
          </div>
        )}

        {cameraError && (
          <div className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center px-4">
            <span className="border border-industrial/50 bg-obsidian/90 px-4 py-2 text-center text-[10px] uppercase tracking-[0.18em] text-chrome">
              {cameraError}
            </span>
          </div>
        )}

        {/* Quick Customize Drawer */}
        {customPanelOpen && (
          <div className="absolute bottom-3 left-3 right-3 z-20 mx-auto max-w-md space-y-3 border border-industrial/40 bg-obsidian/95 p-4 backdrop-blur-md">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.22em]">
              <span className="font-semibold text-bone">JERSEY & TEXT LIVE CUSTOMIZER</span>
              <button type="button" onClick={() => setCustomPanelOpen(false)} className="text-chrome">
                DONE
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsJersey((j) => !j)}
                className={cn(
                  "min-h-[36px] flex-1 cursor-pointer border text-[10px] font-semibold uppercase tracking-[0.18em]",
                  isJersey ? "border-bone bg-bone text-obsidian" : "border-industrial/40 text-chrome"
                )}
              >
                {isJersey ? "JERSEY MODE: ON" : "ENABLE JERSEY STYLE"}
              </button>
              {isJersey && (
                <input
                  type="text"
                  maxLength={2}
                  value={jerseyNumber}
                  onChange={(e) => setJerseyNumber(e.target.value)}
                  placeholder="NO."
                  className="h-9 w-16 border border-industrial/40 bg-graphite text-center text-xs font-bold text-bone"
                />
              )}
            </div>
            <input
              type="text"
              maxLength={18}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="CHEST TEXT"
              className="min-h-[38px] w-full border border-industrial/40 bg-graphite px-3 text-xs uppercase text-bone"
            />
            <div className="grid grid-cols-2 gap-3 text-[9px] uppercase tracking-[0.16em] text-chrome">
              <label>
                FIT SCALE ({Math.round(scaleNudge * 100)}%)
                <input
                  type="range"
                  min={0.8}
                  max={1.25}
                  step={0.05}
                  value={scaleNudge}
                  onChange={(e) => setScaleNudge(Number(e.target.value))}
                  className="w-full accent-bone"
                />
              </label>
              <label>
                LIGHTING ({lightBoost.toFixed(2)})
                <input
                  type="range"
                  min={0.4}
                  max={1.5}
                  step={0.05}
                  value={lightBoost}
                  onChange={(e) => setLightBoost(Number(e.target.value))}
                  className="w-full accent-bone"
                />
              </label>
            </div>
            <label className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-chrome">
              <input
                type="checkbox"
                checked={showSkeleton}
                onChange={(e) => setShowSkeleton(e.target.checked)}
              />
              SHOW AI TRACKING WIREFRAME
            </label>
          </div>
        )}
      </div>

      {/* BOTTOM ONE-HANDED CONTROLS */}
      <footer
        className="relative z-20 border-t border-industrial/25 bg-obsidian/95 px-3 py-3 backdrop-blur-md"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto max-w-4xl space-y-2.5">
          {/* Product, Colour, Size Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              aria-label="Select product"
              value={productIdx}
              onChange={(e) => {
                setProductIdx(Number(e.target.value));
                setColorIdx(0);
              }}
              className="min-h-[38px] max-w-[200px] border border-industrial/35 bg-graphite px-2.5 text-[10px] font-semibold uppercase text-bone"
            >
              {products.map((p, idx) => (
                <option key={p.id} value={idx}>
                  {p.code} · {p.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              {product.colors.map((c, idx) => (
                <button
                  key={c.name}
                  type="button"
                  aria-label={c.name}
                  onClick={() => setColorIdx(idx)}
                  className={cn(
                    "h-7 w-7 cursor-pointer border",
                    colorIdx === idx ? "border-bone ring-1 ring-bone" : "border-industrial/40"
                  )}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>

            <div className="flex items-center gap-1">
              {(["S", "M", "L", "XL"] as SizeCode[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  className={cn(
                    "h-8 w-8 cursor-pointer border text-[10px] font-semibold",
                    size === s ? "border-bone bg-bone text-obsidian" : "border-industrial/35 text-chrome"
                  )}
                >
                  {s}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSizeAssistOpen(true)}
                aria-label="Open Size Assist"
                className="inline-flex h-8 cursor-pointer items-center gap-1 border border-chrome/40 px-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-chrome hover:border-bone hover:text-bone"
              >
                <Ruler className="h-3 w-3" /> FIT
              </button>
            </div>
          </div>

          {/* Primary Action Row */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setCustomPanelOpen((v) => !v)}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 border border-industrial/40 text-[10px] font-semibold uppercase tracking-[0.18em] text-bone hover:border-bone"
            >
              <Sliders className="h-3.5 w-3.5" /> CUSTOMIZE
            </button>

            <button
              type="button"
              onClick={handleCapturePreview}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 border border-chrome/50 text-[10px] font-semibold uppercase tracking-[0.18em] text-bone hover:border-bone"
            >
              <Sparkles className="h-3.5 w-3.5" /> CAPTURE
            </button>

            <button
              type="button"
              onClick={() =>
                addToCart(product, activeColor.name, activeColor.hex, size, 1)
              }
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 bg-bone text-[10px] font-bold uppercase tracking-[0.18em] text-obsidian hover:bg-chrome"
            >
              <ShoppingBag className="h-3.5 w-3.5" /> ADD ({formatInr(product.priceInr)})
            </button>
          </div>
        </div>
      </footer>

      <SizeAssistModal
        open={sizeAssistOpen}
        onClose={() => setSizeAssistOpen(false)}
        onApplySize={(s) => setSize(s)}
      />
    </div>
  );
}
