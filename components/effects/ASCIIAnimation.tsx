"use client";

import { useEffect, useRef, useState } from "react";
import { useUniverse } from "@/lib/universe-store";

const ASCII_RAMP = " .:-=+*#%@";

const CAMPAIGN_FRAMES = [
  "/catalog/campaign-neon-void.jpg",
  "/catalog/cat-dark-luxury.jpg",
  "/catalog/cat-techwear.jpg",
  "/catalog/campaign-portal-back.jpg",
  "/catalog/cat-campaign-group.jpg",
];

export function ASCIIAnimation() {
  const { isMobile, lowPower, reducedMotion } = useUniverse();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"ascii" | "original">("ascii");
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;
    const id = window.setInterval(() => {
      setFrameIdx((i) => (i + 1) % CAMPAIGN_FRAMES.length);
    }, 1800);
    return () => window.clearInterval(id);
  }, [reducedMotion]);

  useEffect(() => {
    if (mode !== "ascii") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = CAMPAIGN_FRAMES[frameIdx];

    img.onload = () => {
      if (cancelled) return;
      const cols = isMobile || lowPower ? 72 : 110;
      const rows = Math.round(cols * 0.48);

      const sampler = document.createElement("canvas");
      sampler.width = cols;
      sampler.height = rows;
      const sctx = sampler.getContext("2d");
      if (!sctx) return;
      sctx.drawImage(img, 0, 0, cols, rows);
      const data = sctx.getImageData(0, 0, cols, rows).data;

      const cellW = 8;
      const cellH = 14;
      canvas.width = cols * cellW;
      canvas.height = rows * cellH;

      ctx.fillStyle = "#080808";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = "bold 12px monospace";
      ctx.textBaseline = "top";

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = (y * cols + x) * 4;
          const lum = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
          const charIdx = Math.min(
            ASCII_RAMP.length - 1,
            Math.floor(lum * (ASCII_RAMP.length - 1))
          );
          const ch = ASCII_RAMP[charIdx];
          if (ch === " ") continue;
          const shade = Math.round(110 + lum * 145);
          ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
          ctx.fillText(ch, x * cellW, y * cellH);
        }
      }
    };

    return () => {
      cancelled = true;
    };
  }, [frameIdx, mode, isMobile, lowPower]);

  return (
    <div className="relative overflow-hidden border border-industrial/30 bg-obsidian">
      <div className="flex items-center justify-between border-b border-industrial/25 px-4 py-2.5 text-[10px] uppercase tracking-[0.22em]">
        <span className="text-chrome">
          PURASK FILM REEL // FRAME 0{frameIdx + 1}
        </span>
        <button
          type="button"
          onClick={() => setMode((m) => (m === "ascii" ? "original" : "ascii"))}
          className="cursor-pointer border border-chrome/50 px-3 py-1 font-semibold text-bone hover:border-bone"
        >
          {mode === "ascii" ? "VIEW ORIGINAL" : "VIEW ASCII"}
        </button>
      </div>

      <div className="relative flex h-[380px] w-full items-center justify-center bg-obsidian sm:h-[460px]">
        {mode === "ascii" ? (
          <canvas
            ref={canvasRef}
            className="h-full w-full object-contain"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={CAMPAIGN_FRAMES[frameIdx]}
            alt="PURASK Campaign Film Frame"
            className="h-full w-full object-cover"
          />
        )}
      </div>
    </div>
  );
}
