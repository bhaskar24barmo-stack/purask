import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { DemoBadge } from "@/components/ui/Badge";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Button } from "@/components/ui/Button";

const PLACEHOLDER_SLOTS = [
  {
    slot: "SLOT 01",
    category: "HEAVYWEIGHT TEE",
    note: "Product photography & specs pending",
  },
  {
    slot: "SLOT 02",
    category: "OVERSIZED HOODIE",
    note: "Product photography & specs pending",
  },
  {
    slot: "SLOT 03",
    category: "CUT & SEW LAYER",
    note: "Product photography & specs pending",
  },
  {
    slot: "SLOT 04",
    category: "STUDIO BASE",
    note: "Product photography & specs pending",
  },
];

export function FeaturedCollection() {
  return (
    <section
      aria-labelledby="featured-heading"
      className="border-t border-industrial/25 bg-obsidian py-20 sm:py-28"
    >
      <Container>
        <div className="mb-8 flex flex-col gap-4 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <SectionLabel>FEATURED COLLECTION</SectionLabel>
              <DemoBadge />
            </div>
            <h2
              id="featured-heading"
              className="font-[family-name:var(--font-display)] text-2xl font-bold uppercase tracking-[0.06em] text-bone sm:text-3xl"
            >
              CATALOGUE PREVIEW
            </h2>
          </div>
          <Button href="/shop" variant="outline" size="sm">
            VIEW SHOP PLACEHOLDER
          </Button>
        </div>

        {/* Horizontal swipe carousel on mobile (scroll-snap), 4-col grid on desktop */}
        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0 md:pb-0">
          {PLACEHOLDER_SLOTS.map((item) => (
            <Link
              key={item.slot}
              href="/shop"
              className="group flex w-[76vw] max-w-[300px] shrink-0 snap-start flex-col justify-between border border-industrial/30 bg-[#0d0d0d] p-4 transition-colors hover:border-chrome/55 md:w-auto md:max-w-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
            >
              <div className="relative flex aspect-[3/4] w-full flex-col items-center justify-center border border-dashed border-industrial/35 bg-obsidian/70 p-4 text-center">
                <DemoBadge className="mb-3" />
                <p className="font-[family-name:var(--font-display)] text-xs uppercase tracking-[0.2em] text-chrome">
                  {item.slot}
                </p>
                <p className="mt-2 text-[11px] uppercase tracking-[0.18em] text-industrial">
                  {item.note}
                </p>
              </div>

              <div className="mt-4 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.24em] text-industrial">
                  <span>{item.category}</span>
                  <span>STAGE 2</span>
                </div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-bone group-hover:text-chrome">
                  COMING SOON
                </p>
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
