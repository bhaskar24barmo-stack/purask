"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { formatInr, type PuraskProduct } from "@/lib/catalog";
import { useUniverse } from "@/lib/universe-store";

gsap.registerPlugin(ScrollTrigger);

function SpiralCard({
  product,
  index,
  total,
  orbitOffsetRef,
  onHover,
  onSelect,
}: {
  product: PuraskProduct;
  index: number;
  total: number;
  orbitOffsetRef: React.MutableRefObject<{ angle: number }>;
  onHover: (p: PuraskProduct | null) => void;
  onSelect: (id: string) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const texture = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load(product.images.main);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [product.images.main]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const baseAngle = (index / total) * Math.PI * 2 + orbitOffsetRef.current.angle;
    const radius = hovered ? 3.55 : 3.25;
    const x = Math.cos(baseAngle) * radius;
    const z = Math.sin(baseAngle) * radius;
    const y = (index - total / 2) * 0.32;

    meshRef.current.position.x = THREE.MathUtils.damp(meshRef.current.position.x, x, 8, delta);
    meshRef.current.position.y = THREE.MathUtils.damp(meshRef.current.position.y, y, 8, delta);
    meshRef.current.position.z = THREE.MathUtils.damp(meshRef.current.position.z, z, 8, delta);
    meshRef.current.lookAt(0, y, 0);
    meshRef.current.rotateY(Math.PI);

    const s = hovered ? 1.16 : 1.0;
    meshRef.current.scale.setScalar(
      THREE.MathUtils.damp(meshRef.current.scale.x, s, 8, delta)
    );
  });

  return (
    <mesh
      ref={meshRef}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        onHover(product);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        onHover(null);
        document.body.style.cursor = "";
      }}
      onClick={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "";
        onSelect(product.id);
      }}
    >
      <planeGeometry args={[1.2, 1.55]} />
      <meshStandardMaterial
        map={texture}
        side={THREE.DoubleSide}
        roughness={0.5}
        metalness={0.15}
      />
    </mesh>
  );
}

export function SpiralGallery() {
  const router = useRouter();
  const { products, reducedMotion, isMobile, lowPower } = useUniverse();
  const containerRef = useRef<HTMLDivElement>(null);
  const orbitOffsetRef = useRef({ angle: 0 });
  const [hoveredProduct, setHoveredProduct] = useState<PuraskProduct | null>(null);

  const items = useMemo(() => products.slice(0, 8), [products]);

  useEffect(() => {
    if (reducedMotion || !containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.to(orbitOffsetRef.current, {
        angle: Math.PI * 1.5,
        ease: "none",
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.5,
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      className="relative h-[52svh] min-h-[340px] w-full touch-pan-y overflow-hidden border border-industrial/30 bg-obsidian sm:h-[70svh] sm:min-h-[440px]"
    >
      {reducedMotion ? (
        <div className="grid h-full grid-cols-2 gap-3 p-4 sm:grid-cols-4">
          {items.slice(0, 4).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => router.push(`/product?id=${p.id}`)}
              className="relative cursor-pointer overflow-hidden border border-industrial/30"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.images.main} alt={p.name} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      ) : (
        <Canvas
          camera={{ position: [0, 0.3, 6.4], fov: isMobile ? 54 : 44 }}
          dpr={isMobile || lowPower ? [1, 1.25] : [1, 1.5]}
        >
          <color attach="background" args={["#080808"]} />
          <ambientLight intensity={0.8} />
          <directionalLight position={[4, 6, 5]} intensity={1.7} color="#f1f0ec" />
          <pointLight position={[0, 0, 0]} intensity={1.4} color="#c8c8c8" />
          {items.map((product, idx) => (
            <SpiralCard
              key={product.id}
              product={product}
              index={idx}
              total={items.length}
              orbitOffsetRef={orbitOffsetRef}
              onHover={setHoveredProduct}
              onSelect={(id) => router.push(`/product?id=${id}`)}
            />
          ))}
        </Canvas>
      )}

      {/* Center Brand Headline Overlay */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[10px] font-semibold uppercase tracking-[0.32em] text-chrome">
          3D SPIRAL ARCHIVE // CLICK PIECE TO SHOP
        </span>
        <h3 className="mt-1 font-[family-name:var(--font-condensed)] text-4xl font-bold uppercase tracking-[0.08em] text-bone sm:text-6xl">
          BEYOND THE ORDINARY.
        </h3>
      </div>

      {hoveredProduct && (
        <div className="pointer-events-none absolute bottom-4 left-4 border border-chrome/40 bg-obsidian/90 px-4 py-2 text-xs uppercase">
          <p className="font-bold text-bone">{hoveredProduct.name}</p>
          <p className="text-[10px] text-chrome">
            {formatInr(hoveredProduct.priceInr)} (DEMO) · CLICK TO OPEN
          </p>
        </div>
      )}
    </div>
  );
}
