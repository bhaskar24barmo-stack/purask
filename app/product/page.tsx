"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Camera, Heart, Ruler, ShieldCheck, Sliders, Truck, ZoomIn } from "lucide-react";
import { SizeAssistModal } from "@/components/LiveFit/SizeAssistModal";
import { formatInr } from "@/lib/catalog";
import { useUniverse } from "@/lib/universe-store";
import { isProductTryOnCompatible } from "@/features/live-fit/garments/garmentCompatibility";
import { Container } from "@/components/ui/Container";
import { DemoBadge } from "@/components/ui/Badge";
import { PhotoSculpture3D } from "@/components/3d/PhotoSculpture3D";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductInspectorModal } from "@/components/universe/ProductInspectorModal";
import { cn } from "@/lib/utils";

function ProductDetailContent() {
  const params = useSearchParams();
  const router = useRouter();
  const { products, addToCart, wishlistIds, toggleWishlist } = useUniverse();

  const productId = params.get("id");
  const product = useMemo(
    () => products.find((p) => p.id === productId) ?? products[0],
    [products, productId]
  );

  const gallery = [
    { label: "MAIN", src: product.images.main },
    { label: "FRONT", src: product.images.front },
    { label: "BACK", src: product.images.back },
    { label: "DETAIL", src: product.images.detail },
    { label: "LIFESTYLE", src: product.images.lifestyle },
  ];

  const [activeMedia, setActiveMedia] = useState<number | "3d">(0);
  const [zoomed, setZoomed] = useState(false);
  const [colorIdx, setColorIdx] = useState(0);
  const [size, setSize] = useState(
    product.sizes.includes("M") ? "M" : product.sizes[0]
  );
  const [qty, setQty] = useState(1);
  const [sizeAssistOpen, setSizeAssistOpen] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinStatus, setPinStatus] = useState("");

  const activeColor = product.colors[colorIdx] ?? product.colors[0];
  const wished = wishlistIds.includes(product.id);
  const tryOnCompatible = isProductTryOnCompatible(product);
  const related = products.filter((p) => p.id !== product.id).slice(0, 4);

  return (
    <section className="min-h-screen bg-obsidian pb-20 pt-24 text-bone">
      <Container>
        <div className="mb-6 flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] text-industrial">
          <Link href="/" className="hover:text-bone">HOME</Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-bone">SHOP</Link>
          <span>/</span>
          <span className="text-bone">{product.code}</span>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Gallery + 3D Toggle */}
          <div className="space-y-3 lg:col-span-7">
            <div className="relative aspect-[4/5] w-full overflow-hidden border border-industrial/30 bg-graphite">
              {activeMedia === "3d" ? (
                <Canvas camera={{ position: [0, 0.3, 3.2], fov: 40 }} dpr={[1, 1.5]}>
                  <color attach="background" args={["#121212"]} />
                  <ambientLight intensity={0.65} />
                  <directionalLight position={[4, 6, 4]} intensity={1.8} color="#F1F0EC" />
                  <PhotoSculpture3D
                    frontUrl={product.images.main}
                    backUrl={product.images.back}
                    scale={1.1}
                    showPedestal={false}
                  />
                  <OrbitControls enableZoom={false} enablePan={false} />
                </Canvas>
              ) : (
                <button
                  type="button"
                  onClick={() => setZoomed((z) => !z)}
                  aria-label="Toggle image zoom"
                  className="relative h-full w-full cursor-zoom-in overflow-hidden"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={gallery[activeMedia]?.src ?? product.images.main}
                    alt={`${product.name} ${gallery[activeMedia]?.label ?? ""}`}
                    className={cn(
                      "h-full w-full object-cover transition-transform duration-300",
                      zoomed ? "scale-150 cursor-zoom-out" : "scale-100"
                    )}
                  />
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-obsidian/80 px-2.5 py-1 text-[9px] uppercase tracking-[0.22em] text-chrome">
                    <ZoomIn className="h-3.5 w-3.5" />
                    {zoomed ? "RESET ZOOM" : "CLICK TO ZOOM"}
                  </span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-6 gap-2">
              {gallery.map((g, idx) => (
                <button
                  key={g.label}
                  type="button"
                  onClick={() => {
                    setActiveMedia(idx);
                    setZoomed(false);
                  }}
                  className={cn(
                    "relative aspect-square cursor-pointer overflow-hidden border",
                    activeMedia === idx
                      ? "border-bone"
                      : "border-industrial/30 opacity-70 hover:opacity-100"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.src} alt={g.label} className="h-full w-full object-cover" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => setActiveMedia("3d")}
                className={cn(
                  "flex aspect-square cursor-pointer items-center justify-center border bg-obsidian text-[10px] font-bold uppercase tracking-[0.22em]",
                  activeMedia === "3d"
                    ? "border-bone text-bone"
                    : "border-industrial/30 text-chrome hover:border-chrome"
                )}
              >
                3D VIEW
              </button>
            </div>
          </div>

          {/* Info & Purchase Controls */}
          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-2 border-b border-industrial/25 pb-5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-chrome">
                  {product.collection} {"//"} {product.code}
                </span>
                <DemoBadge />
              </div>
              <h1 className="font-[family-name:var(--font-condensed)] text-4xl font-bold uppercase tracking-[0.05em]">
                {product.name}
              </h1>
              <p className="text-xl font-semibold tracking-[0.08em] text-bone">
                {formatInr(product.priceInr)}{" "}
                <span className="text-xs font-normal uppercase text-industrial">
                  (DEMO PRICE · INCL. TAXES)
                </span>
              </p>
            </div>

            <p className="text-sm leading-relaxed text-chrome">{product.description}</p>
            <p className="text-xs uppercase tracking-[0.2em] text-industrial">
              {product.fabricNote} · {product.stockDemo} UNITS ({product.availability})
            </p>

            {/* Colour */}
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-[0.26em] text-industrial">
                COLOUR: <span className="text-bone">{activeColor.name}</span>
              </p>
              <div className="flex gap-2.5">
                {product.colors.map((c, idx) => (
                  <button
                    key={c.name}
                    type="button"
                    aria-label={`Colour ${c.name}`}
                    onClick={() => setColorIdx(idx)}
                    className={cn(
                      "h-9 w-9 cursor-pointer border",
                      colorIdx === idx ? "border-bone ring-1 ring-bone" : "border-industrial/40"
                    )}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            {/* Size + Size Assist */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[10px] uppercase tracking-[0.26em] text-industrial">
                  SELECT SIZE
                </p>
                <button
                  type="button"
                  onClick={() => setSizeAssistOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1 text-[10px] uppercase tracking-[0.2em] text-bone underline"
                >
                  <Ruler className="h-3.5 w-3.5" /> SIZE ASSIST
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    className={cn(
                      "min-h-[44px] cursor-pointer border text-xs font-semibold uppercase tracking-[0.2em]",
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

            {/* Quantity */}
            <div className="flex items-center gap-4">
              <span className="text-[10px] uppercase tracking-[0.26em] text-industrial">
                QTY
              </span>
              <div className="flex items-center border border-industrial/35">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="h-10 w-10 cursor-pointer text-chrome hover:text-bone"
                >
                  -
                </button>
                <span className="w-10 text-center text-xs tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="h-10 w-10 cursor-pointer text-chrome hover:text-bone"
                >
                  +
                </button>
              </div>
            </div>

            {/* CTAs */}
            <div className="space-y-2.5 pt-2">
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    addToCart(product, activeColor.name, activeColor.hex, size, qty)
                  }
                  className="min-h-[48px] flex-1 cursor-pointer bg-bone text-xs font-bold uppercase tracking-[0.26em] text-obsidian hover:bg-chrome"
                >
                  ADD TO BAG
                </button>
                <button
                  type="button"
                  aria-label="Toggle wishlist"
                  onClick={() => toggleWishlist(product.id)}
                  className={cn(
                    "inline-flex h-12 w-12 cursor-pointer items-center justify-center border",
                    wished ? "border-bone bg-bone text-obsidian" : "border-industrial/40 text-chrome"
                  )}
                >
                  <Heart className="h-5 w-5" fill={wished ? "currentColor" : "none"} />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  addToCart(product, activeColor.name, activeColor.hex, size, qty);
                  router.push("/checkout");
                }}
                className="min-h-[48px] w-full cursor-pointer border border-chrome/60 text-xs font-semibold uppercase tracking-[0.26em] text-bone hover:border-bone"
              >
                BUY NOW (SANDBOX CHECKOUT)
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                {tryOnCompatible ? (
                  <Link
                    href={`/live-fit?id=${product.id}&color=${encodeURIComponent(activeColor.name)}&size=${encodeURIComponent(size)}`}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 border border-burgundy bg-burgundy/20 text-[10px] font-bold uppercase tracking-[0.2em] text-bone hover:bg-burgundy"
                  >
                    <Camera className="h-3.5 w-3.5" /> TRY IT ON
                  </Link>
                ) : (
                  <span className="inline-flex min-h-[44px] items-center justify-center gap-1.5 border border-industrial/25 text-[10px] font-semibold uppercase tracking-[0.18em] text-industrial">
                    <Camera className="h-3.5 w-3.5" /> TRY-ON N/A
                  </span>
                )}
                <Link
                  href="/studio"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 border border-industrial/40 text-[10px] font-semibold uppercase tracking-[0.2em] text-chrome hover:border-bone hover:text-bone"
                >
                  <Sliders className="h-3.5 w-3.5" /> CUSTOMIZE
                </Link>
              </div>
            </div>

            <div className="space-y-3 border-t border-industrial/25 pt-4 text-xs text-chrome">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = pinInput.trim();
                  if (/^\d{6}$/.test(clean)) {
                    setPinStatus(`Estimated dispatch in 24h to PIN ${clean} (3–5 days, Demo).`);
                  } else {
                    setPinStatus("Enter a valid 6-digit Indian PIN code.");
                  }
                }}
                className="flex border border-industrial/35 bg-graphite/50"
              >
                <input
                  type="text"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="CHECK DELIVERY PIN (6 DIGITS)"
                  className="min-h-[38px] flex-1 bg-transparent px-3 text-[10px] uppercase tracking-[0.18em] text-bone placeholder:text-industrial focus:outline-none"
                />
                <button
                  type="submit"
                  className="border-l border-industrial/35 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-bone hover:bg-bone hover:text-obsidian"
                >
                  CHECK
                </button>
              </form>
              {pinStatus && <p className="text-[11px] text-bone">{pinStatus}</p>}

              <div className="grid grid-cols-2 gap-2 border border-industrial/25 bg-graphite/35 p-3 text-[10px] uppercase tracking-[0.16em]">
                <div><span className="text-industrial">FABRIC:</span> {product.fabricNote}</div>
                <div><span className="text-industrial">COLLECTION:</span> {product.collection}</div>
                <div><span className="text-industrial">FIT:</span> BOXY STREETWEAR</div>
                <div><span className="text-industrial">EXCHANGE:</span> 7-DAY EASY (DEMO)</div>
              </div>

              <p className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-industrial" />
                Free shipping across India on orders over ₹4,999 (₹199 flat below).
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-industrial" />
                Razorpay / UPI integration architecture ready (Sandbox Prototype).
              </p>
            </div>
          </div>
        </div>

        {/* You May Also Like */}
        <div className="mt-20 border-t border-industrial/25 pt-14">
          <h2 className="mb-8 font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.06em]">
            YOU MAY ALSO LIKE
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </Container>
      <ProductInspectorModal />
      <SizeAssistModal
        open={sizeAssistOpen}
        onClose={() => setSizeAssistOpen(false)}
        onApplySize={(s) => setSize(s)}
      />
    </section>
  );
}

export default function ProductPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-obsidian pt-28 text-center text-xs uppercase tracking-[0.25em] text-chrome">
          LOADING PRODUCT...
        </div>
      }
    >
      <ProductDetailContent />
    </Suspense>
  );
}
