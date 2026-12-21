"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Camera, Search, Sparkles } from "lucide-react";
import { brand } from "@/config/brand.config";
import { PRODUCT_CATEGORIES } from "@/lib/catalog";
import { IMAGE_REGISTRY } from "@/lib/image-registry";
import { useUniverse } from "@/lib/universe-store";
import { Container } from "@/components/ui/Container";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { ProductCard } from "./ProductCard";
import { Footer } from "@/components/layout/Footer";
import { ShowcaseTimeline } from "@/components/effects/ShowcaseTimeline";
import { ThreeDParallax } from "@/components/effects/ThreeDParallax";
import { VenomButton } from "@/components/effects/VenomButton";

const CATEGORY_IMAGES: Record<string, string> = {
  "Oversized T-shirts": IMAGE_REGISTRY.products.oversizedTee,
  "Premium Hoodies": IMAGE_REGISTRY.products.hoodieCategory,
  "Streetwear Jackets": IMAGE_REGISTRY.products.techwearHero,
  "Cargo Pants": IMAGE_REGISTRY.products.cargoBaggy,
  "Baggy Jeans": IMAGE_REGISTRY.products.womenStreet,
  Sweatshirts: IMAGE_REGISTRY.products.minimalistTee,
  "Co-ord Sets & Tracksuits": IMAGE_REGISTRY.campaigns.darkLuxury,
  Accessories: IMAGE_REGISTRY.details.flatlayPack,
  "Limited Edition Drops": IMAGE_REGISTRY.products.vintageGrunge,
};

export function StorefrontSections() {
  const router = useRouter();
  const { products, banners } = useUniverse();
  const [query, setQuery] = useState("");
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterMsg, setNewsletterMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [archiveItems, setArchiveItems] = useState<
    Array<{ id: string; name: string; category: string; image?: string }>
  >([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/tryon/products.json")
      .then((r) => r.json())
      .then((d: { products?: Array<{ id: string; name: string; category: string; image?: string }> }) => {
        if (!cancelled && d.products) setArchiveItems(d.products);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const newDrops = products.filter((p) => p.isNewArrival).slice(0, 4);
  const newDropIds = new Set(newDrops.map((p) => p.id));
  const bestsellers = products
    .filter((p) => !newDropIds.has(p.id) && !p.isLimitedDrop)
    .slice(0, 4);
  const limitedDrops = products.filter((p) => p.isLimitedDrop).slice(0, 4);
  const activeBanner = banners.find((b) => b.active);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  };

  return (
    <div id="main-store" className="relative z-20 border-t border-industrial/30 bg-obsidian text-bone">
      {activeBanner && (
        <div className="border-b border-industrial/25 bg-graphite px-4 py-2.5 text-center text-[10px] font-semibold uppercase tracking-[0.26em] text-chrome">
          <span className="text-bone">{activeBanner.title}</span> — {activeBanner.subtitle}
        </div>
      )}

      {/* 02. HERO — BEYOND THE ORDINARY. */}
      <section className="border-b border-industrial/20 pb-14 pt-24 sm:pb-24 sm:pt-32">
        <Container>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <SectionLabel>{brand.established} {"//"} CONCRETE & CHROME</SectionLabel>
              <h2 className="font-[family-name:var(--font-condensed)] text-5xl font-bold uppercase leading-[0.92] tracking-[0.06em] text-bone sm:text-7xl">
                {brand.tagline}
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-chrome">
                A NEW EXPRESSION OF STREET CULTURE. DESIGNED TO STAND APART.
              </p>

              <form onSubmit={handleSearch} className="flex max-w-md border border-industrial/40 bg-graphite/60">
                <label htmlFor="store-hero-search" className="sr-only">
                  Search PURASK products
                </label>
                <input
                  id="store-hero-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="SEARCH TEES, HOODIES, CARGOS..."
                  className="min-h-[46px] flex-1 bg-transparent px-4 text-xs uppercase tracking-[0.18em] text-bone placeholder:text-industrial focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Search store"
                  className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 bg-bone px-4 text-[10px] font-bold uppercase tracking-[0.24em] text-obsidian hover:bg-chrome"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>SEARCH</span>
                </button>
              </form>

              <div className="flex flex-wrap gap-3 pt-1">
                <VenomButton href="/shop" variant="bone">
                  <span>EXPLORE COLLECTION</span>
                  <ArrowRight className="h-4 w-4" />
                </VenomButton>
                <VenomButton href="/studio" variant="chrome">
                  <Sparkles className="h-4 w-4" />
                  <span>ENTER PURASK STUDIO</span>
                </VenomButton>
              </div>
            </div>

            <div className="lg:col-span-5">
              <ThreeDParallax />
            </div>
          </div>
        </Container>
      </section>

      {/* MOBILE-FIRST 50 DESIGNS ARCHIVE RAIL */}
      {archiveItems.length > 0 && (
        <section className="border-b border-industrial/20 py-10 sm:py-16">
          <Container>
            <div className="mb-5 flex items-end justify-between gap-3">
              <div className="space-y-1">
                <SectionLabel>02B // 50-GARMENT ARCHIVE</SectionLabel>
                <h3 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em] sm:text-4xl">
                  50 DESIGNS ({archiveItems.length})
                </h3>
              </div>
              <Link
                href="/catalogue"
                className="shrink-0 border border-bone/50 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-bone hover:bg-bone hover:text-obsidian"
              >
                VIEW ALL 50 →
              </Link>
            </div>
            <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-5 md:overflow-visible">
              {archiveItems.slice(0, 15).map((item) => (
                <div
                  key={item.id}
                  className="w-[46vw] shrink-0 snap-start border border-industrial/25 bg-graphite/40 md:w-auto"
                >
                  <Link href={`/catalogue`} className="block aspect-[3/4] overflow-hidden bg-bone/95">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image ?? `/tryon/photos/${item.id}.jpg`}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-contain p-2"
                    />
                  </Link>
                  <div className="space-y-1.5 p-2.5">
                    <p className="text-[9px] uppercase tracking-[0.18em] text-chrome">
                      {item.category}
                    </p>
                    <p className="line-clamp-1 font-[family-name:var(--font-condensed)] text-sm font-bold uppercase text-bone">
                      {item.name}
                    </p>
                    <Link
                      href={`/live-fit?archiveId=${item.id}`}
                      className="inline-flex min-h-[32px] w-full items-center justify-center gap-1 border border-bone/50 text-[9px] font-bold uppercase tracking-[0.18em] text-bone hover:bg-bone hover:text-obsidian"
                    >
                      <Camera className="h-3 w-3" /> TRY LIVE
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* 2. NEW DROP */}
      <section className="border-b border-industrial/20 py-16 sm:py-20">
        <Container>
          <div className="mb-8 flex items-end justify-between gap-4">
            <div className="space-y-2">
              <SectionLabel>03 // NEW COLLECTION</SectionLabel>
              <h3 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.06em] sm:text-4xl">
                THE NEW DROP.
              </h3>
            </div>
            <Link
              href="/shop?filter=new"
              className="text-xs font-semibold uppercase tracking-[0.22em] text-chrome hover:text-bone"
            >
              VIEW ALL →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            {newDrops.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        </Container>
      </section>

      {/* 3. SHOP BY CATEGORY */}
      <section className="border-b border-industrial/20 py-16 sm:py-20">
        <Container>
          <div className="mb-8 space-y-2">
            <SectionLabel>03 // CATEGORIES</SectionLabel>
            <h3 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.06em] sm:text-4xl">
              SHOP BY CATEGORY
            </h3>
          </div>
          <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 no-scrollbar sm:grid sm:grid-cols-4 sm:gap-4 sm:overflow-visible sm:pb-0">
            {PRODUCT_CATEGORIES.map((cat) => (
              <Link
                key={cat}
                href={`/shop?category=${encodeURIComponent(cat)}`}
                className="group relative aspect-[4/5] w-[62vw] shrink-0 snap-start overflow-hidden border border-industrial/25 bg-graphite sm:w-auto"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={CATEGORY_IMAGES[cat] ?? IMAGE_REGISTRY.campaigns.darkLuxury}
                  alt={cat}
                  loading="lazy"
                  className="h-full w-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105 group-hover:opacity-100"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian/90 via-obsidian/20 to-transparent" />
                <div className="absolute inset-x-3 bottom-3">
                  <p className="font-[family-name:var(--font-condensed)] text-base font-bold uppercase tracking-[0.08em] text-bone sm:text-lg">
                    {cat}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* 4. BESTSELLERS */}
      <section className="border-b border-industrial/20 py-16 sm:py-20">
        <Container>
          <div className="mb-8 flex items-end justify-between gap-4">
            <div className="space-y-2">
              <SectionLabel>04 // CURATED</SectionLabel>
              <h3 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.06em] sm:text-4xl">
                BESTSELLERS
              </h3>
            </div>
            <Link
              href="/shop?sort=bestselling"
              className="text-xs font-semibold uppercase tracking-[0.22em] text-chrome hover:text-bone"
            >
              SHOP BESTSELLERS →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            {bestsellers.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        </Container>
      </section>

      {/* 5. THE PURASK EDIT — 8-Effect Visual Showcase & Editorial Campaign */}
      <ShowcaseTimeline />
      <section className="border-b border-industrial/20 py-14 sm:py-24">
        <Container>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="relative aspect-[16/10] overflow-hidden border border-industrial/25 lg:col-span-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={IMAGE_REGISTRY.campaigns.neonVoid}
                alt="The PURASK Edit editorial campaign"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-obsidian/85 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 right-6">
                <SectionLabel>05 // THE PURASK EDIT</SectionLabel>
                <h3 className="mt-2 font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.06em] sm:text-5xl">
                  CONCRETE & CHROME
                </h3>
              </div>
            </div>
            <div className="flex flex-col justify-between border border-industrial/25 bg-graphite/50 p-6 lg:col-span-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={IMAGE_REGISTRY.details.fleece}
                alt="Heavyweight fabric detail"
                className="aspect-square w-full border border-industrial/20 object-cover"
              />
              <div className="mt-5 space-y-3">
                <p className="text-xs leading-relaxed text-chrome">
                  480 GSM brushed fleece, raw selvedge denim, and articulated
                  technical outerwear crafted for permanence.
                </p>
                <Link
                  href="/shop"
                  className="inline-flex min-h-[44px] items-center text-xs font-semibold uppercase tracking-[0.24em] text-bone underline underline-offset-4"
                >
                  EXPLORE THE ARCHIVE →
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 6. CUSTOMIZE YOUR STYLE */}
      <section className="border-b border-industrial/20 bg-graphite/35 py-16 sm:py-24">
        <Container>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <SectionLabel>06 // PURASK STUDIO</SectionLabel>
              <h3 className="font-[family-name:var(--font-condensed)] text-4xl font-bold uppercase tracking-[0.06em] sm:text-6xl">
                CUSTOMIZE YOUR STYLE
              </h3>
              <p className="text-sm leading-relaxed text-chrome">
                Select your base silhouette, switch garment colours, add custom
                typography, place PURASK sigils or upload your own artwork across
                front and back—then save your design configuration directly to
                your bag.
              </p>
              <div className="pt-2">
                <Link
                  href="/studio"
                  className="inline-flex min-h-[48px] items-center gap-2 bg-bone px-7 text-xs font-bold uppercase tracking-[0.26em] text-obsidian hover:bg-chrome"
                >
                  <span>LAUNCH CUSTOMIZATION STUDIO</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:col-span-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={IMAGE_REGISTRY.products.teeWhiteBack}
                alt="Custom print back view"
                className="aspect-square w-full border border-industrial/25 object-cover"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={IMAGE_REGISTRY.details.starEmbroidery}
                alt="PURASK custom embroidery mark"
                className="aspect-square w-full border border-industrial/25 object-cover"
              />
            </div>
          </div>
        </Container>
      </section>

      {/* 08. LIVE VIRTUAL TRY-ON */}
      <section className="border-b border-industrial/20 bg-graphite/25 py-12 sm:py-20">
        <Container>
          <div className="grid grid-cols-1 items-center gap-8 border border-industrial/30 bg-obsidian p-6 sm:p-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <SectionLabel>08 // PURASK LIVE FIT</SectionLabel>
              <h3 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.06em] sm:text-5xl">
                LIVE VIRTUAL TRY-ON
              </h3>
              <p className="max-w-xl text-sm leading-relaxed text-chrome">
                Preview PURASK upper-body, lower-body, and full-body co-ord
                silhouettes directly over your live camera feed using local,
                privacy-first MediaPipe pose tracking—zero footage uploaded.
              </p>
              <VenomButton href="/live-fit" variant="burgundy">
                <Camera className="h-4 w-4" />
                <span>OPEN FITTING ROOM</span>
              </VenomButton>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-[10px] uppercase tracking-[0.18em] text-chrome lg:col-span-5">
              <div className="border border-industrial/25 bg-graphite/40 p-4">
                <p className="font-bold text-bone">UPPER BODY</p>
                <p className="mt-1 text-industrial">Tees & Hoodies</p>
              </div>
              <div className="border border-industrial/25 bg-graphite/40 p-4">
                <p className="font-bold text-bone">LOWER BODY</p>
                <p className="mt-1 text-industrial">Cargos & Denim</p>
              </div>
              <div className="border border-industrial/25 bg-graphite/40 p-4">
                <p className="font-bold text-bone">FULL SET</p>
                <p className="mt-1 text-industrial">Co-ord Sets</p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 09. LIMITED EDITION ARCHIVE */}
      <section className="border-b border-industrial/20 py-16 sm:py-20">
        <Container>
          <div className="mb-8 flex items-end justify-between gap-4">
            <div className="space-y-2">
              <SectionLabel>09 // LIMITED EDITION</SectionLabel>
              <h3 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.06em] sm:text-4xl">
                THE ARCHIVE.
              </h3>
            </div>
            <Link
              href="/shop?category=Limited%20Edition%20Drops"
              className="text-xs font-semibold uppercase tracking-[0.22em] text-chrome hover:text-bone"
            >
              VIEW DROPS →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            {limitedDrops.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        </Container>
      </section>

      {/* 10. BRAND MANIFESTO */}
      <section className="border-b border-industrial/20 py-16 sm:py-24">
        <Container>
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={IMAGE_REGISTRY.campaigns.portalBack}
                alt="PURASK brand manifesto"
                className="aspect-[16/10] w-full border border-industrial/25 object-cover"
              />
            </div>
            <div className="space-y-4 lg:col-span-7">
              <SectionLabel>10 // BRAND MANIFESTO</SectionLabel>
              <h3 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.06em] sm:text-5xl">
                {brand.secondaryLine}
              </h3>
              <p className="text-sm leading-relaxed text-chrome">
                Born in 2026 for independent street culture, PURASK merges
                architectural minimalism with rebellious self-expression—uniting
                curated dark-luxury drops with an open customization studio.
              </p>
              <Link
                href="/about"
                className="inline-flex min-h-[44px] items-center text-xs font-semibold uppercase tracking-[0.24em] text-bone underline underline-offset-4"
              >
                READ FULL MANIFESTO →
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* 11. NEWSLETTER */}
      <section className="border-b border-industrial/20 bg-graphite/30 py-14 sm:py-20">
        <Container>
          <div className="mx-auto max-w-xl space-y-4 text-center">
            <SectionLabel>11 // DISPATCH</SectionLabel>
            <h3 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.06em] sm:text-5xl">
              ENTER THE PURASK WORLD.
            </h3>
            <p className="text-xs leading-relaxed text-chrome">
              Receive drop dispatches and studio releases.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const clean = newsletterEmail.trim();
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
                  setNewsletterMsg({
                    ok: false,
                    text: "Enter a valid email address.",
                  });
                  return;
                }
                setNewsletterMsg({
                  ok: true,
                  text: "Email validated locally. Live newsletter provider is not yet connected.",
                });
              }}
              className="flex border border-industrial/40 bg-obsidian"
            >
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="ENTER YOUR EMAIL"
                className="min-h-[46px] flex-1 bg-transparent px-4 text-xs uppercase tracking-[0.18em] text-bone placeholder:text-industrial focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[46px] cursor-pointer bg-bone px-5 text-[10px] font-bold uppercase tracking-[0.22em] text-obsidian hover:bg-chrome"
              >
                SUBSCRIBE
              </button>
            </form>
            {newsletterMsg && (
              <p
                className={
                  newsletterMsg.ok
                    ? "text-[11px] uppercase tracking-[0.16em] text-chrome"
                    : "text-[11px] uppercase tracking-[0.16em] text-burgundy-hover"
                }
              >
                {newsletterMsg.text}
              </p>
            )}
          </div>
        </Container>
      </section>

      {/* 12. FOOTER */}
      <Footer />
    </div>
  );
}
