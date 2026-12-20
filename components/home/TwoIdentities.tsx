import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { brand } from "@/config/brand.config";
import { Container } from "@/components/ui/Container";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Divider } from "@/components/ui/Divider";

const IDENTITIES = [
  {
    index: "01",
    label: brand.divisions.originals.label,
    href: brand.divisions.originals.href,
    tag: "CURATED DROPS",
    description:
      "Heavyweight silhouettes, cut-and-sew essentials, and limited-run graphic pieces built in obsidian and chrome.",
    cta: "EXPLORE ORIGINALS",
  },
  {
    index: "02",
    label: brand.divisions.studio.label,
    href: brand.divisions.studio.href,
    tag: "CUSTOM ATELIER",
    description:
      "Choose your base garment, upload artwork, place typography across front, back, and sleeves, and build your own.",
    cta: "ENTER STUDIO",
  },
];

export function TwoIdentities() {
  return (
    <section
      aria-labelledby="two-identities-heading"
      className="border-t border-industrial/25 bg-obsidian py-20 sm:py-28"
    >
      <Container>
        <div className="mb-10 flex flex-col gap-3 sm:mb-14 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <SectionLabel accent>TWO IDENTITIES</SectionLabel>
            <h2
              id="two-identities-heading"
              className="font-[family-name:var(--font-display)] text-2xl font-bold uppercase tracking-[0.06em] text-bone sm:text-4xl"
            >
              {brand.secondaryLine}
            </h2>
          </div>
          <SectionLabel className="text-industrial">{brand.established}</SectionLabel>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
          {IDENTITIES.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group relative flex min-h-[280px] flex-col justify-between border border-industrial/30 bg-[#0e0e0e] p-6 transition-colors duration-300 hover:border-chrome/60 hover:bg-[#131313] sm:min-h-[340px] sm:p-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
            >
              <div className="flex items-center justify-between">
                <SectionLabel>{item.tag}</SectionLabel>
                <span className="font-[family-name:var(--font-display)] text-xs tracking-[0.2em] text-industrial group-hover:text-burgundy">
                  {item.index}
                </span>
              </div>

              <div className="my-8 space-y-3">
                <h3 className="font-[family-name:var(--font-display)] text-2xl font-extrabold uppercase tracking-[0.05em] text-bone sm:text-3xl">
                  {item.label}
                </h3>
                <p className="max-w-md text-sm leading-relaxed text-chrome">
                  {item.description}
                </p>
              </div>

              <div className="space-y-4">
                <Divider />
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.25em] text-bone">
                  <span>{item.cta}</span>
                  <ArrowUpRight className="h-4 w-4 text-chrome transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-burgundy" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
