"use client";

import { useState } from "react";
import { X } from "lucide-react";
import {
  PROTOTYPE_SIZE_CHART,
  recommendSize,
  type FitPreference,
  type SizeCode,
} from "@/data/sizeCharts";
import { cn } from "@/lib/utils";

interface SizeAssistModalProps {
  open: boolean;
  onClose: () => void;
  onApplySize: (size: SizeCode) => void;
}

export function SizeAssistModal({
  open,
  onClose,
  onApplySize,
}: SizeAssistModalProps) {
  const [usualSize, setUsualSize] = useState<SizeCode>("M");
  const [fitPref, setFitPref] = useState<FitPreference>("oversized");
  const [chestIn, setChestIn] = useState("");

  if (!open) return null;

  const rec = recommendSize(
    usualSize,
    fitPref,
    chestIn ? Number(chestIn) : undefined
  );

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-obsidian/85 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="PURASK Size Assist"
        className="w-full max-w-lg border border-industrial/40 bg-obsidian p-6 text-bone"
      >
        <div className="flex items-center justify-between border-b border-industrial/25 pb-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.28em] text-chrome">
              DECISION SCIENCE // SIZE ASSIST
            </p>
            <h2 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em]">
              FIND YOUR PURASK FIT
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close size assist"
            onClick={onClose}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center text-chrome hover:text-bone"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="space-y-2">
            <p className="text-[10px] uppercase tracking-[0.22em] text-industrial">
              1. YOUR USUAL SIZE
            </p>
            <div className="grid grid-cols-5 gap-2">
              {(["XS", "S", "M", "L", "XL"] as SizeCode[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setUsualSize(s)}
                  className={cn(
                    "min-h-[40px] cursor-pointer border text-xs font-semibold",
                    usualSize === s
                      ? "border-bone bg-bone text-obsidian"
                      : "border-industrial/35 text-chrome"
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[10px] uppercase tracking-[0.22em] text-industrial">
              2. PREFERRED SILHOUETTE
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(["fitted", "regular", "oversized"] as FitPreference[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFitPref(f)}
                  className={cn(
                    "min-h-[40px] cursor-pointer border text-[10px] font-semibold uppercase tracking-[0.18em]",
                    fitPref === f
                      ? "border-bone bg-bone text-obsidian"
                      : "border-industrial/35 text-chrome"
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="chest-input" className="text-[10px] uppercase tracking-[0.22em] text-industrial">
              3. OPTIONAL CHEST MEASUREMENT (INCHES)
            </label>
            <input
              id="chest-input"
              type="number"
              min={30}
              max={56}
              value={chestIn}
              onChange={(e) => setChestIn(e.target.value)}
              placeholder="E.G. 40"
              className="min-h-[40px] w-full border border-industrial/35 bg-graphite px-3 text-xs text-bone"
            />
          </div>

          {/* Recommendation Output */}
          <div className="border border-chrome/40 bg-graphite/60 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-[0.22em] text-chrome">
                RECOMMENDED SIZE
              </span>
              <span className="font-[family-name:var(--font-condensed)] text-3xl font-bold text-bone">
                {rec.recommended}
              </span>
            </div>
            <div className="flex justify-between text-[10px] uppercase tracking-[0.18em] text-industrial">
              <span>MORE FITTED: {rec.moreFitted}</span>
              <span>MORE RELAXED: {rec.moreRelaxed}</span>
            </div>
            <p className="text-[10px] leading-relaxed text-chrome/80">{rec.note}</p>
          </div>

          {/* Reference Chart */}
          <div className="overflow-x-auto border border-industrial/25">
            <table className="w-full text-left text-[10px] uppercase tracking-[0.16em]">
              <thead className="bg-graphite text-industrial">
                <tr>
                  <th className="p-2">SIZE</th>
                  <th className="p-2">CHEST (IN)</th>
                  <th className="p-2">LENGTH (IN)</th>
                  <th className="p-2">SHOULDER (IN)</th>
                </tr>
              </thead>
              <tbody>
                {PROTOTYPE_SIZE_CHART.map((row) => (
                  <tr
                    key={row.size}
                    className={cn(
                      "border-t border-industrial/20",
                      row.size === rec.recommended && "bg-bone/10 font-bold text-bone"
                    )}
                  >
                    <td className="p-2">{row.size}</td>
                    <td className="p-2">{row.chestIn}&quot;</td>
                    <td className="p-2">{row.lengthIn}&quot;</td>
                    <td className="p-2">{row.shoulderIn}&quot;</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            onClick={() => {
              onApplySize(rec.recommended);
              onClose();
            }}
            className="min-h-[46px] w-full cursor-pointer bg-bone text-xs font-bold uppercase tracking-[0.24em] text-obsidian hover:bg-chrome"
          >
            SELECT SIZE {rec.recommended}
          </button>
        </div>
      </div>
    </div>
  );
}
