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
const ThreeDParallax = dynamic(
  () => import("./ThreeDParallax").then((m) => m.ThreeDParallax),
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
 * Coordinates all 8 PURASK WebGL/Canvas effects with shared Lenis + GSAP ScrollTrigger lifecycle.
 */
export function ShowcaseTimeline() {
  const { reducedMotion } = useUniverse();

  useEffect(() => {
    if (reducedMotion) return;

    const lenis = new Lenis({
      duration: 1.15,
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
      aria-label="PURASK 8-Effect Visual Showcase"
      className="border-b border-industrial/20 bg-obsidian py-10 sm:py-24"
    >
      <Container className="space-y-10 sm:space-y-16">
        {/* 1. Particle Portrait */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <SectionLabel>01 // PARTICLE PORTRAIT</SectionLabel>
              <h3 className="mt-1 font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.06em] sm:text-4xl">
                ASSEMBLING THE IDENTITY
              </h3>
            </div>
            <VenomButton href="/shop" variant="bone">
              ENTER COLLECTION →
            </VenomButton>
          </div>
          <ParticlePortrait />
        </div>

        {/* 2. 3D Parallax Hero */}
        <div className="space-y-4">
          <SectionLabel>02 // 3D PARALLAX DEPTH</SectionLabel>
          <ThreeDParallax />
        </div>

        {/* 3. Liquid Distortion + 4. Venom CTAs */}
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <SectionLabel>03 // LIQUID DISTORTION & VENOM CTAs</SectionLabel>
              <h3 className="mt-1 font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.06em] sm:text-4xl">
                ARCHITECTURAL STREETWEAR MANIFESTO
              </h3>
            </div>
            <div className="flex flex-wrap gap-3">
              <VenomButton href="/live-fit" variant="burgundy">
                TRY ON LIVE
              </VenomButton>
              <VenomButton href="/studio" variant="chrome">
                CUSTOMIZE STUDIO
              </VenomButton>
            </div>
          </div>
          <LiquidDistortion />
        </div>

        {/* 5. 3D Spiral Gallery */}
        <div className="space-y-4">
          <SectionLabel>04 // 3D SPIRAL GALLERY</SectionLabel>
          <SpiralGallery />
        </div>

        {/* 6. Campaign Image Accordion */}
        <div className="space-y-4">
          <SectionLabel>05 // CAMPAIGN IMAGE ACCORDION</SectionLabel>
          <ImageAccordion />
        </div>

        {/* 7. ASCII Fashion Film */}
        <div className="space-y-4">
          <SectionLabel>06 // ASCII FASHION FILM</SectionLabel>
          <ASCIIAnimation />
        </div>

        {/* 8. Dither Explosion */}
        <div className="space-y-4">
          <SectionLabel>07 // DITHER EXPLOSION FINALE</SectionLabel>
          <DitherExplosion />
        </div>
      </Container>
    </section>
  );
}
