"use client";

import { useUniverse } from "@/lib/universe-store";
import { cn } from "@/lib/utils";

interface StageCopy {
  min: number;
  max: number;
  eyebrow: string;
  headline: string;
  subline: string;
  align: "left" | "right";
}

const STAGES: StageCopy[] = [
  {
    min: 0.0,
    max: 0.2,
    eyebrow: "STAGE 01 // THE ENTRANCE",
    headline: "BEYOND THE ORDINARY.",
    subline: "Architectural obsidian space & PURASK chrome identity.",
    align: "left",
  },
  {
    min: 0.2,
    max: 0.42,
    eyebrow: "STAGE 02 // HERO GARMENT",
    headline: "DESIGNED TO BE DIFFERENT.",
    subline: "480 GSM heavyweight construction. Engineered drop-shoulder form.",
    align: "right",
  },
  {
    min: 0.42,
    max: 0.65,
    eyebrow: "STAGE 03 // EXPLORATION",
    headline: "THE NEW FORM OF EXPRESSION.",
    subline: "Orbital study of seams, brushed fleece, and chrome hardware.",
    align: "left",
  },
  {
    min: 0.65,
    max: 0.85,
    eyebrow: "STAGE 04 // COLLECTION",
    headline: "DISCOVER PURASK.",
    subline: "Click any 3D piece in the gallery to inspect or try on live.",
    align: "right",
  },
  {
    min: 0.85,
    max: 1.01,
    eyebrow: "STAGE 05 // SHOWROOM",
    headline: "ENTER THE STORE.",
    subline: "Scroll down to shop the full collection and Live Fit.",
    align: "left",
  },
];

export function CinematicTypography({ inStore }: { inStore: boolean }) {
  const { portalEntered, scrollProgress } = useUniverse();

  if (!portalEntered || inStore) return null;

  const activeStage =
    STAGES.find((s) => scrollProgress >= s.min && scrollProgress < s.max) ??
    STAGES[0];

  return (
    <div
      aria-live="polite"
      className={cn(
        "pointer-events-none fixed bottom-20 z-30 max-w-xs px-4 transition-all duration-500 sm:bottom-28 sm:max-w-md sm:px-8",
        activeStage.align === "left" ? "left-0 text-left" : "right-0 text-right"
      )}
    >
      <div className="border-l-2 border-chrome/60 bg-gradient-to-r from-obsidian/85 via-obsidian/55 to-transparent px-3.5 py-2.5 backdrop-blur-[2px]">
        <p className="text-[9px] font-semibold uppercase tracking-[0.32em] text-chrome">
          {activeStage.eyebrow}
        </p>
        <h2 className="mt-1 chrome-text font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase leading-[0.96] tracking-[0.08em] sm:text-4xl">
          {activeStage.headline}
        </h2>
        <p className="mt-1.5 text-[11px] leading-relaxed text-bone/85 sm:text-xs">
          {activeStage.subline}
        </p>
      </div>
    </div>
  );
}
