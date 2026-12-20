import Link from "next/link";
import { brand } from "@/config/brand.config";
import { Container } from "@/components/ui/Container";
import { Divider } from "@/components/ui/Divider";
import { Logo } from "@/components/ui/Logo";
import { SectionLabel } from "@/components/ui/SectionLabel";

export function Footer() {
  return (
    <footer className="border-t border-industrial/25 bg-obsidian pb-24 pt-16 text-bone md:pb-14">
      <Container>
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <div className="w-48 sm:w-56">
              <Logo variant="lockup" className="h-auto w-full" />
            </div>
            <p className="font-[family-name:var(--font-display)] text-sm uppercase tracking-[0.22em] text-bone">
              {brand.tagline}
            </p>
            <p className="max-w-sm text-xs leading-relaxed tracking-[0.12em] text-chrome uppercase">
              {brand.secondaryLine}
            </p>

            {/* Barcode-style PURASK detail */}
            <div className="pt-2">
              <div
                aria-hidden="true"
                className="flex h-6 w-40 items-stretch gap-[2px] opacity-60"
              >
                {[3, 1, 2, 1, 4, 1, 2, 3, 1, 1, 3, 2, 1, 4, 2, 1, 2, 1, 3].map(
                  (w, i) => (
                    <span
                      key={i}
                      className="bg-chrome"
                      style={{ width: `${w * 2}px` }}
                    />
                  )
                )}
              </div>
              <p className="mt-1.5 text-[9px] uppercase tracking-[0.35em] text-industrial">
                {brand.name} — {brand.established}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div className="space-y-4">
              <SectionLabel>Identities</SectionLabel>
              <ul className="space-y-2.5 text-xs uppercase tracking-[0.18em] text-chrome">
                <li>
                  <Link href={brand.divisions.originals.href} className="inline-flex min-h-[36px] items-center hover:text-bone">
                    {brand.divisions.originals.label}
                  </Link>
                </li>
                <li>
                  <Link href={brand.divisions.studio.href} className="inline-flex min-h-[36px] items-center hover:text-bone">
                    {brand.divisions.studio.label}
                  </Link>
                </li>
                <li>
                  <Link href="/showroom" className="inline-flex min-h-[36px] items-center hover:text-bone">
                    Showroom
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-4">
              <SectionLabel>Brand</SectionLabel>
              <ul className="space-y-2.5 text-xs uppercase tracking-[0.18em] text-chrome">
                <li>
                  <Link href="/about" className="inline-flex min-h-[36px] items-center hover:text-bone">
                    About
                  </Link>
                </li>
                <li>
                  <Link href="/account" className="inline-flex min-h-[36px] items-center hover:text-bone">
                    Account
                  </Link>
                </li>
                <li>
                  <Link href="/cart" className="inline-flex min-h-[36px] items-center hover:text-bone">
                    Cart
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-2 space-y-4 sm:col-span-1">
              <SectionLabel>Dispatch</SectionLabel>
              {/* Newsletter UI only — not connected yet (Stage 4 connects backend) */}
              <div className="space-y-2">
                <label htmlFor="footer-email" className="sr-only">
                  Email for updates (coming in Stage 4)
                </label>
                <div className="flex border border-industrial/35 bg-obsidian">
                  <input
                    id="footer-email"
                    type="email"
                    disabled
                    placeholder="EMAIL (STAGE 4)"
                    className="min-h-[44px] w-full bg-transparent px-3 text-[11px] uppercase tracking-[0.18em] text-chrome placeholder:text-industrial focus:outline-none disabled:cursor-not-allowed"
                  />
                  <button
                    type="button"
                    disabled
                    className="min-h-[44px] border-l border-industrial/35 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-industrial disabled:cursor-not-allowed"
                  >
                    SOON
                  </button>
                </div>
                <p className="text-[10px] tracking-[0.12em] text-industrial">
                  Newsletter signups activate in Stage 4.
                </p>
              </div>
              <div className="pt-2 text-[11px] uppercase tracking-[0.2em] text-industrial">
                <span>IG: @PURASK.OFFICIAL (PLACEHOLDER)</span>
              </div>
            </div>
          </div>
        </div>

        <Divider className="my-10" />

        <div className="flex flex-col items-start justify-between gap-4 text-[10px] uppercase tracking-[0.24em] text-industrial sm:flex-row sm:items-center">
          <p>
            © 2026 {brand.name}
            {brand.registered ? "®" : ""}. ALL RIGHTS RESERVED.
          </p>
          <p>{brand.descriptor.join(" / ")}</p>
        </div>
      </Container>
    </footer>
  );
}
