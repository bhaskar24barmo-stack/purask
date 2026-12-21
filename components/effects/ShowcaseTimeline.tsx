"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useUniverse } from "@/lib/universe-store";
import { Container } from "@/components/ui/Container";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { VenomButton } from "./VenomButton";
import { ImageAccordion } from "./ImageAccordion";
import { ASCIIAnimation } from "./ASCIIAnimation";

gsap.registerPlugin(ScrollTrigger);

const ParticlePortrait = dynamic(
  () => import("./ParticlePortrait").then((m) => m.ParticlePortrait),
  { ssr: false }
);
const LiquidDistortion = dynamic(
  () => import("./LiquidDistortion").then((m) => m.LiquidDistortion),
  { ssr: false }
);
const SpiralGallery = dynamic(
  () => import("./SpiralGallery").then((m) => m.SpiralGallery),
  { ssr: false }
);
const DitherExplosion = dynamic(
  () => import("./DitherExplosion").then((m) => m.DitherExplosion),
  { ssr: false }
);

/**
 * Coordinates PURASK's WebGL/Canvas effects inside an aligned editorial bento grid
 * rather than a raw stacked list, sharing a single Lenis + GSAP ScrollTrigger lifecycle.
 */
export function ShowcaseTimeline() {
  const { reducedMotion } = useUniverse();

  useEffect(() => {
    if (reducedMotion) return;

    const lenis = new Lenis({
      duration: 1.1,
      smoothWheel: true,
    });

    const onScroll = () => ScrollTrigger.update();
    lenis.on("scroll", onScroll);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.off("scroll", onScroll);
      lenis.destroy();
    };
  }, [reducedMotion]);

  return (
    <section
      aria-label="PURASK Visual Archive & Interactive Gallery"
      className="border-b border-industrial/20 bg-obsidian py-12 sm:py-20"
    >
      <Container className="space-y-12 sm:space-y-16">
        {/* Band A: Aligned 2-Column Editorial Bento (Particle Identity + Liquid Manifesto) */}
        <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12 lg:gap-6">
          <div className="flex flex-col justify-between space-y-3 lg:col-span-6">
            <div className="flex items-end justify-between">
              <div>
                <SectionLabel>05A // IDENTITY</SectionLabel>
                <h3 className="mt-1 font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em] sm:text-3xl">
                  PARTICLE PORTRAIT
                </h3>
              </div>
              <span className="text-[9px] uppercase tracking-[0.22em] text-industrial">
                GPU SHADER
              </span>
            </div>
            <ParticlePortrait />
          </div>

          <div className="flex flex-col justify-between space-y-3 lg:col-span-6">
            <div className="flex items-end justify-between gap-3">
              <div>
                <SectionLabel>05B // MANIFESTO</SectionLabel>
                <h3 className="mt-1 font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em] sm:text-3xl">
                  LIQUID CHROME
                </h3>
              </div>
              <VenomButton href="/studio" variant="chrome" className="min-h-[38px] px-4 py-2 text-[10px]">
                CUSTOMIZE →
              </VenomButton>
            </div>
            <LiquidDistortion />
          </div>
        </div>

        {/* Band B: Full-Width 3D Spiral Collection Showcase */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <SectionLabel>05C // 3D ARCHIVE</SectionLabel>
              <h3 className="mt-1 font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em] sm:text-4xl">
                SPIRAL COLLECTION
              </h3>
            </div>
            <VenomButton href="/shop" variant="bone" className="min-h-[40px] px-5 py-2 text-[10px]">
              SHOP ALL PIECES →
            </VenomButton>
          </div>
          <SpiralGallery />
        </div>

        {/* Band C: Edge-Aligned Asymmetric Split (7-Col Campaign Accordion + 5-Col ASCII Film) */}
        <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12 lg:gap-6">
          <div className="space-y-3 lg:col-span-7">
            <SectionLabel>05D // CAMPAIGNS (TAP TO EXPAND)</SectionLabel>
            <ImageAccordion />
          </div>
          <div className="space-y-3 lg:col-span-5">
            <SectionLabel>05E // FASHION FILM REEL</SectionLabel>
            <ASCIIAnimation />
          </div>
        </div>

        {/* Band D: Dither Explosion Finale */}
        <div className="grid grid-cols-1 items-center gap-6 border border-industrial/25 bg-graphite/30 p-4 sm:p-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <SectionLabel>05F // FINAL DROP SIGNAL</SectionLabel>
            <h3 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.06em] sm:text-4xl">
              DISCOVER PURASK LIVE
            </h3>
            <p className="text-xs leading-relaxed text-chrome sm:text-sm">
              Step into the PURASK Fitting Room to test silhouettes directly on
              your body with local MediaPipe tracking, or explore limited archive
              pieces.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <VenomButton href="/live-fit" variant="burgundy">
                LAUNCH LIVE FIT
              </VenomButton>
              <VenomButton href="/lookbook" variant="chrome">
                6-CHAPTER FILM
              </VenomButton>
            </div>
          </div>
          <div className="lg:col-span-7">
            <DitherExplosion />
          </div>
        </div>
      </Container>
    </section>
  );
}
