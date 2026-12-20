import { brand } from "@/config/brand.config";
import { Container } from "@/components/ui/Container";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { DemoBadge } from "@/components/ui/Badge";
import { Divider } from "@/components/ui/Divider";
import { Button } from "@/components/ui/Button";

interface PlaceholderPageProps {
  eyebrow: string;
  title: string;
  stage: string;
  description: string;
}

export function PlaceholderPage({
  eyebrow,
  title,
  stage,
  description,
}: PlaceholderPageProps) {
  return (
    <section className="flex min-h-[calc(100svh-4rem)] items-center bg-obsidian pb-20 pt-28">
      <Container>
        <div className="max-w-2xl space-y-6 border border-industrial/30 bg-[#0d0d0d] p-6 sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionLabel accent>{eyebrow}</SectionLabel>
            <DemoBadge />
          </div>

          <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold uppercase tracking-[0.06em] text-bone sm:text-5xl">
            {title}
          </h1>

          <p className="text-sm leading-relaxed text-chrome sm:text-base">
            {description}
          </p>

          <Divider />

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-industrial">
              STATUS: {stage.startsWith("STAGE") ? `COMING IN ${stage}` : stage} — {brand.name}
            </p>
            <Button href="/" variant="outline" size="sm">
              BACK TO HOME
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
