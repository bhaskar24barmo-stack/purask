"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useUniverse } from "@/lib/universe-store";

gsap.registerPlugin(ScrollTrigger);

const VERTEX_SHADER = `
  attribute vec3 aBurstDir;
  attribute vec3 aColor;
  uniform float uExplode;
  varying vec3 vColor;

  void main() {
    vColor = aColor;
    vec3 pos = position + aBurstDir * (uExplode * 4.2);
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = max(2.0, (12.0 + uExplode * 14.0) / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = `
  varying vec3 vColor;
  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    if (dot(c, c) > 0.25) discard;
    gl_FragColor = vec4(vColor, 0.92);
  }
`;

function DitherPoints({
  imageUrl,
  step,
  explodeRef,
}: {
  imageUrl: string;
  step: number;
  explodeRef: React.MutableRefObject<{ value: number }>;
}) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageUrl;

    img.onload = () => {
      if (cancelled) return;
      const w = 130;
      const h = Math.max(70, Math.round((img.height / img.width) * w));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, w, h);
      const px = ctx.getImageData(0, 0, w, h).data;

      const positions: number[] = [];
      const bursts: number[] = [];
      const colors: number[] = [];

      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const idx = (y * w + x) * 4;
          const lum = (px[idx] * 0.299 + px[idx + 1] * 0.587 + px[idx + 2] * 0.114) / 255;
          // Ordered Bayer-like threshold for dither look
          const threshold = ((x % 2) * 0.25 + (y % 2) * 0.5) * 0.4;
          if (lum < threshold + 0.08) continue;

          const pxCoord = (x / w - 0.5) * 4.4;
          const pyCoord = -(y / h - 0.5) * (4.4 * (h / w));
          positions.push(pxCoord, pyCoord, 0);

          const len = Math.hypot(pxCoord, pyCoord) || 0.1;
          bursts.push(
            (pxCoord / len) * (0.8 + lum),
            (pyCoord / len) * (0.8 + lum),
            (lum - 0.3) * 2.2
          );
          colors.push(px[idx] / 255, px[idx + 1] / 255, px[idx + 2] / 255);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute("aBurstDir", new THREE.Float32BufferAttribute(bursts, 3));
      geo.setAttribute("aColor", new THREE.Float32BufferAttribute(colors, 3));
      setGeometry(geo);
    };

    return () => {
      cancelled = true;
    };
  }, [imageUrl, step]);

  useEffect(() => {
    return () => {
      geometry?.dispose();
    };
  }, [geometry]);

  const uniforms = useMemo(() => ({ uExplode: { value: 0 } }), []);

  useFrame((_, delta) => {
    if (!materialRef.current) return;
    materialRef.current.uniforms.uExplode.value = THREE.MathUtils.damp(
      materialRef.current.uniforms.uExplode.value,
      explodeRef.current.value,
      6,
      delta
    );
  });

  if (!geometry) return null;

  return (
    <points geometry={geometry}>
      <shaderMaterial
        ref={materialRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </points>
  );
}

export function DitherExplosion({
  imageUrl = "/catalog/cat-campaign-group.jpg",
}: {
  imageUrl?: string;
}) {
  const { reducedMotion, isMobile, lowPower } = useUniverse();
  const containerRef = useRef<HTMLDivElement>(null);
  const explodeRef = useRef({ value: 0 });

  useEffect(() => {
    if (reducedMotion || !containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        explodeRef.current,
        { value: 0 },
        {
          value: 1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top 65%",
            end: "bottom 15%",
            scrub: true,
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      className="relative h-[44svh] min-h-[280px] w-full touch-pan-y overflow-hidden border border-industrial/30 bg-obsidian sm:h-[58svh] sm:min-h-[340px]"
    >
      {reducedMotion ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt="PURASK Finale" className="h-full w-full object-cover" />
      ) : (
        <Canvas
          camera={{ position: [0, 0, 4.3], fov: 45 }}
          dpr={isMobile || lowPower ? [1, 1.25] : [1, 1.5]}
        >
          <color attach="background" args={["#080808"]} />
          <DitherPoints
            imageUrl={imageUrl}
            step={isMobile || lowPower ? 3 : 2}
            explodeRef={explodeRef}
          />
        </Canvas>
      )}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end p-6 text-center">
        <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-chrome">
          DITHER EXPLOSION // SCROLL TO DETONATE
        </span>
        <h3 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.08em] text-bone sm:text-5xl">
          PURASK ARCHIVE 2026
        </h3>
      </div>
    </div>
  );
}
