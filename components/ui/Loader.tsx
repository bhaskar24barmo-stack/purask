"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { brand } from "@/config/brand.config";
import { Logo } from "./Logo";
import { SectionLabel } from "./SectionLabel";

interface LoaderProps {
  /** Real loading progress of chapter 1's initial frames (0 to 1) */
  progress: number;
  /** True once initial frames (or fallback) are ready */
  ready: boolean;
}

const SESSION_KEY = "purask_loader_seen_v1";

export function Loader({ progress, ready }: LoaderProps) {
  const [visible, setVisible] = useState(false);
  const [minElapsed, setMinElapsed] = useState(false);

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const alreadySeen =
      typeof window !== "undefined" && sessionStorage.getItem(SESSION_KEY) === "1";

    if (reduced || alreadySeen) {
      return;
    }

    const raf = window.requestAnimationFrame(() => setVisible(true));
    const timer = window.setTimeout(() => setMinElapsed(true), 1200);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    if (ready && minElapsed) {
      const doneTimer = window.setTimeout(() => {
        sessionStorage.setItem(SESSION_KEY, "1");
        setVisible(false);
      }, 220);
      return () => window.clearTimeout(doneTimer);
    }
  }, [visible, ready, minElapsed]);

  const handleSkip = () => {
    sessionStorage.setItem(SESSION_KEY, "1");
    setVisible(false);
  };

  const pct = Math.min(100, Math.max(0, Math.round(progress * 100)));

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Loading ${brand.name}`}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[70] flex flex-col items-center justify-between bg-obsidian px-6 py-10 text-bone"
          style={{
            paddingTop: "max(2.5rem, env(safe-area-inset-top))",
            paddingBottom: "max(2.5rem, env(safe-area-inset-bottom))",
          }}
        >
          <div className="flex w-full max-w-md items-center justify-between">
            <SectionLabel>{brand.established}</SectionLabel>
            <SectionLabel>{brand.descriptor[1]}</SectionLabel>
          </div>

          <div className="flex w-full max-w-xs flex-col items-center gap-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="w-56 sm:w-72"
            >
              <Logo variant="lockup" className="h-auto w-full" />
            </motion.div>

            <div className="w-full space-y-2">
              <div className="h-[2px] w-full overflow-hidden bg-industrial/25">
                <div
                  className="h-full bg-bone transition-all duration-150 ease-out"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.26em] text-chrome">
                <span>INITIALIZING</span>
                <span className="tabular-nums">{pct}%</span>
              </div>
            </div>
          </div>

          <div className="flex w-full max-w-md items-center justify-between">
            <SectionLabel className="text-industrial">{brand.tagline}</SectionLabel>
            <button
              type="button"
              onClick={handleSkip}
              className="min-h-[44px] px-3 text-[11px] font-semibold uppercase tracking-[0.25em] text-chrome hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
            >
              SKIP
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
