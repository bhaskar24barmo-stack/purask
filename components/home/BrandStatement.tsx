import { brand } from "@/config/brand.config";
import { Container } from "@/components/ui/Container";
import { Divider } from "@/components/ui/Divider";
import { Logo } from "@/components/ui/Logo";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Button } from "@/components/ui/Button";

export function BrandStatement() {
  return (
    <section
      aria-labelledby="brand-statement-heading"
      className="border-t border-industrial/25 bg-[#0b0b0b] py-20 sm:py-28"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="flex items-center gap-4">
              <SectionLabel accent>{brand.established}</SectionLabel>
              <span className="text-[10px] uppercase tracking-[0.28em] text-industrial">
                {brand.descriptor.join(" / ")}
              </span>
            </div>

            <h2
              id="brand-statement-heading"
              className="font-[family-name:var(--font-display)] text-2xl font-extrabold uppercase leading-tight tracking-[0.05em] text-bone sm:text-4xl lg:text-5xl"
            >
              {brand.tagline}
            </h2>

            <p className="max-w-2xl text-sm leading-relaxed text-chrome sm:text-base">
              Built for independent street culture — dark concrete architecture,
              heavyweight garments, and a custom studio where every piece is
              engineered without compromise.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button href="/shop" variant="primary">
                SHOP COLLECTION
              </Button>
              <Button href="/studio" variant="outline">
                CREATE YOUR OWN
              </Button>
            </div>
          </div>

          <div className="flex flex-col items-start justify-center lg:col-span-4 lg:items-end">
            <Divider className="mb-8 lg:hidden" />
            <div className="flex flex-col items-start gap-4 lg:items-end">
              <Logo variant="mark" className="h-24 w-24 sm:h-28 sm:w-28" />
              <SectionLabel className="text-industrial">
                {brand.secondaryLine}
              </SectionLabel>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
