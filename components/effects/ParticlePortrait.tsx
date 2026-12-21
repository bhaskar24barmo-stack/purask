"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useUniverse } from "@/lib/universe-store";

gsap.registerPlugin(ScrollTrigger);

const VERTEX_SHADER = `
  attribute vec3 aScatter;
  attribute vec3 aColor;
  uniform float uScatter;
  uniform float uTime;
  uniform vec2 uMouse;
  varying vec3 vColor;

  void main() {
    vColor = aColor;
    vec3 pos = mix(position, aScatter, uScatter);

    // 3D cursor repulsion
    vec2 diff = pos.xy - uMouse * 2.2;
    float d = length(diff);
    float force = exp(-d * 1.9) * 0.45;
    pos.xy += normalize(diff + vec2(0.0001)) * force;
    pos.z += force * 0.8 + sin(uTime * 1.4 + position.x * 2.5) * 0.03;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = max(2.0, (14.0 / -mvPosition.z));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = `
  varying vec3 vColor;
  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    if (dot(c, c) > 0.25) discard;
    gl_FragColor = vec4(vColor, 0.94);
  }
`;

function PortraitPoints({
  imageUrl,
  sampleStep,
  scatterRef,
  mouseRef,
}: {
  imageUrl: string;
  sampleStep: number;
  scatterRef: React.MutableRefObject<{ value: number }>;
  mouseRef: React.MutableRefObject<THREE.Vector2>;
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
      const w = 150;
      const h = Math.max(80, Math.round((img.height / img.width) * w));
      const offscreen = document.createElement("canvas");
      offscreen.width = w;
      offscreen.height = h;
      const ctx = offscreen.getContext("2d");
      if (!ctx) return;

      ctx.drawImage(img, 0, 0, w, h);
      const pixels = ctx.getImageData(0, 0, w, h).data;

      const positions: number[] = [];
      const scatters: number[] = [];
      const colors: number[] = [];

      for (let y = 0; y < h; y += sampleStep) {
        for (let x = 0; x < w; x += sampleStep) {
          const idx = (y * w + x) * 4;
          const r = pixels[idx] / 255;
          const g = pixels[idx + 1] / 255;
          const b = pixels[idx + 2] / 255;
          const lum = r * 0.299 + g * 0.587 + b * 0.114;
          if (lum < 0.04) continue;

          const px = (x / w - 0.5) * 4.2;
          const py = -(y / h - 0.5) * (4.2 * (h / w));
          positions.push(px, py, (lum - 0.5) * 0.35);

          const angle = Math.sin(x * 12.9898 + y * 78.233) * Math.PI * 2;
          const radius = 1.6 + lum * 2.8;
          scatters.push(
            px + Math.cos(angle) * radius,
            py + Math.sin(angle) * radius,
            (lum - 0.5) * 3.5
          );
          colors.push(r, g, b);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute("aScatter", new THREE.Float32BufferAttribute(scatters, 3));
      geo.setAttribute("aColor", new THREE.Float32BufferAttribute(colors, 3));
      setGeometry(geo);
    };

    return () => {
      cancelled = true;
    };
  }, [imageUrl, sampleStep]);

  useEffect(() => {
    return () => {
      geometry?.dispose();
    };
  }, [geometry]);

  const uniforms = useMemo(
    () => ({
      uScatter: { value: 1.0 },
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
    }),
    []
  );

  useFrame((_, delta) => {
    if (!materialRef.current) return;
    materialRef.current.uniforms.uTime.value += delta;
    materialRef.current.uniforms.uScatter.value = THREE.MathUtils.damp(
      materialRef.current.uniforms.uScatter.value,
      scatterRef.current.value,
      5,
      delta
    );
    materialRef.current.uniforms.uMouse.value.lerp(mouseRef.current, 0.1);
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

interface ParticlePortraitProps {
  imageUrl?: string;
  label?: string;
}

export function ParticlePortrait({
  imageUrl = "/catalog/campaign-neon-void.jpg",
  label = "PARTICLE PORTRAIT // GPU SHADER ASSEMBLY",
}: ParticlePortraitProps) {
  const { reducedMotion, isMobile, lowPower } = useUniverse();
  const containerRef = useRef<HTMLDivElement>(null);
  const scatterRef = useRef({ value: 0.85 });
  const mouseRef = useRef(new THREE.Vector2(0, 0));

  useEffect(() => {
    if (reducedMotion || !containerRef.current) return;

    // Initial assembly animation
    gsap.to(scatterRef.current, { value: 0, duration: 1.4, ease: "power3.out" });

    const ctx = gsap.context(() => {
      gsap.fromTo(
        scatterRef.current,
        { value: 0 },
        {
          value: 0.9,
          ease: "power1.in",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "center center",
            end: "bottom top",
            scrub: true,
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const sampleStep = isMobile || lowPower ? 3 : 2;

  return (
    <div
      ref={containerRef}
      onMouseMove={(e) => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        mouseRef.current.set(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -(((e.clientY - rect.top) / rect.height) * 2 - 1)
        );
      }}
      className="relative h-[46svh] min-h-[290px] w-full touch-pan-y overflow-hidden border border-industrial/30 bg-obsidian sm:h-[62svh] sm:min-h-[360px]"
    >
      {reducedMotion ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt={label} className="h-full w-full object-cover" />
      ) : (
        <Canvas
          camera={{ position: [0, 0, 4.2], fov: 45 }}
          dpr={isMobile || lowPower ? [1, 1.25] : [1, 1.5]}
        >
          <color attach="background" args={["#080808"]} />
          <PortraitPoints
            imageUrl={imageUrl}
            sampleStep={sampleStep}
            scatterRef={scatterRef}
            mouseRef={mouseRef}
          />
        </Canvas>
      )}
      <div className="pointer-events-none absolute bottom-4 left-4 bg-obsidian/80 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-chrome">
        {label}
      </div>
    </div>
  );
}
