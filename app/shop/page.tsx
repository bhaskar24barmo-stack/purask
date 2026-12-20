"use client";

import { PROTOTYPE_PRODUCTS } from "@/lib/catalog";
import { useUniverse } from "@/lib/universe-store";
import { Container } from "@/components/ui/Container";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { DemoBadge } from "@/components/ui/Badge";
import { ProductInspectorModal } from "@/components/universe/ProductInspectorModal";

export default function ShopPage() {
  const { setSelectedProduct } = useUniverse();

  return (
    <section className="min-h-[calc(100svh-4rem)] bg-obsidian pb-20 pt-28 text-bone">
      <Container>
        <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <SectionLabel>PURASK ORIGINALS</SectionLabel>
              <DemoBadge />
            </div>
            <h1 className="font-[family-name:var(--font-condensed)] text-4xl font-bold uppercase tracking-[0.06em] sm:text-6xl">
              PROTOTYPE CATALOGUE
            </h1>
          </div>
          <p className="max-w-sm text-xs uppercase tracking-[0.18em] text-industrial">
            Click any piece to launch the rotatable 3D inspector and add to your
            demo bag.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PROTOTYPE_PRODUCTS.map((prod) => (
            <button
              key={prod.id}
              type="button"
              onClick={() => setSelectedProduct(prod)}
              className="group flex cursor-pointer flex-col justify-between border border-industrial/30 bg-graphite/50 p-5 text-left transition-colors hover:border-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.26em] text-industrial">
                  <span>{prod.code}</span>
                  <span>{prod.availability}</span>
                </div>
                <div className="flex aspect-[3/4] items-center justify-center border border-dashed border-industrial/35 bg-obsidian/80 p-4 text-center">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-chrome group-hover:text-bone">
                    LAUNCH 3D PREVIEW →
                  </span>
                </div>
                <h2 className="font-[family-name:var(--font-condensed)] text-xl font-bold uppercase tracking-[0.06em] text-bone">
                  {prod.name}
                </h2>
                <p className="text-xs text-chrome/80">{prod.category}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-industrial/25 pt-3 text-[10px] uppercase tracking-[0.24em]">
                <span className="text-chrome">{prod.priceDisplay}</span>
                <span className="text-bone group-hover:underline">INSPECT</span>
              </div>
            </button>
          ))}
        </div>
      </Container>
      <ProductInspectorModal />
    </section>
  );
}
