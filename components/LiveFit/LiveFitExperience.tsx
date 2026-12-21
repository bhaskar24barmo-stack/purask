"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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
  extractHandLandmarks,
  initBodyTracking,
} from "@/services/poseTrackingService";
import type { NormalizedLandmark } from "@mediapipe/tasks-vision";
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
  buildSegmentationMasks,
  drawBodySkeleton,
  drawForegroundHandsAndArms,
  drawGarmentCentered,
  drawGarmentWarpedOnBody,
  drawMulticlassForegroundOcclusion,
  loadTransparentGarmentSprite,
  type SmoothedBodyQuad,
} from "./GarmentCanvasEngine";
import { LiveFitGlbViewer } from "./LiveFitGlbViewer";
import { PhotoTryOnStudio } from "./PhotoTryOnStudio";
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

interface ArchiveTryOnProduct {
  id: string;
  name: string;
  category: string;
  template: string;
  model: string;
  image?: string;
  cutoutImage?: string;
  baseColor: string;
}

function mapArchiveCategory(cat: string): PuraskProduct["category"] {
  if (cat === "dress") return "Co-ord Sets & Tracksuits";
  if (cat === "bottom" || cat === "skirt") return "Baggy Jeans";
  if (cat === "outerwear") return "Streetwear Jackets";
  return "Oversized T-shirts";
}

export function LiveFitExperience() {
  const router = useRouter();
  const params = useSearchParams();
  const { products: storeProducts, addToCart, lowPower, isMobile } = useUniverse();
  const [archiveProducts, setArchiveProducts] = useState<PuraskProduct[]>([]);

  const products = useMemo(() => {
    const existingIds = new Set(storeProducts.map((p) => p.id));
    return [...storeProducts, ...archiveProducts.filter((p) => !existingIds.has(p.id))];
  }, [storeProducts, archiveProducts]);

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

  const initialId = params.get("archiveId") || params.get("id");
  const initialColorParam = params.get("color");
  const initialSizeParam = params.get("size") as SizeCode | null;
  const initialProduct =
    products.find((p) => p.id === initialId) ??
    products.find((p) => p.id === "obsidian-cargo-shell") ??
    upperProducts[0] ??
    products[0];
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

  useEffect(() => {
    let cancelled = false;
    fetch("/tryon/products.json")
      .then((r) => r.json())
      .then((data: { products?: ArchiveTryOnProduct[] }) => {
        if (cancelled || !data.products) return;
        const mapped: PuraskProduct[] = data.products.map((item) => ({
          id: item.id,
          code: item.id.toUpperCase(),
          name: item.name,
          category: mapArchiveCategory(item.category),
          gender: item.category === "dress" || item.category === "skirt" ? "women" : "unisex",
          collection: "50 ARCHIVE",
          priceInr: 2499,
          description: `${item.name} (${item.category})`,
          fabric: "Heavyweight Streetwear Cotton",
          fabricNote: "Archive Garment Specification",
          fit: "Standard / Archive Fit",
          sizes: ["S", "M", "L", "XL"],
          colors: [{ name: "Archive", hex: item.baseColor || "#141414" }],
          priceDisplay: "₹2,499",
          availability: "PROTOTYPE / DEMO",
          stock: 10,
          stockDemo: 10,
          isPrototype: true,
          bestseller: false,
          newArrival: false,
          silhouette: item.category === "outerwear" ? "hoodie" : "tee",
          images: {
            main: item.image ?? `/tryon/photos/${item.id}.jpg`,
            front: item.image ?? `/tryon/photos/${item.id}.jpg`,
            back: item.image ?? `/tryon/photos/${item.id}.jpg`,
            detail: item.image ?? `/tryon/photos/${item.id}.jpg`,
            lifestyle: item.image ?? `/tryon/photos/${item.id}.jpg`,
          },
          tryOn: {
            tryOnImageUrl: item.cutoutImage ?? `/tryon/cutouts/${item.id}.png`,
            tryOnModelUrl: `/tryon/models/${item.id}.glb`,
          },
        }));
        setArchiveProducts(mapped);
        const targetId = params.get("archiveId") || params.get("id");
        if (targetId) {
          const found = mapped.find((p) => p.id === targetId);
          if (found) {
            const reg = getCategoryTryOnSpec(found.category).region;
            if (reg === "full-body") {
              setFullBodyId(found.id);
            } else if (reg === "lower-body") {
              setFullBodyId("");
              setLowerId(found.id);
            } else {
              setFullBodyId("");
              setUpperId(found.id);
            }
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [params]);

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
  const [renderMode, setRenderMode] = useState<"warp" | "3d" | "photo">("warp");
  const [fitTransform, setFitTransform] = useState<SmoothedFitTransform>(createInitialFitState);
  const [sizeAssistOpen, setSizeAssistOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mobileControlsExpanded, setMobileControlsExpanded] = useState(true);
  const [aiFitLoading, setAiFitLoading] = useState(false);
  const [aiFitFeedback, setAiFitFeedback] = useState<{
    recommendedSize: string;
    fitScaleSuggestion: number;
    fitNote: string;
    stylingTip: string;
    provider?: string;
  } | null>(null);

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
  const [trackedLandmarks, setTrackedLandmarks] = useState<ReturnType<typeof extractBodyLandmarks>>(null);
  const [poseLatencyMs, setPoseLatencyMs] = useState(0);
  const [garmentMaskStatus, setGarmentMaskStatus] = useState<"SILHOUETTE" | "BODY_MASK">("SILHOUETTE");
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
  const handLandmarkerRef = useRef<Awaited<ReturnType<typeof initBodyTracking>>["handLandmarker"] | null>(null);
  const segmenterRef = useRef<Awaited<ReturnType<typeof initBodyTracking>>["segmenter"] | null>(null);
  const segmenterIsMulticlassRef = useRef(false);
  const lastLandmarksRef = useRef<ReturnType<typeof extractBodyLandmarks>>(null);
  const lastHandsRef = useRef<NormalizedLandmark[][]>([]);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeMaskRef = useRef<HTMLCanvasElement | null>(null);
  const skinHairMaskRef = useRef<HTMLCanvasElement | null>(null);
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
      void loadTransparentGarmentSprite(activeLower.tryOn?.tryOnImageUrl ?? activeLower.images.front)
        .then((sprite) => {
          if (!cancelled) {
            lowerSpriteRef.current = sprite;
            setGarmentStatus("READY");
          }
        })
        .catch(() => {
          if (!cancelled) setGarmentStatus("ERROR");
        });
    } else {
      lowerSpriteRef.current = null;
    }

    if (activeFullBody) {
      loadTransparentGarmentSprite(activeFullBody.tryOn?.tryOnImageUrl ?? activeFullBody.images.front)
        .then((sprite) => {
          if (!cancelled) {
            fullBodySpriteRef.current = sprite;
            setGarmentStatus("READY");
          }
        })
        .catch(() => {
          if (!cancelled) {
            fullBodySpriteRef.current = null;
            setGarmentStatus("ERROR");
          }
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
      const {
        landmarker,
        handLandmarker,
        segmenter,
        segmenterIsMulticlass,
        delegate,
      } = await initBodyTracking();
      landmarkerRef.current = landmarker;
      handLandmarkerRef.current = handLandmarker;
      segmenterRef.current = segmenter;
      segmenterIsMulticlassRef.current = segmenterIsMulticlass;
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
              const t0 = performance.now();
              const detected = extractBodyLandmarks(landmarker, video, now);
              if (debugOpenRef.current) {
                setPoseLatencyMs(Math.round(performance.now() - t0));
                setGarmentMaskStatus(useBodyMaskRef.current ? "BODY_MASK" : "SILHOUETTE");
              }

              if (detected && detected.confidence >= 0.3) {
                lastLandmarksRef.current = detected;
                setLowConfidence(false);

                // Run ImageSegmenter every 3rd pose frame on mobile
                const seg = segmenterRef.current;
                segFrameCountRef.current += 1;
                if (seg && useBodyMaskRef.current && segFrameCountRef.current % 6 === 1) {
                  try {
                    const segRes = seg.segmentForVideo(video, now);
                    const mask = segRes.categoryMask;
                    if (mask) {
                      const mw = mask.width;
                      const mh = mask.height;
                      const mData = mask.getAsUint8Array();
                      if (segmenterIsMulticlassRef.current) {
                        const { bodyMask, skinHairMask } = buildSegmentationMasks(
                          new Uint8Array(mData),
                          mw,
                          mh,
                          true,
                          mirrored
                        );
                        activeMaskRef.current = bodyMask;
                        skinHairMaskRef.current = skinHairMask;
                      } else {
                        const chestX = Math.min(mw - 1, Math.max(0, Math.round(((detected.leftShoulder.x + detected.rightShoulder.x) * 0.5) * mw)));
                        const chestY = Math.min(mh - 1, Math.max(0, Math.round(((detected.leftShoulder.y + detected.rightShoulder.y) * 0.5) * mh)));
                        const personClass = mData[chestY * mw + chestX];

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
                          let personPixels = 0;
                          for (let p = 0; p < mData.length; p++) {
                            const isPerson = mData[p] === personClass;
                            if (isPerson) personPixels++;
                            const o = p * 4;
                            out[o] = 255;
                            out[o + 1] = 255;
                            out[o + 2] = 255;
                            out[o + 3] = isPerson ? 255 : 0;
                          }
                          if (personPixels < mData.length * 0.04) {
                            activeMaskRef.current = null;
                          } else {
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
                        }
                      }
                      mask.close();
                    }
                  } catch {
                    activeMaskRef.current = null;
                    skinHairMaskRef.current = null;
                  }
                }

                // Run HandLandmarker every 2nd pose frame
                const handLm = handLandmarkerRef.current;
                if (handLm && segFrameCountRef.current % 4 === 1) {
                  try {
                    lastHandsRef.current = extractHandLandmarks(handLm, video, now);
                  } catch {
                    lastHandsRef.current = [];
                  }
                }
              } else {
                lastLandmarksRef.current = null;
                setLowConfidence(true);
              }
            } else if (!poseEnabledRef.current) {
              lastLandmarksRef.current = null;
              setLowConfidence(false);
            }

            // Render garment on EVERY animation frame using the latest tracked landmarks
            const landmarks = lastLandmarksRef.current;
            if (poseEnabledRef.current && landmarks) {
              fitRef.current = computeSmoothedFit(
                fitRef.current,
                landmarks,
                mirrored,
                totalScale
              );
              if (renderModeRef.current === "3d") {
                setTrackedLandmarks(landmarks);
              } else {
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

                if (skinHairMaskRef.current && useBodyMaskRef.current) {
                  drawMulticlassForegroundOcclusion(
                    ctx,
                    video,
                    skinHairMaskRef.current,
                    canvas.width,
                    canvas.height,
                    mirrored
                  );
                }

                drawForegroundHandsAndArms(
                  ctx,
                  video,
                  landmarks,
                  lastHandsRef.current,
                  canvas.width,
                  canvas.height,
                  mirrored,
                  activeMask
                );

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
            } else if (renderModeRef.current === "warp") {
              // Keep clothes visible on screen as a centered alignment preview until pose locks
              ctx.save();
              ctx.globalAlpha = 0.78;
              if (fullBodySpriteRef.current) {
                drawGarmentCentered(ctx, fullBodySpriteRef.current, "full-body", canvas.width, canvas.height, totalScale);
              } else {
                if (lowerSpriteRef.current) {
                  drawGarmentCentered(ctx, lowerSpriteRef.current, "lower-body", canvas.width, canvas.height, totalScale);
                }
                if (upperSpriteRef.current) {
                  drawGarmentCentered(ctx, upperSpriteRef.current, "upper-body", canvas.width, canvas.height, totalScale);
                }
              }
              ctx.restore();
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

  const handleResetFitting = () => {
    setScaleAdjust(1.0);
    setAiFitFeedback(null);
    upperBoxRef.current = null;
    lowerBoxRef.current = null;
    fullBodyBoxRef.current = null;
  };

  const handleAiFitCheck = async () => {
    setAiFitLoading(true);
    try {
      let frameDataUrl: string | undefined;
      const canvas = canvasRef.current;
      if (cameraActive && canvas && canvas.width > 0) {
        const snap = document.createElement("canvas");
        const scale = Math.min(1, 480 / Math.max(canvas.width, canvas.height));
        snap.width = Math.max(1, Math.round(canvas.width * scale));
        snap.height = Math.max(1, Math.round(canvas.height * scale));
        const sctx = snap.getContext("2d");
        if (sctx) {
          sctx.drawImage(canvas, 0, 0, snap.width, snap.height);
          frameDataUrl = snap.toDataURL("image/jpeg", 0.72);
        }
      }

      const res = await fetch("/api/live-fit-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          frameDataUrl,
          garmentName: primaryProduct.name,
          garmentCategory: primaryProduct.category,
          currentSize: size,
          confidence: lastLandmarksRef.current?.confidence ?? 0,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          recommendedSize?: string;
          fitScaleSuggestion?: number;
          fitNote?: string;
          stylingTip?: string;
          provider?: string;
        };
        const nextScale = Math.min(1.2, Math.max(0.85, Number(data.fitScaleSuggestion) || 1.0));
        setScaleAdjust(Number(nextScale.toFixed(2)));
        setAiFitFeedback({
          recommendedSize: data.recommendedSize || size,
          fitScaleSuggestion: nextScale,
          fitNote: data.fitNote || "Fit aligned to tracked frame.",
          stylingTip: data.stylingTip || "",
          provider: data.provider,
        });
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setAiFitLoading(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[70] flex flex-col bg-obsidian text-bone"
    >
      {/* TOP BAR */}
      <header
        className="relative z-20 flex flex-wrap items-center justify-between gap-2 border-b border-industrial/25 bg-obsidian/95 px-3 py-2.5 sm:flex-nowrap sm:px-4 sm:py-3"
        style={{ paddingTop: "max(0.65rem, env(safe-area-inset-top))" }}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="truncate text-[9px] uppercase tracking-[0.2em] text-chrome">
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
            (!cameraActive || renderMode === "photo") && "hidden"
          )}
        />

        {cameraActive && renderMode === "3d" && (
          <LiveFitGlbViewer
            modelUrl={
              primaryProduct.tryOn?.tryOnModelUrl ??
              `/tryon/models/${primaryProduct.id.includes("-") ? "hoodie_classic" : primaryProduct.id}.glb`
            }
            preparedUrl={
              primaryProduct.collection === "50 ARCHIVE"
                ? `/tryon/prepared/${primaryProduct.id}.json`
                : undefined
            }
            cutoutUrl={primaryProduct.tryOn?.tryOnImageUrl ?? primaryProduct.images.front}
            baseColor={activeColor?.hex ?? "#141414"}
            size={size}
            scaleAdjust={scaleAdjust}
            landmarks={trackedLandmarks}
            mirrored={facing === "user"}
          />
        )}

        {renderMode === "photo" && (
          <div className="relative z-30 flex h-full items-center justify-center overflow-y-auto bg-obsidian/95 p-4">
            <div className="w-full max-w-md">
              <PhotoTryOnStudio
                key={primaryProduct.id}
                garmentName={primaryProduct.name}
                garmentCategory={primaryProduct.category}
                garmentImage={primaryProduct.images.front}
                garmentCutout={primaryProduct.tryOn?.tryOnImageUrl}
                region={primarySpec.region}
              />
            </div>
          </div>
        )}

        {!cameraActive && renderMode !== "photo" && (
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
          <div className="pointer-events-auto absolute left-3 top-14 z-30 max-w-xs space-y-1.5 border border-chrome/40 bg-obsidian/92 p-3 text-[9px] uppercase tracking-[0.14em] text-chrome backdrop-blur-md">
            <p className="font-bold text-bone">DIAGNOSTIC HUD</p>
            <p>CAMERA: <span className="text-bone">{cameraActive ? "ACTIVE" : cameraError ? "ERROR" : "IDLE"}</span> ({debugTelemetry.videoSize})</p>
            <p>MODEL: <span className="text-bone">{modelStatus}</span> ({delegateMode}) · {poseLatencyMs}ms</p>
            {modelError && <p className="text-burgundy-hover">ERR: {modelError}</p>}
            <p>POSE: <span className="text-bone">{poseEnabled ? (lowConfidence ? "LOST" : "TRACKING") : "DISABLED"}</span> · CONF {debugTelemetry.confidence}</p>
            <p>OCCLUSION: <span className="text-bone">HEAD/NECK + HANDS/ARMS</span></p>
            <p>GARMENT: <span className="text-bone">{garmentStatus}</span> · MASK: <span className="text-bone">{garmentMaskStatus}</span></p>
            <p>SHOULDERS: <span className="text-bone">L({debugTelemetry.ls}) R({debugTelemetry.rs})</span></p>
            <p>HIPS: <span className="text-bone">L({debugTelemetry.lh}) R({debugTelemetry.rh})</span></p>
            <p>FPS: <span className="text-bone">RENDER {fps} / POSE {inferFps}</span></p>

            {/* Developer Visualization Toggles moved cleanly into DEBUG */}
            <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-industrial/30 pt-2">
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
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={useBodyMask}
                  onChange={(e) => setUseBodyMask(e.target.checked)}
                />
                <span>BODY MASK</span>
              </label>
              <button
                type="button"
                onClick={() => setRenderMode((m) => (m === "warp" ? "3d" : "warp"))}
                className="cursor-pointer border border-chrome/40 px-1.5 py-0.5 text-[8px] font-semibold text-bone"
              >
                {renderMode === "warp" ? "MODE: 2D" : "MODE: 3D"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM MIX & MATCH + CONTROLS */}
      <footer
        className="relative z-20 border-t border-industrial/25 bg-obsidian/95 px-3 py-3"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto max-w-5xl space-y-2.5">
          {aiFitFeedback && (
            <div className="flex flex-wrap items-center justify-between gap-2 border border-chrome/40 bg-graphite/90 px-3 py-2 text-[10px]">
              <div className="space-y-0.5">
                <p className="font-bold uppercase tracking-[0.18em] text-bone">
                  AI FIT ({aiFitFeedback.provider?.toUpperCase() || "AI"}) // REC SIZE:{" "}
                  {aiFitFeedback.recommendedSize} · SCALE {aiFitFeedback.fitScaleSuggestion.toFixed(2)}×
                </p>
                <p className="text-chrome">
                  {aiFitFeedback.fitNote} {aiFitFeedback.stylingTip}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {["S", "M", "L", "XL"].includes(aiFitFeedback.recommendedSize) && (
                  <button
                    type="button"
                    onClick={() => setSize(aiFitFeedback.recommendedSize as SizeCode)}
                    className="cursor-pointer border border-bone bg-bone px-2 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-obsidian"
                  >
                    APPLY {aiFitFeedback.recommendedSize}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAiFitFeedback(null)}
                  className="cursor-pointer border border-industrial/40 px-2 py-1 text-[9px] uppercase text-chrome"
                >
                  DISMISS
                </button>
              </div>
            </div>
          )}
          {/* Mobile-collapsible Mix & Match Outfit Row (Top + Bottom OR Full-Body Set) */}
          <div className="flex items-center justify-between sm:hidden">
            <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-chrome">
              {primaryProduct.name}
            </span>
            <button
              type="button"
              onClick={() => setMobileControlsExpanded((v) => !v)}
              className="cursor-pointer border border-industrial/40 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-bone"
            >
              {mobileControlsExpanded ? "HIDE OUTFIT ▾" : "CHANGE OUTFIT ▴"}
            </button>
          </div>
          <div
            className={cn(
              "grid grid-cols-1 gap-2 sm:grid-cols-3",
              !mobileControlsExpanded && "hidden sm:grid"
            )}
          >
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
              <button
                type="button"
                disabled={aiFitLoading}
                onClick={() => void handleAiFitCheck()}
                className="inline-flex h-8 cursor-pointer items-center gap-1 border border-bone/60 bg-graphite px-2.5 text-[9px] font-bold uppercase tracking-[0.16em] text-bone hover:bg-bone hover:text-obsidian disabled:opacity-50"
              >
                <Sparkles className="h-3 w-3" />
                {aiFitLoading ? "ANALYZING..." : "AI FIT CHECK"}
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: "warp", label: "2D AR" },
                  { id: "3d", label: "3D VR" },
                  { id: "photo", label: "PHOTO AI" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setRenderMode(m.id);
                    if (m.id === "photo") setConsentGiven(true);
                  }}
                  className={cn(
                    "h-8 cursor-pointer border px-2.5 text-[9px] font-bold uppercase tracking-[0.16em]",
                    renderMode === m.id
                      ? "border-bone bg-bone text-obsidian"
                      : "border-industrial/40 text-chrome hover:border-bone"
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-[9px] uppercase tracking-[0.16em] text-chrome">
              <label className="flex items-center gap-1">
                <span>FIT SCALE</span>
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
            </div>

            <div className="flex flex-1 items-center justify-end gap-2">
              {cameraActive && (
                <>
                  <button
                    type="button"
                    onClick={handleResetFitting}
                    className="inline-flex min-h-[40px] cursor-pointer items-center border border-industrial/40 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-chrome hover:border-bone hover:text-bone"
                  >
                    RESET FIT
                  </button>
                  <button
                    type="button"
                    onClick={handleCapturePreview}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 border border-chrome/50 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-bone hover:border-bone"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> CAPTURE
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
    </div>
  );
}
