"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import {
  PRODUCT_CATEGORIES,
  PROTOTYPE_COLORS,
  type GenderFilter,
} from "@/lib/catalog";
import { useUniverse } from "@/lib/universe-store";
import { Container } from "@/components/ui/Container";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { DemoBadge } from "@/components/ui/Badge";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductInspectorModal } from "@/components/universe/ProductInspectorModal";
import { cn } from "@/lib/utils";

type SortMode = "featured" | "newest" | "price-asc" | "price-desc" | "bestselling";

function ShopContent() {
  const searchParams = useSearchParams();
  const { products } = useUniverse();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [category, setCategory] = useState<string>(
    searchParams.get("category") ?? "ALL"
  );
  const [gender, setGender] = useState<GenderFilter>(
    (searchParams.get("gender") as GenderFilter) ?? "all"
  );
  const [onlyNew, setOnlyNew] = useState(searchParams.get("filter") === "new");
  const [sizeFilter, setSizeFilter] = useState("ALL");
  const [colorFilter, setColorFilter] = useState("ALL");
  const [maxPrice, setMaxPrice] = useState(8000);
  const [sort, setSort] = useState<SortMode>(
    (searchParams.get("sort") as SortMode) ?? "featured"
  );
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.category} ${p.collection} ${p.description} ${p.code}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (category !== "ALL" && p.category !== category) return false;
      if (gender !== "all" && p.gender !== gender && p.gender !== "unisex") {
        return false;
      }
      if (onlyNew && !p.isNewArrival) return false;
      if (sizeFilter !== "ALL" && !p.sizes.includes(sizeFilter)) return false;
      if (
        colorFilter !== "ALL" &&
        !p.colors.some((c) => c.name === colorFilter)
      ) {
        return false;
      }
      if (p.priceInr > maxPrice) return false;
      return true;
    });

    const sorted = [...list];
    if (sort === "price-asc") sorted.sort((a, b) => a.priceInr - b.priceInr);
    else if (sort === "price-desc") sorted.sort((a, b) => b.priceInr - a.priceInr);
    else if (sort === "newest")
      sorted.sort((a, b) => Number(Boolean(b.isNewArrival)) - Number(Boolean(a.isNewArrival)));
    else if (sort === "bestselling")
      sorted.sort((a, b) => Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller)));
    return sorted;
  }, [products, query, category, gender, onlyNew, sizeFilter, colorFilter, maxPrice, sort]);

  const resetAll = () => {
    setQuery("");
    setCategory("ALL");
    setGender("all");
    setOnlyNew(false);
    setSizeFilter("ALL");
    setColorFilter("ALL");
    setMaxPrice(8000);
    setSort("featured");
  };

  return (
    <section className="min-h-[calc(100svh-4rem)] bg-obsidian pb-20 pt-24 text-bone">
      <Container>
        <div className="mb-8 flex flex-col gap-4 border-b border-industrial/25 pb-6 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <SectionLabel>PURASK ORIGINALS</SectionLabel>
              <DemoBadge />
            </div>
            <h1 className="font-[family-name:var(--font-condensed)] text-4xl font-bold uppercase tracking-[0.06em] sm:text-6xl">
              ALL COLLECTIONS
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex border border-industrial/35 bg-graphite/60">
              <label htmlFor="shop-search" className="sr-only">
                Search products
              </label>
              <input
                id="shop-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="SEARCH PRODUCTS..."
                className="min-h-[42px] w-48 bg-transparent px-3 text-xs uppercase tracking-[0.16em] text-bone placeholder:text-industrial focus:outline-none sm:w-64"
              />
              <span className="inline-flex items-center px-3 text-industrial">
                <Search className="h-4 w-4" />
              </span>
            </div>

            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 border border-industrial/35 bg-graphite/60 px-4 text-[10px] font-semibold uppercase tracking-[0.22em] text-bone hover:border-bone"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>FILTERS</span>
            </button>

            <label htmlFor="shop-sort" className="sr-only">
              Sort products
            </label>
            <select
              id="shop-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortMode)}
              className="min-h-[42px] border border-industrial/35 bg-graphite px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-bone focus:outline-none"
            >
              <option value="featured">SORT: FEATURED</option>
              <option value="newest">SORT: NEWEST</option>
              <option value="bestselling">SORT: BESTSELLING</option>
              <option value="price-asc">PRICE: LOW TO HIGH</option>
              <option value="price-desc">PRICE: HIGH TO LOW</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategory("ALL")}
            className={cn(
              "min-h-[38px] shrink-0 cursor-pointer border px-3.5 text-[10px] font-semibold uppercase tracking-[0.2em]",
              category === "ALL"
                ? "border-bone bg-bone text-obsidian"
                : "border-industrial/30 text-chrome hover:border-chrome"
            )}
          >
            ALL ({products.length})
          </button>
          {PRODUCT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "min-h-[38px] shrink-0 cursor-pointer border px-3.5 text-[10px] font-semibold uppercase tracking-[0.2em]",
                category === cat
                  ? "border-bone bg-bone text-obsidian"
                  : "border-industrial/30 text-chrome hover:border-chrome"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Expandable Filter Panel */}
        {filtersOpen && (
          <div className="mb-8 grid grid-cols-1 gap-6 border border-industrial/30 bg-graphite/40 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-[0.24em] text-industrial">
                GENDER
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(["all", "men", "women", "unisex"] as GenderFilter[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={cn(
                      "min-h-[34px] cursor-pointer border px-3 text-[10px] uppercase tracking-[0.18em]",
                      gender === g
                        ? "border-bone bg-bone text-obsidian"
                        : "border-industrial/30 text-chrome"
                    )}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-[0.24em] text-industrial">
                SIZE
              </p>
              <div className="flex flex-wrap gap-1.5">
                {["ALL", "XS", "S", "M", "L", "XL"].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSizeFilter(s)}
                    className={cn(
                      "min-h-[34px] cursor-pointer border px-2.5 text-[10px] uppercase tracking-[0.18em]",
                      sizeFilter === s
                        ? "border-bone bg-bone text-obsidian"
                        : "border-industrial/30 text-chrome"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-[0.24em] text-industrial">
                COLOUR
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setColorFilter("ALL")}
                  className={cn(
                    "min-h-[34px] cursor-pointer border px-2.5 text-[10px] uppercase",
                    colorFilter === "ALL"
                      ? "border-bone bg-bone text-obsidian"
                      : "border-industrial/30 text-chrome"
                  )}
                >
                  ALL
                </button>
                {PROTOTYPE_COLORS.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setColorFilter(c.name)}
                    className={cn(
                      "min-h-[34px] cursor-pointer border px-2.5 text-[10px] uppercase",
                      colorFilter === c.name
                        ? "border-bone bg-bone text-obsidian"
                        : "border-industrial/30 text-chrome"
                    )}
                  >
                    {c.name.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.24em] text-industrial">
                <span>MAX PRICE: ₹{maxPrice.toLocaleString("en-IN")}</span>
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex cursor-pointer items-center gap-1 text-bone hover:underline"
                >
                  <X className="h-3 w-3" /> RESET
                </button>
              </div>
              <input
                type="range"
                min={1500}
                max={8000}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-bone"
              />
              <label className="flex items-center gap-2 pt-1 text-[10px] uppercase tracking-[0.2em] text-chrome">
                <input
                  type="checkbox"
                  checked={onlyNew}
                  onChange={(e) => setOnlyNew(e.target.checked)}
                />
                NEW ARRIVALS ONLY
              </label>
            </div>
          </div>
        )}

        {/* Results */}
        {filtered.length === 0 ? (
          <div className="border border-industrial/25 bg-graphite/30 p-12 text-center">
            <p className="text-sm uppercase tracking-[0.24em] text-chrome">
              NO PRODUCTS MATCH YOUR FILTERS
            </p>
            <button
              type="button"
              onClick={resetAll}
              className="mt-4 cursor-pointer border border-bone px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.22em] text-bone"
            >
              CLEAR FILTERS
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        )}
      </Container>
      <ProductInspectorModal />
    </section>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-obsidian pt-28 text-center text-xs uppercase tracking-[0.25em] text-chrome">
          LOADING STORE...
        </div>
      }
    >
      <ShopContent />
    </Suspense>
  );
}
