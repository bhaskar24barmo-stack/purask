"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Canvas } from "@react-three/fiber";
import {
  Camera,
  CameraOff,
  Maximize2,
  Minimize2,
  RefreshCw,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { formatInr, type PuraskProduct } from "@/lib/catalog";
import { useUniverse } from "@/lib/universe-store";
import {
  hasMultipleVideoInputs,
  startCameraStream,
  stopCameraStream,
  type CameraFacing,
} from "@/features/live-fit/camera/cameraManager";
import { getTrackingStatusInfo } from "@/features/live-fit/tracking/trackingStatus";
import type { TryOnStatus } from "@/types/live-fit";
import {
  extractBodyLandmarks,
  initBodyTracking,
} from "@/services/poseTrackingService";
import {
  computeSmoothedFit,
  createInitialFitState,
  type SmoothedFitTransform,
} from "@/services/garmentFittingService";
import {
  getCategoryTryOnSpec,
  LOCAL_MEDIAPIPE_ADAPTER,
} from "@/services/tryOnProvider";
import {
  drawGarmentCentered,
  drawGarmentWarpedOnBody,
  loadTransparentGarmentSprite,
  type SmoothedBodyQuad,
} from "./GarmentCanvasEngine";
import { LiveFitGarment3D } from "./LiveFitGarment3D";
import { SizeAssistModal } from "./SizeAssistModal";
import type { SizeCode } from "@/data/sizeCharts";
import { cn } from "@/lib/utils";

const SIZE_SCALE_MAP: Record<string, number> = {
  XS: 0.9,
  S: 0.95,
  M: 1.0,
  L: 1.06,
  XL: 1.12,
};

export function LiveFitExperience() {
  const router = useRouter();
  const params = useSearchParams();
  const { products, addToCart, lowPower, isMobile } = useUniverse();

  const upperProducts = useMemo(
    () =>
      products.filter(
        (p) => getCategoryTryOnSpec(p.category).region === "upper-body"
      ),
    [products]
  );
  const lowerProducts = useMemo(
    () =>
      products.filter(
        (p) => getCategoryTryOnSpec(p.category).region === "lower-body"
      ),
    [products]
  );
  const fullBodyProducts = useMemo(
    () =>
      products.filter(
        (p) => getCategoryTryOnSpec(p.category).region === "full-body"
      ),
    [products]
  );

  const initialId = params.get("id");
  const initialColorParam = params.get("color");
  const initialSizeParam = params.get("size") as SizeCode | null;
  const initialProduct =
    products.find((p) => p.id === initialId) ?? upperProducts[0] ?? products[0];
  const initialRegion = getCategoryTryOnSpec(initialProduct.category).region;

  const [upperId, setUpperId] = useState<string>(
    initialRegion === "upper-body" ? initialProduct.id : upperProducts[0]?.id ?? ""
  );
  const [lowerId, setLowerId] = useState<string>(
    initialRegion === "lower-body" ? initialProduct.id : ""
  );
  const [fullBodyId, setFullBodyId] = useState<string>(
    initialRegion === "full-body" ? initialProduct.id : ""
  );

  const activeFullBody: PuraskProduct | undefined = products.find(
    (p) => p.id === fullBodyId
  );
  const activeUpper: PuraskProduct | undefined = activeFullBody
    ? undefined
    : products.find((p) => p.id === upperId) ?? upperProducts[0];
  const activeLower: PuraskProduct | undefined = activeFullBody
    ? undefined
    : products.find((p) => p.id === lowerId);

  const primaryProduct = activeFullBody ?? activeUpper ?? activeLower ?? products[0];
  const primarySpec = getCategoryTryOnSpec(primaryProduct.category);

  const initialColorIndex = Math.max(
    0,
    primaryProduct.colors.findIndex((c) => c.name === initialColorParam)
  );
  const [colorIdx, setColorIdx] = useState(initialColorIndex);
  const [size, setSize] = useState<SizeCode>(
    initialSizeParam && ["XS", "S", "M", "L", "XL"].includes(initialSizeParam)
      ? initialSizeParam
      : "M"
  );
  const [scaleAdjust, setScaleAdjust] = useState(1.0);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [useBodyMask, setUseBodyMask] = useState(true);
  const [renderMode, setRenderMode] = useState<"warp" | "3d">("warp");
  const [fitTransform, setFitTransform] = useState<SmoothedFitTransform>(createInitialFitState);
  const [sizeAssistOpen, setSizeAssistOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Camera & MediaPipe state
  const [consentGiven, setConsentGiven] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facing, setFacing] = useState<CameraFacing>("user");
  const [canSwitchCamera, setCanSwitchCamera] = useState(false);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [delegateMode, setDelegateMode] = useState<"GPU" | "CPU">("GPU");
  const [fps, setFps] = useState(0);
  const [lowConfidence, setLowConfidence] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const upperSpriteRef = useRef<HTMLCanvasElement | null>(null);
  const lowerSpriteRef = useRef<HTMLCanvasElement | null>(null);
  const fullBodySpriteRef = useRef<HTMLCanvasElement | null>(null);
  const upperBoxRef = useRef<SmoothedBodyQuad | null>(null);
  const lowerBoxRef = useRef<SmoothedBodyQuad | null>(null);
  const fullBodyBoxRef = useRef<SmoothedBodyQuad | null>(null);
  const landmarkerRef = useRef<Awaited<ReturnType<typeof initBodyTracking>>["landmarker"] | null>(null);
  const segmenterRef = useRef<Awaited<ReturnType<typeof initBodyTracking>>["segmenter"] | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scaleAdjustRef = useRef(scaleAdjust);
  const sizeRef = useRef(size);
  const showSkeletonRef = useRef(showSkeleton);
  const useBodyMaskRef = useRef(useBodyMask);
  const renderModeRef = useRef(renderMode);
  const fitRef = useRef<SmoothedFitTransform>(createInitialFitState());

  useEffect(() => {
    scaleAdjustRef.current = scaleAdjust;
    sizeRef.current = size;
    showSkeletonRef.current = showSkeleton;
    useBodyMaskRef.current = useBodyMask;
    renderModeRef.current = renderMode;
  }, [scaleAdjust, size, showSkeleton, useBodyMask, renderMode]);

  const activeColor = primaryProduct.colors[colorIdx] ?? primaryProduct.colors[0];

  // Load transparent garment sprites on demand whenever selected outfit changes
  useEffect(() => {
    let cancelled = false;
    if (activeUpper) {
      void loadTransparentGarmentSprite(activeUpper.images.front)
        .then((sprite) => {
          if (!cancelled) upperSpriteRef.current = sprite;
        })
        .catch(() => {});
    } else {
      upperSpriteRef.current = null;
    }

    if (activeLower) {
      void loadTransparentGarmentSprite(activeLower.images.front)
        .then((sprite) => {
          if (!cancelled) lowerSpriteRef.current = sprite;
        })
        .catch(() => {});
    } else {
      lowerSpriteRef.current = null;
    }

    if (activeFullBody) {
      loadTransparentGarmentSprite(activeFullBody.tryOn?.tryOnImageUrl ?? activeFullBody.images.front)
        .then((sprite) => {
          if (!cancelled) fullBodySpriteRef.current = sprite;
        })
        .catch(() => {
          if (!cancelled) fullBodySpriteRef.current = null;
        });
    } else {
      fullBodySpriteRef.current = null;
    }

    return () => {
      cancelled = true;
    };
  }, [activeUpper, activeLower, activeFullBody]);

  const stopAll = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    stopCameraStream(streamRef.current);
    streamRef.current = null;
    setCameraActive(false);
    setFps(0);
  }, []);

  const startLiveSession = useCallback(
    async (mode: CameraFacing) => {
      stopAll();
      setConsentGiven(true);
      setCameraError(null);
      setTrackingLoading(true);

      const multi = await hasMultipleVideoInputs();
      setCanSwitchCamera(multi);

      const { stream, error } = await startCameraStream(mode, lowPower || isMobile);
      if (!stream || error) {
        setCameraError(error ?? "Camera unavailable.");
        setTrackingLoading(false);
        return;
      }

      streamRef.current = stream;
      const videoEl = videoRef.current;
      if (videoEl) {
        videoEl.srcObject = stream;
        await new Promise<void>((resolve) => {
          const onReady = () => {
            videoEl.removeEventListener("loadedmetadata", onReady);
            resolve();
          };
          if (videoEl.readyState >= 1) {
            resolve();
          } else {
            videoEl.addEventListener("loadedmetadata", onReady);
            window.setTimeout(resolve, 1500);
          }
        });
        await videoEl.play().catch(() => {});
      }
      setCameraActive(true);

      // Start render loop immediately so live camera + garment show even while MediaPipe loads
      let lastTs = -1;
      let frameCounter = 0;
      let fpsTimer = performance.now();

      const renderLoop = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (video && canvas && video.readyState >= 2 && video.videoWidth > 0) {
          if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
          }
          const ctx = canvas.getContext("2d");
          if (ctx) {
            const now = performance.now();
            const mirrored = mode === "user";

            ctx.save();
            if (mirrored) {
              ctx.translate(canvas.width, 0);
              ctx.scale(-1, 1);
            }
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            ctx.restore();

            const totalScale =
              (SIZE_SCALE_MAP[sizeRef.current] ?? 1.0) * scaleAdjustRef.current;
            const landmarker = landmarkerRef.current;

            let tracked = false;
            const inferMinInterval = lowPower || isMobile ? 55 : 16;
            if (landmarker && now - lastTs >= inferMinInterval) {
              lastTs = now;
              const landmarks = extractBodyLandmarks(landmarker, video, now);

              if (landmarks && landmarks.confidence >= 0.35) {
                tracked = true;
                setLowConfidence(false);

                fitRef.current = computeSmoothedFit(
                  fitRef.current,
                  landmarks,
                  mirrored,
                  totalScale
                );
                if (renderModeRef.current === "3d") {
                  setFitTransform(fitRef.current);
                } else {

                // Optional MediaPipe ImageSegmenter person-silhouette mask
                let activeMask: HTMLCanvasElement | null = null;
                const seg = segmenterRef.current;
                if (seg && useBodyMaskRef.current) {
                  try {
                    const segRes = seg.segmentForVideo(video, now);
                    const mask = segRes.categoryMask;
                    if (mask) {
                      const mw = mask.width;
                      const mh = mask.height;
                      const mData = mask.getAsUint8Array();
                      if (!maskCanvasRef.current) {
                        maskCanvasRef.current = document.createElement("canvas");
                      }
                      const mc = maskCanvasRef.current;
                      if (mc.width !== mw || mc.height !== mh) {
                        mc.width = mw;
                        mc.height = mh;
                      }
                      const mctx = mc.getContext("2d");
                      if (mctx) {
                        const imgData = mctx.createImageData(mw, mh);
                        const out = imgData.data;
                        for (let p = 0; p < mData.length; p++) {
                          const isPerson = mData[p] > 0;
                          const o = p * 4;
                          out[o] = 255;
                          out[o + 1] = 255;
                          out[o + 2] = 255;
                          out[o + 3] = isPerson ? 255 : 0;
                        }
                        mctx.putImageData(imgData, 0, 0);
                        if (mirrored) {
                          const flipped = document.createElement("canvas");
                          flipped.width = mw;
                          flipped.height = mh;
                          const fctx = flipped.getContext("2d");
                          if (fctx) {
                            fctx.translate(mw, 0);
                            fctx.scale(-1, 1);
                            fctx.drawImage(mc, 0, 0);
                            activeMask = flipped;
                          }
                        } else {
                          activeMask = mc;
                        }
                      }
                      mask.close();
                    }
                  } catch {
                    activeMask = null;
                  }
                }

                if (fullBodySpriteRef.current) {
                  fullBodyBoxRef.current = drawGarmentWarpedOnBody(
                    ctx,
                    fullBodySpriteRef.current,
                    landmarks,
                    "full-body",
                    canvas.width,
                    canvas.height,
                    mirrored,
                    totalScale,
                    fullBodyBoxRef.current,
                    activeMask
                  );
                } else {
                  if (lowerSpriteRef.current) {
                    lowerBoxRef.current = drawGarmentWarpedOnBody(
                      ctx,
                      lowerSpriteRef.current,
                      landmarks,
                      "lower-body",
                      canvas.width,
                      canvas.height,
                      mirrored,
                      totalScale,
                      lowerBoxRef.current,
                      activeMask
                    );
                  }
                  if (upperSpriteRef.current) {
                    upperBoxRef.current = drawGarmentWarpedOnBody(
                      ctx,
                      upperSpriteRef.current,
                      landmarks,
                      "upper-body",
                      canvas.width,
                      canvas.height,
                      mirrored,
                      totalScale,
                      upperBoxRef.current,
                      activeMask
                    );
                  }
                }

                if (showSkeletonRef.current) {
                  const mapX = (nx: number) =>
                    (mirrored ? 1 - nx : nx) * canvas.width;
                  const mapY = (ny: number) => ny * canvas.height;
                  ctx.strokeStyle = "rgba(241, 240, 236, 0.7)";
                  ctx.lineWidth = 2;
                  ctx.beginPath();
                  ctx.moveTo(mapX(landmarks.leftShoulder.x), mapY(landmarks.leftShoulder.y));
                  ctx.lineTo(mapX(landmarks.rightShoulder.x), mapY(landmarks.rightShoulder.y));
                  ctx.lineTo(mapX(landmarks.rightHip.x), mapY(landmarks.rightHip.y));
                  ctx.lineTo(mapX(landmarks.leftHip.x), mapY(landmarks.leftHip.y));
                  ctx.closePath();
                    ctx.stroke();
                  }
                }
              }
            }

            // Always render selected garment (centered fallback if pose not locked yet)
            if (!tracked && renderModeRef.current === "warp") {
              setLowConfidence(Boolean(landmarker));
              if (fullBodySpriteRef.current) {
                drawGarmentCentered(
                  ctx,
                  fullBodySpriteRef.current,
                  "full-body",
                  canvas.width,
                  canvas.height,
                  totalScale
                );
              } else {
                if (lowerSpriteRef.current) {
                  drawGarmentCentered(
                    ctx,
                    lowerSpriteRef.current,
                    "lower-body",
                    canvas.width,
                    canvas.height,
                    totalScale
                  );
                }
                if (upperSpriteRef.current) {
                  drawGarmentCentered(
                    ctx,
                    upperSpriteRef.current,
                    "upper-body",
                    canvas.width,
                    canvas.height,
                    totalScale
                  );
                }
              }
            }

            frameCounter++;
            if (now - fpsTimer >= 1000) {
              setFps(frameCounter);
              frameCounter = 0;
              fpsTimer = now;
            }
          }
        }
        rafRef.current = requestAnimationFrame(renderLoop);
      };

      rafRef.current = requestAnimationFrame(renderLoop);

      try {
        const { landmarker, segmenter, delegate } = await initBodyTracking();
        landmarkerRef.current = landmarker;
        segmenterRef.current = segmenter;
        setDelegateMode(delegate);
        setTrackingLoading(false);
      } catch {
        setTrackingLoading(false);
        setCameraError(
          "Pose tracking unavailable on this connection — showing live centered garment overlay."
        );
      }
    },
    [stopAll, lowPower, isMobile]
  );

  const tryOnStatus: TryOnStatus = cameraError
    ? "CAMERA_ERROR"
    : !cameraActive
    ? "READY"
    : trackingLoading
    ? "INITIALIZING"
    : lowConfidence
    ? "TRACKING_LOST"
    : "TRACKING";
  const statusInfo = getTrackingStatusInfo(tryOnStatus);

  useEffect(() => {
    return () => stopAll();
  }, [stopAll]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && containerRef.current) {
      void containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else if (document.fullscreenElement) {
      void document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const handleCapturePreview = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `purask-tryon-${primaryProduct.code}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[70] flex flex-col bg-obsidian text-bone"
    >
      {/* TOP BAR */}
      <header
        className="relative z-20 flex items-center justify-between border-b border-industrial/25 bg-obsidian/95 px-4 py-3"
        style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
      >
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[9px] uppercase tracking-[0.24em] text-chrome">
              {LOCAL_MEDIAPIPE_ADAPTER.name}
            </span>
            <span
              className={cn(
                "px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.18em]",
                tryOnStatus === "TRACKING"
                  ? "bg-bone text-obsidian"
                  : tryOnStatus === "CAMERA_ERROR" || tryOnStatus === "TRACKING_LOST"
                  ? "bg-burgundy text-bone"
                  : "border border-industrial/50 text-chrome"
              )}
              title={statusInfo.hint}
            >
              {statusInfo.label}
            </span>
          </div>
          <h1 className="font-[family-name:var(--font-condensed)] text-xl font-bold uppercase tracking-[0.1em]">
            PURASK LIVE FITTING ROOM
          </h1>
        </div>

        <div className="flex items-center gap-1.5">
          {cameraActive && (
            <span className="hidden items-center gap-1.5 border border-industrial/40 px-2.5 py-1 text-[9px] uppercase tracking-[0.2em] text-chrome sm:inline-flex">
              <span className="h-2 w-2 rounded-full bg-burgundy animate-pulse" />
              LOCAL · {delegateMode} · {fps} FPS
            </span>
          )}
          <button
            type="button"
            aria-label="Toggle fullscreen"
            onClick={toggleFullscreen}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-industrial/35 text-chrome hover:border-bone hover:text-bone"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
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
            aria-label="Exit fitting room"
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

      {/* MAIN TRY-ON VIEWPORT */}
      <div className="relative flex-1 overflow-hidden bg-[#0a0a0a]">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0"
        />

        <canvas
          ref={canvasRef}
          className={cn(
            "relative z-10 h-full w-full object-contain",
            !cameraActive && "hidden"
          )}
        />

        {cameraActive && renderMode === "3d" && (
          <div className="pointer-events-none absolute inset-0 z-15">
            <Canvas
              camera={{ position: [0, 0, 3.2], fov: 42 }}
              gl={{ alpha: true, antialias: true }}
              dpr={[1, 1.5]}
            >
              <ambientLight intensity={0.85} />
              <directionalLight position={[3, 5, 4]} intensity={1.6} color="#F1F0EC" />
              <LiveFitGarment3D
                silhouette={primaryProduct.silhouette}
                colorHex={activeColor.hex}
                fit={fitTransform}
                customText={primaryProduct.code}
                scaleNudge={scaleAdjust}
                fallbackMode={lowConfidence || !fitTransform.confidence}
              />
            </Canvas>
          </div>
        )}

        {!cameraActive && (
          /* Clean 2D Product Fallback when camera is off or denied */
          <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
            <div className="flex gap-4">
              {activeUpper && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeUpper.images.front}
                  alt={activeUpper.name}
                  className="h-64 w-48 border border-industrial/30 object-cover sm:h-80 sm:w-64"
                />
              )}
              {activeLower && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeLower.images.front}
                  alt={activeLower.name}
                  className="h-64 w-48 border border-industrial/30 object-cover sm:h-80 sm:w-64"
                />
              )}
            </div>
            <p className="max-w-md text-xs uppercase tracking-[0.2em] text-chrome">
              {primarySpec.anchorNote}
            </p>
          </div>
        )}

        {/* Consent Overlay */}
        {!consentGiven && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-obsidian/85 p-6 backdrop-blur-sm">
            <div className="max-w-md space-y-4 border border-industrial/40 bg-obsidian p-6 text-center">
              <ShieldCheck className="mx-auto h-8 w-8 text-chrome" />
              <h2 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.06em]">
                TRY IT ON LIVE
              </h2>
              <p className="text-xs leading-relaxed text-chrome">
                Camera video is processed 100% locally in your browser using
                MediaPipe Pose. Zero footage is uploaded or stored.
              </p>
              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => void startLiveSession(facing)}
                  className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 bg-bone text-xs font-bold uppercase tracking-[0.24em] text-obsidian hover:bg-chrome"
                >
                  <Camera className="h-4 w-4" /> ENABLE CAMERA TRY-ON
                </button>
                <button
                  type="button"
                  onClick={() => setConsentGiven(true)}
                  className="min-h-[42px] cursor-pointer border border-industrial/40 text-[10px] font-semibold uppercase tracking-[0.22em] text-chrome hover:border-bone hover:text-bone"
                >
                  CONTINUE WITH PRODUCT PREVIEW
                </button>
              </div>
            </div>
          </div>
        )}

        {trackingLoading && (
          <div className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center">
            <span className="border border-chrome/40 bg-obsidian/90 px-4 py-2 text-[10px] uppercase tracking-[0.24em] text-bone">
              LOADING MEDIAPIPE POSE TRACKING...
            </span>
          </div>
        )}

        {cameraActive && lowConfidence && !trackingLoading && (
          <div className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center px-4">
            <span className="border border-burgundy/60 bg-obsidian/90 px-4 py-2 text-center text-[10px] uppercase tracking-[0.2em] text-bone">
              STEP BACK SO YOUR SHOULDERS & TORSO ARE CLEARLY VISIBLE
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
      </div>

      {/* BOTTOM MIX & MATCH + CONTROLS */}
      <footer
        className="relative z-20 border-t border-industrial/25 bg-obsidian/95 px-3 py-3"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto max-w-5xl space-y-2.5">
          {/* Mix & Match Outfit Row (Top + Bottom OR Full-Body Set) */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label className="flex items-center justify-between gap-2 border border-industrial/30 bg-graphite/60 px-2.5 py-1.5 text-[10px] uppercase">
              <span className="text-industrial">TOP:</span>
              <select
                value={fullBodyId ? "" : upperId}
                onChange={(e) => {
                  setFullBodyId("");
                  setUpperId(e.target.value);
                  setColorIdx(0);
                }}
                className="max-w-[180px] bg-transparent text-right font-semibold text-bone focus:outline-none"
              >
                {upperProducts.map((p) => (
                  <option key={p.id} value={p.id} className="bg-obsidian">
                    {p.code} · {p.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center justify-between gap-2 border border-industrial/30 bg-graphite/60 px-2.5 py-1.5 text-[10px] uppercase">
              <span className="text-industrial">BOTTOM:</span>
              <select
                value={fullBodyId ? "" : lowerId}
                onChange={(e) => {
                  setFullBodyId("");
                  setLowerId(e.target.value);
                }}
                className="max-w-[180px] bg-transparent text-right font-semibold text-bone focus:outline-none"
              >
                <option value="" className="bg-obsidian">
                  NONE (TOP ONLY)
                </option>
                {lowerProducts.map((p) => (
                  <option key={p.id} value={p.id} className="bg-obsidian">
                    {p.code} · {p.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center justify-between gap-2 border border-industrial/30 bg-graphite/60 px-2.5 py-1.5 text-[10px] uppercase">
              <span className="text-industrial">FULL SET:</span>
              <select
                value={fullBodyId}
                onChange={(e) => {
                  setFullBodyId(e.target.value);
                  setColorIdx(0);
                }}
                className="max-w-[180px] bg-transparent text-right font-semibold text-bone focus:outline-none"
              >
                <option value="" className="bg-obsidian">
                  SEPARATES
                </option>
                {fullBodyProducts.map((p) => (
                  <option key={p.id} value={p.id} className="bg-obsidian">
                    {p.code} · {p.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Size, Scale, Skeleton, & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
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
                className="inline-flex h-8 cursor-pointer items-center gap-1 border border-chrome/40 px-2.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-chrome hover:border-bone hover:text-bone"
              >
                <Ruler className="h-3 w-3" /> SIZE ASSIST
              </button>
            </div>

            <div className="flex items-center gap-3 text-[9px] uppercase tracking-[0.16em] text-chrome">
              <label className="flex items-center gap-1.5">
                <span>SCALE</span>
                <input
                  type="range"
                  min={0.8}
                  max={1.25}
                  step={0.05}
                  value={scaleAdjust}
                  onChange={(e) => setScaleAdjust(Number(e.target.value))}
                  className="w-20 accent-bone"
                />
              </label>
              <button
                type="button"
                onClick={() => setRenderMode((m) => (m === "warp" ? "3d" : "warp"))}
                className="inline-flex h-8 cursor-pointer items-center border border-chrome/40 px-2.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-bone hover:border-bone"
              >
                {renderMode === "warp" ? "MODE: BODY-WARP" : "MODE: 3D MESH"}
              </button>
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={useBodyMask}
                  onChange={(e) => setUseBodyMask(e.target.checked)}
                />
                <span>BODY FIT MASK</span>
              </label>
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={showSkeleton}
                  onChange={(e) => setShowSkeleton(e.target.checked)}
                />
                <span>POSE</span>
              </label>
            </div>

            <div className="flex flex-1 items-center justify-end gap-2">
              {cameraActive && (
                <button
                  type="button"
                  onClick={handleCapturePreview}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 border border-chrome/50 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-bone hover:border-bone"
                >
                  <Sparkles className="h-3.5 w-3.5" /> CAPTURE
                </button>
              )}
              <div className="flex items-center gap-1 pr-2">
                {primaryProduct.colors.slice(0, 4).map((c, idx) => (
                  <button
                    key={c.name}
                    type="button"
                    aria-label={`Color ${c.name}`}
                    onClick={() => setColorIdx(idx)}
                    className={cn(
                      "h-6 w-6 cursor-pointer border",
                      colorIdx === idx ? "border-bone ring-1 ring-bone" : "border-industrial/40"
                    )}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
              <button
                type="button"
                disabled={primaryProduct.stockDemo <= 0}
                onClick={() => {
                  if (activeFullBody && activeFullBody.stockDemo > 0) {
                    addToCart(activeFullBody, activeColor.name, activeColor.hex, size, 1);
                  } else {
                    if (activeUpper && activeUpper.stockDemo > 0) {
                      addToCart(activeUpper, activeColor.name, activeColor.hex, size, 1);
                    }
                    if (activeLower && activeLower.stockDemo > 0) {
                      addToCart(activeLower, activeLower.colors[0].name, activeLower.colors[0].hex, size, 1);
                    }
                  }
                }}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 bg-bone px-4 text-[10px] font-bold uppercase tracking-[0.18em] text-obsidian hover:bg-chrome disabled:opacity-50"
              >
                <ShoppingBag className="h-3.5 w-3.5" />{" "}
                ADD OUTFIT (
                {formatInr(
                  activeFullBody
                    ? activeFullBody.priceInr
                    : (activeUpper?.priceInr ?? 0) + (activeLower?.priceInr ?? 0)
                )}
                )
              </button>
            </div>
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
