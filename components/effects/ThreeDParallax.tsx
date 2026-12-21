"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useUniverse } from "@/lib/universe-store";

gsap.registerPlugin(ScrollTrigger);

interface ParallaxSceneProps {
  bgUrl: string;
  subjectUrl: string;
  fgUrl: string;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  scrollDepthRef: React.MutableRefObject<{ z: number }>;
}

function ParallaxLayers({
  bgUrl,
  subjectUrl,
  fgUrl,
  pointerRef,
  scrollDepthRef,
}: ParallaxSceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const bgRef = useRef<THREE.Mesh>(null);
  const subjectRef = useRef<THREE.Mesh>(null);
  const fgRef = useRef<THREE.Mesh>(null);

  const textures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const bg = loader.load(bgUrl);
    const subject = loader.load(subjectUrl);
    const fg = loader.load(fgUrl);
    bg.colorSpace = THREE.SRGBColorSpace;
    subject.colorSpace = THREE.SRGBColorSpace;
    fg.colorSpace = THREE.SRGBColorSpace;
    return { bg, subject, fg };
  }, [bgUrl, subjectUrl, fgUrl]);

  useEffect(() => {
    return () => {
      textures.bg.dispose();
      textures.subject.dispose();
      textures.fg.dispose();
    };
  }, [textures]);

  useFrame((_, delta) => {
    const px = pointerRef.current.x;
    const py = pointerRef.current.y;
    const zOffset = scrollDepthRef.current.z;

    if (groupRef.current) {
      groupRef.current.position.z = THREE.MathUtils.damp(
        groupRef.current.position.z,
        zOffset * 1.4,
        5,
        delta
      );
      groupRef.current.rotation.y = THREE.MathUtils.damp(
        groupRef.current.rotation.y,
        px * 0.08,
        5,
        delta
      );
      groupRef.current.rotation.x = THREE.MathUtils.damp(
        groupRef.current.rotation.x,
        -py * 0.05,
        5,
        delta
      );
    }

    if (bgRef.current) {
      bgRef.current.position.x = THREE.MathUtils.damp(bgRef.current.position.x, -px * 0.14, 6, delta);
      bgRef.current.position.y = THREE.MathUtils.damp(bgRef.current.position.y, -py * 0.1, 6, delta);
    }
    if (subjectRef.current) {
      subjectRef.current.position.x = THREE.MathUtils.damp(subjectRef.current.position.x, px * 0.18, 6, delta);
      subjectRef.current.position.y = THREE.MathUtils.damp(subjectRef.current.position.y, py * 0.12, 6, delta);
    }
    if (fgRef.current) {
      fgRef.current.position.x = THREE.MathUtils.damp(fgRef.current.position.x, 1.45 + px * 0.36, 6, delta);
      fgRef.current.position.y = THREE.MathUtils.damp(fgRef.current.position.y, -0.35 + py * 0.22, 6, delta);
    }
  });

  return (
    <group ref={groupRef}>
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 5, 5]} intensity={1.8} color="#f1f0ec" />
      <spotLight position={[-4, 3, 4]} intensity={1.4} color="#c8c8c8" angle={0.5} />

      {/* Background environment plane */}
      <mesh ref={bgRef} position={[0, 0, -1.6]}>
        <planeGeometry args={[7.2, 4.6]} />
        <meshStandardMaterial map={textures.bg} roughness={0.85} metalness={0.15} />
      </mesh>

      {/* Midground hero subject plane */}
      <mesh ref={subjectRef} position={[0, -0.05, 0.2]}>
        <planeGeometry args={[3.4, 4.1]} />
        <meshStandardMaterial map={textures.subject} roughness={0.65} metalness={0.1} />
      </mesh>

      {/* Foreground depth accent plane */}
      <mesh ref={fgRef} position={[1.45, -0.35, 1.35]} rotation={[0, -0.18, 0]}>
        <planeGeometry args={[1.65, 2.15]} />
        <meshStandardMaterial
          map={textures.fg}
          transparent
          opacity={0.86}
          roughness={0.45}
          metalness={0.25}
        />
      </mesh>
    </group>
  );
}

interface ThreeDParallaxProps {
  bgUrl?: string;
  subjectUrl?: string;
  fgUrl?: string;
  headline?: string;
  subline?: string;
}

export function ThreeDParallax({
  bgUrl = "/catalog/campaign-neon-void.jpg",
  subjectUrl = "/catalog/cat-dark-luxury.jpg",
  fgUrl = "/catalog/cat-techwear.jpg",
  headline = "BEYOND THE ORDINARY.",
  subline = "LAYERED 3D DEPTH // OBSIDIAN & CHROME",
}: ThreeDParallaxProps) {
  const { reducedMotion, isMobile, lowPower } = useUniverse();
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const scrollDepthRef = useRef({ z: 0 });
  const [webglReady] = useState(true);

  useEffect(() => {
    if (reducedMotion || !containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.to(scrollDepthRef.current, {
        z: 1,
        ease: "none",
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.4,
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const handleMove = (clientX: number, clientY: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
    pointerRef.current.x = Math.max(-1, Math.min(1, nx));
    pointerRef.current.y = Math.max(-1, Math.min(1, ny));
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
      onTouchMove={(e) => {
        const t = e.touches[0];
        if (t) handleMove(t.clientX, t.clientY);
      }}
      className="relative h-[48svh] min-h-[300px] w-full touch-pan-y overflow-hidden border border-industrial/30 bg-obsidian sm:h-[78svh] sm:min-h-[460px]"
    >
      {reducedMotion || !webglReady ? (
        <div className="relative h-full w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={subjectUrl} alt={headline} className="h-full w-full object-cover opacity-80" />
        </div>
      ) : (
        <Canvas
          camera={{ position: [0, 0, 5.2], fov: isMobile ? 50 : 40 }}
          dpr={isMobile || lowPower ? [1, 1.25] : [1, 1.75]}
        >
          <color attach="background" args={["#080808"]} />
          <ParallaxLayers
            bgUrl={bgUrl}
            subjectUrl={subjectUrl}
            fgUrl={fgUrl}
            pointerRef={pointerRef}
            scrollDepthRef={scrollDepthRef}
          />
        </Canvas>
      )}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-obsidian/45" />
      <div className="pointer-events-none absolute bottom-6 left-6 right-6 flex flex-col gap-1 sm:bottom-8 sm:left-8">
        <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-chrome">
          {subline}
        </span>
        <h3 className="font-[family-name:var(--font-condensed)] text-4xl font-bold uppercase tracking-[0.06em] text-bone sm:text-6xl">
          {headline}
        </h3>
      </div>
    </div>
  );
}
