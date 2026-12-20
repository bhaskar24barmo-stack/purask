"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { UNIVERSE_ZONES, PROTOTYPE_PRODUCTS } from "@/lib/catalog";
import { useUniverse } from "@/lib/universe-store";
import { WorldEnvironment } from "@/components/3d/WorldEnvironment";
import { Zones3D } from "@/components/3d/Zones3D";
import { CameraRig } from "@/components/3d/CameraRig";
import { OpeningPortal } from "./OpeningPortal";
import { UniverseHUD } from "./UniverseHUD";
import { ProductInspectorModal } from "./ProductInspectorModal";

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
  const [webglOk, setWebglOk] = useState(true);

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

  // Reduced-motion or WebGL-unsupported 2D editorial fallback
  if (reducedMotion || !webglOk) {
    return (
      <div className="min-h-screen bg-obsidian px-4 pb-24 pt-24 text-bone sm:px-8">
        <UniverseHUD />
        <div className="mx-auto max-w-5xl space-y-16">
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
              {(z.index === 2 || z.index === 4) && (
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {PROTOTYPE_PRODUCTS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProduct(p)}
                      className="border border-industrial/35 bg-obsidian p-4 text-left hover:border-bone"
                    >
                      <p className="text-xs font-semibold uppercase tracking-[0.2em]">
                        {p.name}
                      </p>
                      <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-industrial">
                        {p.priceDisplay}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
        <ProductInspectorModal />
      </div>
    );
  }

  return (
    <div className="relative bg-obsidian">
      {/* Persistent Fullscreen 3D World */}
      <div className="fixed inset-0 z-0 h-[100svh] w-full">
        <Canvas
          shadows={!isMobile && !lowPower}
          dpr={isMobile || lowPower ? [1, 1.5] : [1, 2]}
          camera={{ position: [0, 0.6, 17], fov: isMobile ? 54 : 44, near: 0.1, far: 260 }}
          gl={{ antialias: !lowPower, powerPreference: "high-performance" }}
        >
          <WorldEnvironment isMobile={isMobile} lowPower={lowPower} />
          <Zones3D onSelectProduct={setSelectedProduct} />
          <CameraRig
            portalEntered={portalEntered}
            scrollProgress={scrollProgress}
            isMobile={isMobile}
          />
        </Canvas>
      </div>

      {/* Virtual Scroll Track driving camera travel across 6 zones */}
      <div
        ref={scrollTrackRef}
        aria-hidden="true"
        className="relative z-10 pointer-events-none h-[600svh]"
      />

      <OpeningPortal />
      <UniverseHUD />
      <ProductInspectorModal />
    </div>
  );
}
