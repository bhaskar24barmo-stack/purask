"use client";

import { useCallback, useRef, useState } from "react";
import { Download, Loader2, Sparkles, Trash2, Upload } from "lucide-react";
import {
  buildSegmentationMasks,
  drawMulticlassForegroundOcclusion,
  drawGarmentWarpedOnBody,
  loadTransparentGarmentSprite,
} from "./GarmentCanvasEngine";
import {
  extractBodyLandmarksFromImage,
  initImageBodyTracking,
} from "@/services/poseTrackingService";
import {
  mapRegionToFashnCategory,
  runAiVirtualTryOn,
  type TryOnRegion,
} from "@/services/tryOnProvider";

export const VISITOR_PHOTO_STORAGE_KEY = "purask_visitor_photo_v1";

interface PhotoTryOnStudioProps {
  garmentName: string;
  garmentCategory: string;
  garmentImage: string;
  garmentCutout?: string;
  region: TryOnRegion;
}

function resizePhotoToDataUrl(file: File, maxDim = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.88));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function PhotoTryOnStudio({
  garmentName,
  garmentCategory,
  garmentImage,
  garmentCutout,
  region,
}: PhotoTryOnStudioProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [visitorPhoto, setVisitorPhoto] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(VISITOR_PHOTO_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [localFitUrl, setLocalFitUrl] = useState<string | null>(null);
  const [aiResultUrl, setAiResultUrl] = useState<string | null>(null);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  const runInstantLocalFit = useCallback(
    async (photoDataUrl: string): Promise<string | null> => {
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error("Failed to decode visitor photo."));
          el.src = photoDataUrl;
        });

        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || 720;
        canvas.height = img.naturalHeight || 960;
        const ctx = canvas.getContext("2d");
        if (!ctx) return null;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const [{ landmarker, segmenter, segmenterIsMulticlass }, sprite] =
          await Promise.all([
            initImageBodyTracking(),
            loadTransparentGarmentSprite(garmentCutout || garmentImage),
          ]);

        const landmarks = extractBodyLandmarksFromImage(landmarker, img);
        if (!landmarks) {
          setStatusText("Could not detect full body pose in photo; try a front-facing photo.");
          return null;
        }

        let bodyMask: HTMLCanvasElement | null = null;
        let skinHairMask: HTMLCanvasElement | null = null;
        if (segmenter) {
          const seg = segmenter.segment(img);
          if (seg.categoryMask) {
            const raw = seg.categoryMask.getAsUint8Array();
            const masks = buildSegmentationMasks(
              new Uint8Array(raw),
              seg.categoryMask.width,
              seg.categoryMask.height,
              segmenterIsMulticlass,
              false
            );
            bodyMask = masks.bodyMask;
            skinHairMask = masks.skinHairMask;
            seg.close();
          }
        }

        drawGarmentWarpedOnBody(
          ctx,
          sprite,
          landmarks,
          region,
          canvas.width,
          canvas.height,
          false,
          1.0,
          null,
          bodyMask
        );

        if (skinHairMask) {
          drawMulticlassForegroundOcclusion(
            ctx,
            img,
            skinHairMask,
            canvas.width,
            canvas.height,
            false
          );
        }

        const out = canvas.toDataURL("image/jpeg", 0.92);
        setLocalFitUrl(out);
        return out;
      } catch {
        return null;
      }
    },
    [garmentCutout, garmentImage, region]
  );

  const handleGenerate = useCallback(
    async (photoOverride?: string) => {
      const photo = photoOverride ?? visitorPhoto;
      if (!photo) return;
      setGenerating(true);
      setStatusText("FITTING GARMENT TO YOUR PHOTO...");

      await runInstantLocalFit(photo);
      setStatusText("GENERATING PHOTOREALISTIC AI TRY-ON...");

      try {
        const res = await runAiVirtualTryOn({
          modelImage: photo,
          garmentImage,
          garmentDescription: `${garmentName} (${garmentCategory})`,
          category: mapRegionToFashnCategory(region),
        });
        if (res.status === "completed" && res.output?.[0]) {
          setAiResultUrl(res.output[0]);
          setStatusText(`AI GENERATED VIA ${res.provider?.toUpperCase() ?? "VTON"}`);
        } else {
          setStatusText(
            typeof res.error === "string"
              ? res.error
              : "AI GPU queue busy — showing instant MediaPipe studio fit."
          );
        }
      } catch {
        setStatusText("AI endpoint unreachable — showing instant MediaPipe studio fit.");
      } finally {
        setGenerating(false);
      }
    },
    [visitorPhoto, runInstantLocalFit, garmentImage, garmentName, garmentCategory, region]
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizePhotoToDataUrl(file);
      try {
        window.localStorage.setItem(VISITOR_PHOTO_STORAGE_KEY, dataUrl);
      } catch {
        // Ignore quota exceeded
      }
      setVisitorPhoto(dataUrl);
      void handleGenerate(dataUrl);
    } catch {
      setStatusText("Could not read uploaded photo.");
    }
  };

  const handleClearPhoto = () => {
    try {
      window.localStorage.removeItem(VISITOR_PHOTO_STORAGE_KEY);
    } catch {
      // Ignore
    }
    setVisitorPhoto(null);
    setLocalFitUrl(null);
    setAiResultUrl(null);
    setStatusText(null);
  };

  const displayUrl = aiResultUrl || localFitUrl || visitorPhoto;

  return (
    <div className="border border-industrial/30 bg-obsidian/90 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-bone">
            UPLOAD PHOTO ONCE // AI TRY-ON
          </p>
          <p className="text-[10px] text-chrome">
            Saved locally for this browser so you can test every dress &amp; garment.
          </p>
        </div>
        {visitorPhoto && (
          <button
            type="button"
            onClick={handleClearPhoto}
            className="inline-flex cursor-pointer items-center gap-1 border border-industrial/35 px-2.5 py-1.5 text-[9px] uppercase tracking-[0.18em] text-chrome hover:border-burgundy hover:text-bone"
          >
            <Trash2 className="h-3 w-3" /> CLEAR
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => void handleFileChange(e)}
        className="hidden"
      />

      {!visitorPhoto ? (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex min-h-[120px] w-full cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-industrial/50 bg-graphite/40 p-4 text-center hover:border-bone"
        >
          <Upload className="h-5 w-5 text-chrome" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-bone">
            UPLOAD YOUR FULL / HALF BODY PHOTO ONCE
          </span>
          <span className="text-[9px] uppercase tracking-[0.16em] text-industrial">
            JPG / PNG / WEBP — STAYS SAVED ACROSS ALL 50 GARMENTS
          </span>
        </button>
      ) : (
        <div className="space-y-3">
          <div className="relative aspect-[3/4] max-h-[340px] w-full overflow-hidden border border-industrial/30 bg-graphite/50">
            {displayUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={displayUrl}
                alt={`Try-on preview for ${garmentName}`}
                className="h-full w-full object-contain"
              />
            )}
            {generating && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-obsidian/70 backdrop-blur-xs">
                <Loader2 className="h-6 w-6 animate-spin text-bone" />
                <span className="px-3 text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-bone">
                  {statusText || "GENERATING..."}
                </span>
              </div>
            )}
          </div>

          {statusText && !generating && (
            <p className="text-[10px] uppercase tracking-[0.16em] text-chrome">
              {statusText}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={generating}
              onClick={() => void handleGenerate()}
              className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 bg-bone px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-obsidian hover:bg-chrome disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {aiResultUrl ? "REGENERATE ON MY PHOTO" : "GENERATE ON MY PHOTO"}
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[40px] cursor-pointer items-center justify-center border border-industrial/40 px-3 text-[10px] uppercase tracking-[0.18em] text-chrome hover:border-bone hover:text-bone"
            >
              CHANGE PHOTO
            </button>
            {(aiResultUrl || localFitUrl) && (
              <a
                href={aiResultUrl || localFitUrl || "#"}
                download={`purask-photo-tryon-${garmentName.toLowerCase().replace(/\s+/g, "-")}.jpg`}
                className="inline-flex min-h-[40px] cursor-pointer items-center justify-center border border-industrial/40 px-3 text-[10px] uppercase tracking-[0.18em] text-bone hover:border-bone"
              >
                <Download className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
