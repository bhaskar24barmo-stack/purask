"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { brand } from "@/config/brand.config";
import { useUniverse } from "@/lib/universe-store";
import { EmblemSvg } from "@/components/ui/EmblemSvg";

export function OpeningPortal() {
  const { portalEntered, enterPortal } = useUniverse();

  return (
    <AnimatePresence>
      {!portalEntered && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="PURASK Opening Portal"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-40 flex flex-col items-center justify-between bg-obsidian/70 px-6 py-10 backdrop-blur-[2px]"
          style={{
            paddingTop: "max(2rem, env(safe-area-inset-top))",
            paddingBottom: "max(2rem, env(safe-area-inset-bottom))",
          }}
        >
          <div className="flex w-full max-w-6xl items-center justify-between text-[10px] uppercase tracking-[0.34em] text-industrial">
            <span>{brand.established}</span>
            <span>3D FASHION UNIVERSE</span>
          </div>

          <div className="flex flex-col items-center text-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
              className="mb-6"
            >
              <EmblemSvg className="h-14 w-14 sm:h-16 sm:w-16" />
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.2 }}
              className="font-[family-name:var(--font-condensed)] text-6xl font-bold uppercase tracking-[0.16em] text-bone sm:text-8xl"
            >
              {brand.name}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.4 }}
              className="mt-3 text-xs font-medium uppercase tracking-[0.38em] text-chrome sm:text-sm"
            >
              {brand.tagline}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.6 }}
              className="mt-10 flex flex-col items-center gap-4"
            >
              <button
                type="button"
                onClick={() => enterPortal(false)}
                className="group inline-flex min-h-[48px] cursor-pointer items-center gap-3 border border-chrome/60 bg-obsidian/85 px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.28em] text-bone transition-all duration-300 hover:border-bone hover:bg-bone hover:text-obsidian focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
              >
                <span>ENTER THE WORLD</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </button>

              <button
                type="button"
                onClick={() => enterPortal(true)}
                className="min-h-[44px] cursor-pointer px-4 text-[10px] font-semibold uppercase tracking-[0.3em] text-industrial transition-colors hover:text-chrome focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
              >
                SKIP INTRO (MUTED)
              </button>
            </motion.div>
          </div>

          <div className="text-[10px] uppercase tracking-[0.3em] text-industrial">
            SOUND STARTS UPON ENTRY
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
