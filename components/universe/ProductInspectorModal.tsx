"use client";

import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useUniverse } from "@/lib/universe-store";
import { PhotoSculpture3D } from "@/components/3d/PhotoSculpture3D";
import { cn } from "@/lib/utils";

export function ProductInspectorModal() {
  const { selectedProduct, setSelectedProduct, addToCart } = useUniverse();
  const [colorIdx, setColorIdx] = useState(0);
  const [size, setSize] = useState("M");

  useEffect(() => {
    if (!selectedProduct) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedProduct(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedProduct, setSelectedProduct]);

  const activeColor = selectedProduct?.colors[colorIdx] ?? {
    name: "Obsidian Black",
    hex: "#080808",
  };

  return (
    <AnimatePresence>
      {selectedProduct && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedProduct(null)}
            className="fixed inset-0 bg-obsidian/85 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={selectedProduct.name}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.25 }}
            className="relative z-10 grid max-h-[90svh] w-full max-w-4xl grid-cols-1 overflow-y-auto border border-industrial/35 bg-obsidian md:grid-cols-12"
          >
            <button
              type="button"
              aria-label="Close product preview"
              onClick={() => setSelectedProduct(null)}
              className="absolute right-3 top-3 z-20 inline-flex h-11 w-11 cursor-pointer items-center justify-center bg-obsidian/80 text-chrome hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Interactive 3D Rotatable Garment Preview */}
            <div className="relative h-72 w-full border-b border-industrial/25 bg-graphite md:col-span-6 md:h-[480px] md:border-b-0 md:border-r">
              <Canvas camera={{ position: [0, 0.3, 3.2], fov: 40 }} dpr={[1, 1.5]}>
                <color attach="background" args={["#121212"]} />
                <ambientLight intensity={0.6} />
                <directionalLight position={[4, 6, 4]} intensity={1.8} color="#F1F0EC" />
                <directionalLight position={[-4, -2, -4]} intensity={0.7} color="#C8C8C8" />
                <PhotoSculpture3D
                  frontUrl={selectedProduct.images.main}
                  backUrl={selectedProduct.images.back}
                  position={[0, 0, 0]}
                  scale={1.08}
                  showPedestal={false}
                />
                <OrbitControls enableZoom={false} enablePan={false} />
              </Canvas>
              <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between text-[9px] uppercase tracking-[0.26em] text-industrial">
                <span>DRAG TO ROTATE 3D</span>
                <span>PROTOTYPE MODEL</span>
              </div>
            </div>

            {/* Product Details & Add to Cart */}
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

                <p className="text-[10px] uppercase tracking-[0.18em] text-industrial">
                  {selectedProduct.fabricNote}
                </p>

                {/* Color Selector */}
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
                          "h-9 w-9 cursor-pointer border transition-transform",
                          colorIdx === idx
                            ? "scale-105 border-bone ring-1 ring-bone"
                            : "border-industrial/40 hover:border-chrome"
                        )}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                {/* Size Selector */}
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
                          "min-h-[40px] cursor-pointer border text-xs font-semibold uppercase tracking-[0.2em] transition-colors",
                          size === s
                            ? "border-bone bg-bone text-obsidian"
                            : "border-industrial/35 text-chrome hover:border-chrome"
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-industrial/25">
                <button
                  type="button"
                  onClick={() => {
                    addToCart(
                      selectedProduct,
                      activeColor.name,
                      activeColor.hex,
                      size
                    );
                    setSelectedProduct(null);
                  }}
                  className="min-h-[48px] w-full cursor-pointer bg-bone text-xs font-bold uppercase tracking-[0.28em] text-obsidian transition-colors hover:bg-chrome focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
                >
                  ADD TO BAG (DEMO)
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
