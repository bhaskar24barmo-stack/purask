"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { UNIVERSE_ZONES } from "@/lib/catalog";
import { useUniverse } from "@/lib/universe-store";
import { WorldEnvironment } from "@/components/3d/WorldEnvironment";
import { Zones3D } from "@/components/3d/Zones3D";
import { CameraJourney } from "@/components/experience/CameraJourney";
import { CinematicTypography } from "@/components/experience/CinematicTypography";
import { LoadingScreen } from "@/components/experience/LoadingScreen";
import { OpeningPortal } from "./OpeningPortal";
import { UniverseHUD } from "./UniverseHUD";
import { ProductInspectorModal } from "./ProductInspectorModal";
import { StorefrontSections } from "@/components/store/StorefrontSections";
import { Header } from "@/components/layout/Header";

gsap.registerPlugin(ScrollTrigger);

function detectWebGL(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export function UniverseExperience() {
  const {
    portalEntered,
    scrollProgress,
    setScrollProgress,
    setActiveZone,
    registerJumpHandler,
    setSelectedProduct,
    reducedMotion,
    isMobile,
    lowPower,
  } = useUniverse();

  const scrollTrackRef = useRef<HTMLDivElement>(null);
  const storeRef = useRef<HTMLDivElement>(null);
  const [webglOk, setWebglOk] = useState(true);
  const [inStore, setInStore] = useState(false);

  const enterStore = useCallback(() => {
    storeRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const track = scrollTrackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      setInStore(rect.bottom <= window.innerHeight * 0.45);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setWebglOk(detectWebGL());
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const jumpToZone = useCallback((zoneIdx: number) => {
    const track = scrollTrackRef.current;
    if (!track) return;
    const maxScroll = track.scrollHeight - window.innerHeight;
    const targetP = UNIVERSE_ZONES[zoneIdx]?.progress ?? 0;
    window.scrollTo({
      top: maxScroll * targetP,
      behavior: "smooth",
    });
  }, []);

  useEffect(() => {
    registerJumpHandler(jumpToZone);
    return () => registerJumpHandler(null);
  }, [jumpToZone, registerJumpHandler]);

  // GSAP ScrollTrigger drives camera travel through all 6 zones
  useEffect(() => {
    if (reducedMotion || !webglOk || !scrollTrackRef.current) return;

    ScrollTrigger.config({ ignoreMobileResize: true });

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: scrollTrackRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.35,
        onUpdate: (self) => {
          const p = self.progress;
          setScrollProgress(p);
          const zoneIdx = Math.min(
            UNIVERSE_ZONES.length - 1,
            Math.max(0, Math.round(p * (UNIVERSE_ZONES.length - 1)))
          );
          setActiveZone(zoneIdx);
        },
      });
    }, scrollTrackRef);

    return () => ctx.revert();
  }, [reducedMotion, webglOk, setScrollProgress, setActiveZone]);

  // Lock body scroll while Portal is still closed
  useEffect(() => {
    if (reducedMotion || !webglOk) return;
    document.body.style.overflow = portalEntered ? "" : "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [portalEntered, reducedMotion, webglOk]);

  // Reduced-motion or WebGL-unsupported 2D editorial fallback + Full Store
  if (reducedMotion || !webglOk) {
    return (
      <div className="min-h-screen bg-obsidian text-bone">
        <Header />
        <div className="mx-auto max-w-5xl space-y-10 px-4 pb-16 pt-24 sm:px-8">
          {UNIVERSE_ZONES.map((z) => (
            <section
              key={z.code}
              className="border border-industrial/30 bg-graphite/50 p-6 sm:p-10"
            >
              <p className="text-[10px] uppercase tracking-[0.3em] text-industrial">
                {z.code}
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-condensed)] text-4xl font-bold uppercase tracking-[0.06em]">
                {z.name}
              </h2>
              <p className="mt-2 text-sm text-chrome">{z.subtitle}</p>
            </section>
          ))}
        </div>
        <StorefrontSections />
        <ProductInspectorModal />
      </div>
    );
  }

  return (
    <div className="relative bg-obsidian">
      {/* Persistent Fullscreen 3D World (fades out cleanly once user enters Main Store) */}
      <div
        className="fixed inset-0 z-0 h-[100svh] w-full transition-opacity duration-500"
        style={{
          opacity: inStore ? 0 : 1,
          pointerEvents: inStore ? "none" : "auto",
        }}
      >
        <Canvas
          shadows={!isMobile && !lowPower}
          dpr={isMobile || lowPower ? [1, 1.5] : [1, 2]}
          camera={{ position: [0, 0.6, 17], fov: isMobile ? 54 : 44, near: 0.1, far: 260 }}
          gl={{ antialias: !lowPower, powerPreference: "high-performance" }}
        >
          <WorldEnvironment isMobile={isMobile} lowPower={lowPower} />
          <Zones3D onSelectProduct={setSelectedProduct} />
          <CameraJourney
            portalEntered={portalEntered}
            scrollProgress={scrollProgress}
            isMobile={isMobile}
          />
        </Canvas>
      </div>

      {/* Virtual Scroll Track driving Theatre.js camera journey across 5 stages */}
      <div
        ref={scrollTrackRef}
        aria-hidden="true"
        className="relative z-10 pointer-events-none h-[600svh]"
      />

      <LoadingScreen />
      <OpeningPortal />
      <CinematicTypography inStore={inStore} />
      <UniverseHUD inStore={inStore} onEnterStore={enterStore} />

      {/* SECTION C — MAIN STORE (10-section e-commerce storefront) */}
      <div ref={storeRef} className="relative z-20">
        {inStore && <Header />}
        <StorefrontSections />
      </div>

      <ProductInspectorModal />
    </div>
  );
}
