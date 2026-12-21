"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Camera, Search, X } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { PhotoTryOnStudio } from "@/components/LiveFit/PhotoTryOnStudio";
import type { TryOnRegion } from "@/services/tryOnProvider";
import { cn } from "@/lib/utils";

function mapArchiveCategoryToRegion(cat: string): TryOnRegion {
  if (cat === "bottom" || cat === "skirt") return "lower-body";
  if (cat === "dress") return "full-body";
  return "upper-body";
}

interface TryOnCatalogProduct {
  id: string;
  name: string;
  category: string;
  template: string;
  model: string;
  image?: string;
  cutoutImage?: string;
  baseColor: string;
  sizeScale: Record<string, number>;
  status: string;
  notes: string;
  tryOnEnabled?: boolean;
}

const CATEGORIES = ["all", "top", "outerwear", "bottom", "dress", "skirt"] as const;

export default function FiftyProductCataloguePage() {
  const [items, setItems] = useState<TryOnCatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<TryOnCatalogProduct | null>(null);
  const [selectedSize, setSelectedSize] = useState("M");
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    fetch("/tryon/products.json")
      .then((r) => r.json())
      .then((data: { products?: TryOnCatalogProduct[] }) => {
        if (!cancelled) {
          setItems(data.products ?? []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.id.toLowerCase().includes(q) &&
        !p.template.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, category, query]);

  return (
    <section className="min-h-screen bg-obsidian pb-20 pt-24 text-bone">
      <Container>
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-industrial/25 pb-6 md:flex-row md:items-end">
          <div>
            <SectionLabel>PURASK // 50-GARMENT ARCHIVE</SectionLabel>
            <h1 className="mt-1 font-[family-name:var(--font-condensed)] text-4xl font-bold uppercase tracking-[0.06em] sm:text-6xl">
              PRODUCT CATALOGUE ({filtered.length})
            </h1>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <div className="flex items-center border border-industrial/40 bg-graphite/60 px-3">
              <Search className="h-4 w-4 text-industrial" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="SEARCH 50 GARMENTS..."
                className="min-h-[42px] w-full bg-transparent px-2.5 text-xs uppercase tracking-[0.16em] text-bone placeholder:text-industrial focus:outline-none sm:w-64"
              />
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="mb-6 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "min-h-[36px] cursor-pointer border px-3.5 text-[10px] font-semibold uppercase tracking-[0.2em]",
                category === cat
                  ? "border-bone bg-bone text-obsidian"
                  : "border-industrial/35 text-chrome hover:border-chrome"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[3/4] animate-pulse border border-industrial/20 bg-graphite/50"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
            {filtered.map((item) => {
              const imgSrc = item.image ?? `/tryon/photos/${item.id}.jpg`;
              const isBroken = brokenIds[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelected(item);
                    setSelectedSize("M");
                  }}
                  className="group flex cursor-pointer flex-col border border-industrial/25 bg-graphite/40 text-left transition-colors hover:border-bone"
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-bone/95">
                    {isBroken ? (
                      <div className="flex h-full w-full items-center justify-center bg-graphite p-4 text-center text-[10px] uppercase tracking-[0.2em] text-industrial">
                        IMAGE UNAVAILABLE
                      </div>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={imgSrc}
                        alt={item.name}
                        loading="lazy"
                        onError={() =>
                          setBrokenIds((prev) => ({ ...prev, [item.id]: true }))
                        }
                        className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                    <span
                      className="absolute right-2 top-2 h-3.5 w-3.5 border border-obsidian/40"
                      style={{ backgroundColor: item.baseColor }}
                      title={item.baseColor}
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-3">
                    <div>
                      <p className="text-[9px] uppercase tracking-[0.2em] text-industrial">
                        {item.category} · {item.id}
                      </p>
                      <h2 className="mt-0.5 line-clamp-2 font-[family-name:var(--font-condensed)] text-base font-bold uppercase tracking-[0.04em] text-bone sm:text-lg">
                        {item.name}
                      </h2>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </Container>

      {/* Product Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-obsidian/90 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            className="relative grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-y-auto border border-chrome/40 bg-obsidian md:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close product details"
              onClick={() => setSelected(null)}
              className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center bg-obsidian/80 text-bone"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="aspect-[3/4] bg-bone/95 md:col-span-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selected.image ?? `/tryon/photos/${selected.id}.jpg`}
                alt={selected.name}
                className="h-full w-full object-contain p-4"
              />
            </div>

            <div className="flex flex-col justify-between space-y-5 p-6 md:col-span-7">
              <div className="space-y-3">
                <p className="text-[10px] uppercase tracking-[0.24em] text-chrome">
                  {selected.category} {"//"} {selected.id}
                </p>
                <h2 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase">
                  {selected.name}
                </h2>
                <div className="flex items-center gap-2 text-xs text-chrome">
                  <span>BASE COLOR:</span>
                  <span
                    className="inline-block h-4 w-4 border border-chrome/50"
                    style={{ backgroundColor: selected.baseColor }}
                  />
                  <span>{selected.baseColor}</span>
                </div>

                <div className="space-y-2 pt-2">
                  <p className="text-[10px] uppercase tracking-[0.24em] text-industrial">
                    SIZE (SCALE {selected.sizeScale[selectedSize] ?? 1.0}×)
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {Object.keys(selected.sizeScale).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSelectedSize(sz)}
                        className={cn(
                          "min-h-[38px] cursor-pointer border text-xs font-semibold uppercase",
                          selectedSize === sz
                            ? "border-bone bg-bone text-obsidian"
                            : "border-industrial/35 text-chrome"
                        )}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                <p className="border-t border-industrial/25 pt-3 text-[11px] leading-relaxed text-industrial">
                  {selected.notes}
                </p>

                <PhotoTryOnStudio
                  key={selected.id}
                  garmentName={selected.name}
                  garmentCategory={selected.category}
                  garmentImage={selected.image ?? `/tryon/photos/${selected.id}.jpg`}
                  garmentCutout={selected.cutoutImage ?? `/tryon/cutouts/${selected.id}.png`}
                  region={mapArchiveCategoryToRegion(selected.category)}
                />
              </div>

              <div className="space-y-2">
                <Link
                  href={`/live-fit?archiveId=${selected.id}&size=${selectedSize}`}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 bg-bone px-4 text-[10px] font-bold uppercase tracking-[0.22em] text-obsidian hover:bg-chrome"
                >
                  <Camera className="h-3.5 w-3.5" /> OPEN IN LIVE CAMERA / 3D VR
                </Link>
                <div className="border border-industrial/30 bg-graphite/50 px-3 py-2 text-[10px] uppercase tracking-[0.18em] text-chrome">
                  3D TRY-ON STATUS:{" "}
                  <span className="text-bone">
                    {selected.tryOnEnabled ? "ENABLED" : "DISABLED (BLOCKOUT ASSET)"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
