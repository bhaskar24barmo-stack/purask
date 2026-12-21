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
  mapRegionToFashnCategory,
  pollAiVirtualTryOn,
  runAiVirtualTryOn,
} from "@/services/tryOnProvider";
import {
  drawBodySkeleton,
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
  const [poseEnabled, setPoseEnabled] = useState(true);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [useBodyMask, setUseBodyMask] = useState(true);
  const [debugOpen, setDebugOpen] = useState(false);
  const [renderMode, setRenderMode] = useState<"warp" | "3d">("warp");
  const [fitTransform, setFitTransform] = useState<SmoothedFitTransform>(createInitialFitState);
  const [sizeAssistOpen, setSizeAssistOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Independent Camera, Model, Pose, & Garment states
  const [consentGiven, setConsentGiven] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facing, setFacing] = useState<CameraFacing>("user");
  const [canSwitchCamera, setCanSwitchCamera] = useState(false);
  const [modelStatus, setModelStatus] = useState<"IDLE" | "LOADING" | "READY" | "ERROR">("IDLE");
  const [modelError, setModelError] = useState<string | null>(null);
  const [garmentStatus, setGarmentStatus] = useState<"IDLE" | "READY" | "ERROR">("IDLE");
  const [delegateMode, setDelegateMode] = useState<"GPU" | "CPU">("GPU");
  const [fps, setFps] = useState(0);
  const [inferFps, setInferFps] = useState(0);
  const [lowConfidence, setLowConfidence] = useState(false);
  const [aiStatus, setAiStatus] = useState<"IDLE" | "PROCESSING" | "DONE" | "ERROR">("IDLE");
  const [aiResultUrl, setAiResultUrl] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [debugTelemetry, setDebugTelemetry] = useState({
    confidence: 0,
    ls: "—",
    rs: "—",
    lh: "—",
    rh: "—",
    anchor: "—",
    videoSize: "—",
  });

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
  const activeMaskRef = useRef<HTMLCanvasElement | null>(null);
  const segFrameCountRef = useRef(0);
  const scaleAdjustRef = useRef(scaleAdjust);
  const sizeRef = useRef(size);
  const poseEnabledRef = useRef(poseEnabled);
  const showSkeletonRef = useRef(showSkeleton);
  const useBodyMaskRef = useRef(useBodyMask);
  const debugOpenRef = useRef(debugOpen);
  const renderModeRef = useRef(renderMode);
  const fitRef = useRef<SmoothedFitTransform>(createInitialFitState());

  useEffect(() => {
    scaleAdjustRef.current = scaleAdjust;
    sizeRef.current = size;
    poseEnabledRef.current = poseEnabled;
    showSkeletonRef.current = showSkeleton;
    useBodyMaskRef.current = useBodyMask;
    debugOpenRef.current = debugOpen;
    renderModeRef.current = renderMode;
  }, [scaleAdjust, size, poseEnabled, showSkeleton, useBodyMask, debugOpen, renderMode]);

  const activeColor = primaryProduct.colors[colorIdx] ?? primaryProduct.colors[0];

  // Load transparent garment sprites on demand whenever selected outfit changes
  useEffect(() => {
    let cancelled = false;
    if (activeUpper) {
      void loadTransparentGarmentSprite(activeUpper.tryOn?.tryOnImageUrl ?? activeUpper.images.front)
        .then((sprite) => {
          if (!cancelled) {
            upperSpriteRef.current = sprite;
            setGarmentStatus("READY");
          }
        })
        .catch(() => {
          if (!cancelled) setGarmentStatus("ERROR");
        });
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
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setFps(0);
  }, []);

  const ensurePoseModelLoaded = useCallback(async () => {
    if (landmarkerRef.current) {
      setModelStatus("READY");
      setModelError(null);
      return;
    }
    setModelStatus("LOADING");
    setModelError(null);
    try {
      const { landmarker, segmenter, delegate } = await initBodyTracking();
      landmarkerRef.current = landmarker;
      segmenterRef.current = segmenter;
      setDelegateMode(delegate);
      setModelStatus("READY");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "MediaPipe Pose Landmarker failed to initialize.";
      setModelStatus("ERROR");
      setModelError(msg);
    }
  }, []);

  const startLiveSession = useCallback(
    async (mode: CameraFacing) => {
      stopAll();
      setConsentGiven(true);
      setCameraError(null);

      const { stream, error } = await startCameraStream(mode, lowPower || isMobile);
      if (!stream || error) {
        setCameraError(error ?? "Camera unavailable.");
        return;
      }

      streamRef.current = stream;
      const multi = await hasMultipleVideoInputs();
      setCanSwitchCamera(multi);
      const videoEl = videoRef.current;
      if (videoEl) {
        videoEl.srcObject = stream;
        await new Promise<void>((resolve) => {
          const onReady = () => {
            videoEl.removeEventListener("loadedmetadata", onReady);
            resolve();
          };
          if (videoEl.readyState >= 1 && videoEl.videoWidth > 0) {
            resolve();
          } else {
            videoEl.addEventListener("loadedmetadata", onReady);
            window.setTimeout(resolve, 2500);
          }
        });
        await videoEl.play().catch(() => {});
      }
      setCameraActive(true);

      // Start render loop immediately so live camera renders cleanly
      let lastTs = -1;
      let frameCounter = 0;
      let inferCounter = 0;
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

            const inferMinInterval = lowPower || isMobile ? 55 : 16;
            if (poseEnabledRef.current && landmarker && now - lastTs >= inferMinInterval) {
              lastTs = now;
              inferCounter++;
              const landmarks = extractBodyLandmarks(landmarker, video, now);

              if (landmarks && landmarks.confidence >= 0.35) {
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
                  // Run ImageSegmenter every 3rd pose frame on mobile to keep live FPS smooth
                  const seg = segmenterRef.current;
                  segFrameCountRef.current += 1;
                  if (seg && useBodyMaskRef.current && segFrameCountRef.current % 3 === 1) {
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
                              activeMaskRef.current = flipped;
                            }
                          } else {
                            activeMaskRef.current = mc;
                          }
                        }
                        mask.close();
                      }
                    } catch {
                      activeMaskRef.current = null;
                    }
                  }
                  const activeMask = useBodyMaskRef.current ? activeMaskRef.current : null;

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
                    drawBodySkeleton(ctx, landmarks, canvas.width, canvas.height, mirrored);
                  }
                }

                if (debugOpenRef.current) {
                  setDebugTelemetry({
                    confidence: Number(landmarks.confidence.toFixed(2)),
                    ls: `${landmarks.leftShoulder.x.toFixed(2)},${landmarks.leftShoulder.y.toFixed(2)}`,
                    rs: `${landmarks.rightShoulder.x.toFixed(2)},${landmarks.rightShoulder.y.toFixed(2)}`,
                    lh: `${landmarks.leftHip.x.toFixed(2)},${landmarks.leftHip.y.toFixed(2)}`,
                    rh: `${landmarks.rightHip.x.toFixed(2)},${landmarks.rightHip.y.toFixed(2)}`,
                    anchor: upperBoxRef.current
                      ? `${Math.round(upperBoxRef.current.topCx)},${Math.round(upperBoxRef.current.topCy)}`
                      : "—",
                    videoSize: `${video.videoWidth}x${video.videoHeight}`,
                  });
                }
              } else {
                // Hide garment overlay when confidence is low; never place over face
                setLowConfidence(true);
              }
            } else if (!poseEnabledRef.current) {
              setLowConfidence(false);
            }

            frameCounter++;
            if (now - fpsTimer >= 1000) {
              setFps(frameCounter);
              setInferFps(inferCounter);
              frameCounter = 0;
              inferCounter = 0;
              fpsTimer = now;
            }
          }
        }
        rafRef.current = requestAnimationFrame(renderLoop);
      };

      rafRef.current = requestAnimationFrame(renderLoop);

      if (poseEnabledRef.current) {
        await ensurePoseModelLoaded();
      }
    },
    [stopAll, lowPower, isMobile, ensurePoseModelLoaded]
  );

  const tryOnStatus: TryOnStatus = cameraError
    ? "CAMERA_ERROR"
    : !cameraActive
    ? "READY"
    : !poseEnabled
    ? "READY"
    : modelStatus === "LOADING"
    ? "INITIALIZING"
    : modelStatus === "ERROR" || lowConfidence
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

  const handleGenerateAiFit = async () => {
    const video = videoRef.current;
    if (!video || !cameraActive || video.videoWidth === 0) return;

    setAiStatus("PROCESSING");
    setAiError(null);

    try {
      // Capture clean raw person frame (no overlay)
      const snap = document.createElement("canvas");
      snap.width = video.videoWidth;
      snap.height = video.videoHeight;
      const sctx = snap.getContext("2d");
      if (!sctx) throw new Error("Canvas context unavailable.");
      if (facing === "user") {
        sctx.translate(snap.width, 0);
        sctx.scale(-1, 1);
      }
      sctx.drawImage(video, 0, 0, snap.width, snap.height);
      const modelImage = snap.toDataURL("image/jpeg", 0.9);

      const rawGarment =
        primaryProduct.tryOn?.tryOnImageUrl ?? primaryProduct.images.front;
      let garmentImage = rawGarment.startsWith("http")
        ? rawGarment
        : `${window.location.origin}${rawGarment}`;

      // Convert local garment image to data URI in browser to avoid Worker self-fetch issues
      if (!rawGarment.startsWith("data:")) {
        try {
          const gRes = await fetch(garmentImage);
          if (gRes.ok) {
            const gBlob = await gRes.blob();
            garmentImage = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result));
              reader.onerror = () => reject(new Error("Failed to read garment blob"));
              reader.readAsDataURL(gBlob);
            });
          }
        } catch {
          // Fall back to resolved URL handled by env.ASSETS.fetch in Worker
        }
      }

      const startRes = await runAiVirtualTryOn({
        modelImage,
        garmentImage,
        garmentDescription: primaryProduct.name,
        category: mapRegionToFashnCategory(primarySpec.region),
      });

      if (!startRes.id) {
        const errMsg =
          typeof startRes.error === "string"
            ? startRes.error
            : startRes.error?.message ?? "AI try-on request failed.";
        setAiStatus("ERROR");
        setAiError(errMsg);
        return;
      }

      // Poll prediction status (up to ~60s for free ZeroGPU queue)
      for (let i = 0; i < 30; i++) {
        await new Promise((r) => window.setTimeout(r, 2000));
        const poll = await pollAiVirtualTryOn(startRes.id, startRes.provider);
        if (poll.status === "completed" && poll.output?.[0]) {
          setAiResultUrl(poll.output[0]);
          setAiStatus("DONE");
          return;
        }
        if (poll.status === "failed") {
          const msg =
            typeof poll.error === "string"
              ? poll.error
              : poll.error?.message ?? "AI fitting failed.";
          setAiStatus("ERROR");
          setAiError(msg);
          return;
        }
      }

      setAiStatus("ERROR");
      setAiError("AI fitting timed out. Please retry.");
    } catch (err) {
      setAiStatus("ERROR");
      setAiError(err instanceof Error ? err.message : "AI request failed.");
    }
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
              {delegateMode} · {fps} FPS
            </span>
          )}
          <button
            type="button"
            onClick={() => setDebugOpen((d) => !d)}
            className={cn(
              "inline-flex h-10 cursor-pointer items-center border px-2.5 text-[9px] font-semibold uppercase tracking-[0.18em]",
              debugOpen ? "border-bone bg-bone text-obsidian" : "border-industrial/35 text-chrome"
            )}
          >
            DEBUG
          </button>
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
            "relative z-10 h-full w-full object-cover",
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

        {modelStatus === "LOADING" && (
          <div className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center">
            <span className="border border-chrome/40 bg-obsidian/90 px-4 py-2 text-[10px] uppercase tracking-[0.24em] text-bone">
              LOADING MEDIAPIPE POSE MODEL...
            </span>
          </div>
        )}

        {modelStatus === "ERROR" && modelError && (
          <div className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center px-4">
            <span className="border border-burgundy bg-obsidian/95 px-4 py-2 text-center text-[10px] uppercase tracking-[0.16em] text-bone">
              POSE MODEL ERROR: {modelError}
            </span>
          </div>
        )}

        {cameraActive && !poseEnabled && (
          <div className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center px-4">
            <span className="border border-industrial/50 bg-obsidian/90 px-4 py-2 text-center text-[10px] uppercase tracking-[0.2em] text-chrome">
              POSE DETECTION DISABLED — ENABLE &quot;POSE&quot; BELOW
            </span>
          </div>
        )}

        {cameraActive && poseEnabled && lowConfidence && modelStatus === "READY" && (
          <div className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center px-4">
            <span className="border border-burgundy/60 bg-obsidian/90 px-4 py-2 text-center text-[10px] uppercase tracking-[0.2em] text-bone">
              STEP BACK SO YOUR SHOULDERS & HIPS ARE VISIBLE
            </span>
          </div>
        )}

        {cameraError && (
          <div className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center px-4">
            <span className="border border-burgundy bg-obsidian/95 px-4 py-2 text-center text-[10px] uppercase tracking-[0.18em] text-bone">
              {cameraError}
            </span>
          </div>
        )}

        {debugOpen && (
          <div className="pointer-events-none absolute left-3 top-14 z-20 max-w-xs space-y-1 border border-chrome/40 bg-obsidian/90 p-3 text-[9px] uppercase tracking-[0.14em] text-chrome backdrop-blur-sm">
            <p>CAMERA: <span className="text-bone">{cameraActive ? "ACTIVE" : cameraError ? "ERROR" : "IDLE"}</span> ({debugTelemetry.videoSize})</p>
            <p>MODEL: <span className="text-bone">{modelStatus}</span> ({delegateMode})</p>
            {modelError && <p className="text-burgundy-hover">ERR: {modelError}</p>}
            <p>POSE: <span className="text-bone">{poseEnabled ? (lowConfidence ? "LOST" : "TRACKING") : "DISABLED"}</span> · CONF {debugTelemetry.confidence}</p>
            <p>SHOULDERS: <span className="text-bone">L({debugTelemetry.ls}) R({debugTelemetry.rs})</span></p>
            <p>HIPS: <span className="text-bone">L({debugTelemetry.lh}) R({debugTelemetry.rh})</span></p>
            <p>GARMENT: <span className="text-bone">{garmentStatus}</span> · ANCHOR {debugTelemetry.anchor}</p>
            <p>FPS: <span className="text-bone">RENDER {fps} / POSE {inferFps}</span></p>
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
                  checked={poseEnabled}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setPoseEnabled(next);
                    if (next && cameraActive && !landmarkerRef.current) {
                      void ensurePoseModelLoaded();
                    }
                  }}
                />
                <span>POSE</span>
              </label>
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={showSkeleton}
                  onChange={(e) => setShowSkeleton(e.target.checked)}
                />
                <span>SKELETON</span>
              </label>
            </div>

            <div className="flex flex-1 items-center justify-end gap-2">
              {cameraActive && (
                <>
                  <button
                    type="button"
                    disabled={aiStatus === "PROCESSING"}
                    onClick={() => void handleGenerateAiFit()}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 border border-burgundy bg-burgundy/90 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-bone hover:bg-burgundy disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {aiStatus === "PROCESSING" ? "AI FITTING..." : "AI PHOTO FIT"}
                  </button>
                  <button
                    type="button"
                    onClick={handleCapturePreview}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 border border-chrome/50 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-bone hover:border-bone"
                  >
                    CAPTURE
                  </button>
                </>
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

      {/* AI Photorealistic Try-On Result / Status Modal */}
      {(aiStatus === "PROCESSING" || aiStatus === "DONE" || aiStatus === "ERROR") && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-obsidian/90 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg border border-chrome/40 bg-obsidian p-5 text-bone">
            <button
              type="button"
              aria-label="Close AI result"
              onClick={() => {
                setAiStatus("IDLE");
                setAiError(null);
              }}
              className="absolute right-3 top-3 inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-industrial/40 text-chrome hover:text-bone"
            >
              <X className="h-4 w-4" />
            </button>

            <p className="text-[9px] font-semibold uppercase tracking-[0.26em] text-chrome">
              PURASK AI VIRTUAL TRY-ON (FREE IDM-VTON)
            </p>
            <h3 className="mt-1 font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase">
              {primaryProduct.name}
            </h3>

            {aiStatus === "PROCESSING" && (
              <div className="my-10 space-y-3 text-center">
                <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-chrome border-t-transparent" />
                <p className="text-xs uppercase tracking-[0.2em] text-chrome">
                  GENERATING PHOTOREALISTIC FIT (~10–15s)...
                </p>
              </div>
            )}

            {aiStatus === "ERROR" && aiError && (
              <div className="my-6 space-y-3 border border-burgundy/60 bg-graphite/50 p-4 text-xs leading-relaxed text-chrome">
                <p className="font-semibold uppercase text-bone">AI FITTING UNAVAILABLE</p>
                <p>{aiError}</p>
              </div>
            )}

            {aiStatus === "DONE" && aiResultUrl && (
              <div className="mt-4 space-y-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={aiResultUrl}
                  alt={`AI Virtual Try-On: ${primaryProduct.name}`}
                  className="max-h-[60svh] w-full border border-industrial/30 object-contain"
                />
                <div className="flex gap-2">
                  <a
                    href={aiResultUrl}
                    download={`purask-ai-fit-${primaryProduct.code}.png`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center border border-chrome/50 text-[10px] font-semibold uppercase tracking-[0.2em] text-bone hover:border-bone"
                  >
                    SAVE IMAGE
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(primaryProduct, activeColor.name, activeColor.hex, size, 1);
                      setAiStatus("IDLE");
                    }}
                    className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center bg-bone text-[10px] font-bold uppercase tracking-[0.2em] text-obsidian hover:bg-chrome"
                  >
                    ADD TO BAG
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
