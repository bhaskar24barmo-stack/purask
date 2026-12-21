"use client";

import { useProgress } from "@react-three/drei";

/**
 * Real Three.js asset loading progress bar using @react-three/drei useProgress().
 */
export function LoadingScreen() {
  const { active, progress } = useProgress();

  if (!active || progress >= 100) return null;

  const pct = Math.min(100, Math.round(progress));

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      <div className="w-full max-w-xs border border-industrial/40 bg-obsidian/90 px-4 py-2.5 backdrop-blur-md">
        <div className="mb-1.5 flex items-center justify-between text-[9px] font-semibold uppercase tracking-[0.26em] text-chrome">
          <span>LOADING 3D UNIVERSE</span>
          <span>{pct}%</span>
        </div>
        <div className="h-1 w-full bg-graphite">
          <div
            className="h-full bg-bone transition-[width] duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
