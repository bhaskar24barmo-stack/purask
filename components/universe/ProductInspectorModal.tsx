"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Camera, X } from "lucide-react";
import { PhotoSculpture3D } from "@/components/3d/PhotoSculpture3D";
import { useUniverse } from "@/lib/universe-store";
import { cn } from "@/lib/utils";

export function ProductInspectorModal() {
  const { selectedProduct, setSelectedProduct, addToCart } = useUniverse();
  const [colorIdx, setColorIdx] = useState(0);
  const [size, setSize] = useState("M");
  const [angleIdx, setAngleIdx] = useState<number | "3d">(0);

  useEffect(() => {
    if (!selectedProduct) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedProduct(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedProduct, setSelectedProduct]);

  if (!selectedProduct) return null;

  const activeColor = selectedProduct.colors[colorIdx] ?? selectedProduct.colors[0];
  const angles = [
    { label: "MAIN", src: selectedProduct.images.main },
    { label: "FRONT", src: selectedProduct.images.front },
    { label: "BACK", src: selectedProduct.images.back },
    { label: "DETAIL", src: selectedProduct.images.detail },
  ];

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-6">
      <div
        onClick={() => setSelectedProduct(null)}
        className="fixed inset-0 bg-obsidian/85 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={selectedProduct.name}
        className="relative z-10 grid max-h-[90svh] w-full max-w-4xl grid-cols-1 overflow-y-auto border border-industrial/35 bg-obsidian md:grid-cols-12"
      >
        <button
          type="button"
          aria-label="Close quick view"
          onClick={() => setSelectedProduct(null)}
          className="absolute right-3 top-3 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center bg-obsidian/85 text-chrome hover:text-bone"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Multi-angle Product Gallery + 3D View */}
        <div className="flex flex-col border-b border-industrial/25 bg-graphite md:col-span-6 md:border-b-0 md:border-r">
          <div className="relative aspect-[4/5] w-full overflow-hidden">
            {angleIdx === "3d" ? (
              <Canvas camera={{ position: [0, 0.3, 3.2], fov: 40 }} dpr={[1, 1.5]}>
                <color attach="background" args={["#121212"]} />
                <ambientLight intensity={0.65} />
                <directionalLight position={[4, 6, 4]} intensity={1.8} color="#F1F0EC" />
                <PhotoSculpture3D
                  frontUrl={selectedProduct.images.main}
                  backUrl={selectedProduct.images.back}
                  scale={1.1}
                  showPedestal={false}
                />
                <OrbitControls enableZoom={false} enablePan={false} />
              </Canvas>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={angles[angleIdx]?.src ?? selectedProduct.images.main}
                alt={selectedProduct.name}
                className="h-full w-full object-cover"
              />
            )}
          </div>
          <div className="grid grid-cols-5 gap-1 p-2">
            {angles.map((a, idx) => (
              <button
                key={a.label}
                type="button"
                onClick={() => setAngleIdx(idx)}
                className={cn(
                  "cursor-pointer border py-1.5 text-[9px] font-semibold uppercase tracking-[0.2em]",
                  angleIdx === idx
                    ? "border-bone bg-bone text-obsidian"
                    : "border-industrial/30 text-chrome"
                )}
              >
                {a.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setAngleIdx("3d")}
              className={cn(
                "cursor-pointer border py-1.5 text-[9px] font-semibold uppercase tracking-[0.2em]",
                angleIdx === "3d"
                  ? "border-bone bg-bone text-obsidian"
                  : "border-industrial/30 text-chrome"
              )}
            >
              3D
            </button>
          </div>
        </div>

        {/* Details & Actions */}
        <div className="flex flex-col justify-between p-6 md:col-span-6 md:p-8">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-chrome">
                {selectedProduct.code}
              </span>
              <span className="border border-industrial/40 px-2 py-0.5 text-[9px] uppercase tracking-[0.24em] text-industrial">
                {selectedProduct.availability}
              </span>
            </div>

            <h2 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.06em] text-bone">
              {selectedProduct.name}
            </h2>

            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-chrome">
              {selectedProduct.priceDisplay}
            </p>

            <p className="text-xs leading-relaxed text-chrome/85">
              {selectedProduct.description}
            </p>

            <div className="space-y-2 pt-2">
              <p className="text-[10px] uppercase tracking-[0.26em] text-industrial">
                COLOR: <span className="text-bone">{activeColor.name}</span>
              </p>
              <div className="flex items-center gap-2.5">
                {selectedProduct.colors.map((c, idx) => (
                  <button
                    key={c.name}
                    type="button"
                    aria-label={`Select color ${c.name}`}
                    onClick={() => setColorIdx(idx)}
                    className={cn(
                      "h-8 w-8 cursor-pointer border",
                      colorIdx === idx ? "border-bone ring-1 ring-bone" : "border-industrial/40"
                    )}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <p className="text-[10px] uppercase tracking-[0.26em] text-industrial">
                SIZE
              </p>
              <div className="grid grid-cols-4 gap-2">
                {selectedProduct.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    className={cn(
                      "min-h-[38px] cursor-pointer border text-xs font-semibold uppercase",
                      size === s
                        ? "border-bone bg-bone text-obsidian"
                        : "border-industrial/35 text-chrome"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-2.5 border-t border-industrial/25 pt-4">
            <button
              type="button"
              onClick={() => {
                addToCart(selectedProduct, activeColor.name, activeColor.hex, size);
                setSelectedProduct(null);
              }}
              className="min-h-[46px] w-full cursor-pointer bg-bone text-xs font-bold uppercase tracking-[0.26em] text-obsidian hover:bg-chrome"
            >
              ADD TO BAG
            </button>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href={`/live-fit?id=${selectedProduct.id}`}
                onClick={() => setSelectedProduct(null)}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 border border-burgundy bg-burgundy/20 text-[10px] font-bold uppercase tracking-[0.18em] text-bone hover:bg-burgundy"
              >
                <Camera className="h-3.5 w-3.5" /> TRY IT ON LIVE
              </Link>
              <Link
                href={`/product?id=${selectedProduct.id}`}
                onClick={() => setSelectedProduct(null)}
                className="inline-flex min-h-[40px] items-center justify-center border border-industrial/40 text-[10px] font-semibold uppercase tracking-[0.18em] text-chrome hover:border-bone hover:text-bone"
              >
                FULL DETAILS →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
