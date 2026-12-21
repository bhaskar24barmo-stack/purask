"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useUniverse } from "@/lib/universe-store";

gsap.registerPlugin(ScrollTrigger);

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uTexture;
  uniform float uTime;
  uniform float uDistortion;
  uniform vec2 uMouse;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = vUv;
    float distToCursor = distance(uv, uMouse);
    float cursorWave = exp(-distToCursor * 4.5) * 0.06;

    float n1 = noise(uv * 5.0 + vec2(uTime * 0.45, uTime * 0.3));
    float n2 = noise(uv * 9.0 - vec2(uTime * 0.3, uTime * 0.5));
    vec2 disp = vec2(n1 - 0.5, n2 - 0.5) * (uDistortion * 0.14 + cursorWave);

    vec2 finalUv = clamp(uv + disp, 0.002, 0.998);
    float r = texture2D(uTexture, finalUv + disp * 0.18).r;
    float g = texture2D(uTexture, finalUv).g;
    float b = texture2D(uTexture, finalUv - disp * 0.18).b;

    gl_FragColor = vec4(r, g, b, 1.0);
  }
`;

function LiquidPlane({
  imageUrl,
  distortionRef,
  mouseRef,
}: {
  imageUrl: string;
  distortionRef: React.MutableRefObject<{ value: number }>;
  mouseRef: React.MutableRefObject<THREE.Vector2>;
}) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const texture = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load(imageUrl);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [imageUrl]);

  const uniforms = useMemo(
    () => ({
      uTexture: { value: texture },
      uTime: { value: 0 },
      uDistortion: { value: 0.25 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    }),
    [texture]
  );

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  useFrame((_, delta) => {
    if (!materialRef.current) return;
    materialRef.current.uniforms.uTime.value += delta;
    materialRef.current.uniforms.uDistortion.value = THREE.MathUtils.damp(
      materialRef.current.uniforms.uDistortion.value,
      distortionRef.current.value,
      6,
      delta
    );
    materialRef.current.uniforms.uMouse.value.lerp(mouseRef.current, 0.12);
  });

  return (
    <mesh>
      <planeGeometry args={[6.4, 4.0, 32, 32]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        uniforms={uniforms}
      />
    </mesh>
  );
}

interface LiquidDistortionProps {
  imageUrl?: string;
  caption?: string;
}

export function LiquidDistortion({
  imageUrl = "/catalog/campaign-portal-back.jpg",
  caption = "LIQUID CHROME // GLSL UV DISPLACEMENT",
}: LiquidDistortionProps) {
  const { reducedMotion, isMobile, lowPower } = useUniverse();
  const containerRef = useRef<HTMLDivElement>(null);
  const distortionRef = useRef({ value: 0.2 });
  const mouseRef = useRef(new THREE.Vector2(0.5, 0.5));

  useEffect(() => {
    if (reducedMotion || !containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        distortionRef.current,
        { value: 0.12 },
        {
          value: 1.0,
          ease: "sine.inOut",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top 85%",
            end: "bottom 15%",
            scrub: true,
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const updatePointer = (clientX: number, clientY: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    mouseRef.current.set(
      (clientX - rect.left) / rect.width,
      1 - (clientY - rect.top) / rect.height
    );
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY)}
      onTouchMove={(e) => {
        const t = e.touches[0];
        if (t) updatePointer(t.clientX, t.clientY);
      }}
      className="relative h-[44svh] min-h-[280px] w-full touch-pan-y overflow-hidden border border-industrial/30 bg-obsidian sm:h-[56svh] sm:min-h-[340px]"
    >
      {reducedMotion ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt={caption} className="h-full w-full object-cover" />
      ) : (
        <Canvas
          camera={{ position: [0, 0, 3.1], fov: 45 }}
          dpr={isMobile || lowPower ? [1, 1.25] : [1, 1.5]}
        >
          <LiquidPlane
            imageUrl={imageUrl}
            distortionRef={distortionRef}
            mouseRef={mouseRef}
          />
        </Canvas>
      )}
      <div className="pointer-events-none absolute bottom-4 left-4 bg-obsidian/80 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-chrome">
        {caption}
      </div>
    </div>
  );
}
