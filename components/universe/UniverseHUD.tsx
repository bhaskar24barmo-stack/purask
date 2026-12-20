"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, Menu, ShoppingBag, Volume2, VolumeX, X } from "lucide-react";
import { brand } from "@/config/brand.config";
import { PROTOTYPE_PRODUCTS, UNIVERSE_ZONES } from "@/lib/catalog";
import { useUniverse } from "@/lib/universe-store";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/utils";

const EXTRA_ROUTES = [
  { label: "Originals Shop", href: "/shop" },
  { label: "Custom Studio", href: "/studio" },
  { label: "3D Showroom", href: "/showroom" },
  { label: "About", href: "/about" },
  { label: "Account", href: "/account" },
  { label: "Cart", href: "/cart" },
];

export function UniverseHUD({
  inStore = false,
  onEnterStore,
}: {
  inStore?: boolean;
  onEnterStore?: () => void;
}) {
  const {
    portalEntered,
    activeZone,
    scrollProgress,
    jumpToZone,
    setSelectedProduct,
    cartCount,
    setCartOpen,
    muted,
    toggleMute,
  } = useUniverse();
  const [navOpen, setNavOpen] = useState(false);

  const zone = UNIVERSE_ZONES[activeZone] ?? UNIVERSE_ZONES[0];

  if (!portalEntered || inStore) return null;

  return (
    <>
      {/* TOP BAR */}
      <header
        className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-4 py-4 sm:px-8"
        style={{ paddingTop: "max(1rem, env(safe-area-inset-top))" }}
      >
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            type="button"
            onClick={() => jumpToZone(0)}
            aria-label="Return to Zone 01"
            className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
          >
            <Logo variant="wordmark" className="h-6 w-auto sm:h-7" />
          </button>
        </div>

        <div className="hidden items-center gap-2 border border-industrial/30 bg-obsidian/70 px-3 py-1.5 backdrop-blur-sm md:flex">
          <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-chrome">
            {zone.code}
          </span>
          <span className="text-industrial">/</span>
          <span className="text-[10px] uppercase tracking-[0.28em] text-bone">
            {zone.name}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          {onEnterStore && (
            <button
              type="button"
              onClick={onEnterStore}
              className="inline-flex h-11 cursor-pointer items-center gap-1.5 border border-bone bg-bone px-3 text-[10px] font-bold uppercase tracking-[0.22em] text-obsidian transition-colors hover:bg-chrome focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
            >
              <span>ENTER STORE</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute ambient sound" : "Mute ambient sound"}
            className="inline-flex h-11 min-w-[44px] cursor-pointer items-center justify-center gap-1.5 border border-industrial/30 bg-obsidian/75 px-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-chrome backdrop-blur-sm transition-colors hover:border-bone hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            <span className="hidden sm:inline">{muted ? "MUTED" : "SOUND"}</span>
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open bag (${cartCount} items)`}
            className="relative inline-flex h-11 w-11 cursor-pointer items-center justify-center border border-industrial/30 bg-obsidian/75 text-chrome backdrop-blur-sm transition-colors hover:border-bone hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
          >
            <ShoppingBag className="h-4 w-4" />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center bg-bone px-1 text-[9px] font-bold text-obsidian tabular-nums">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setNavOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center border border-industrial/30 bg-obsidian/75 text-bone backdrop-blur-sm transition-colors hover:border-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* ACTIVE ZONE NARRATIVE OVERLAY */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-20 z-20 px-4 sm:bottom-24 sm:px-8"
        style={{
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        <div className="mx-auto max-w-6xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={zone.code}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35 }}
              className="max-w-xl space-y-2.5"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.34em] text-chrome">
                {zone.code} — {zone.name}
              </p>
              <h2 className="font-[family-name:var(--font-condensed)] text-4xl font-bold uppercase leading-[0.95] tracking-[0.06em] text-bone sm:text-6xl">
                {zone.index === 0 ? brand.tagline : zone.name}
              </h2>
              <p className="text-xs leading-relaxed tracking-[0.08em] text-chrome/90 sm:text-sm">
                {zone.subtitle}
              </p>

              {/* Contextual interactive garment triggers in Collection & Store */}
              {(zone.index === 2 || zone.index === 4) && (
                <div className="pointer-events-auto flex flex-wrap gap-2 pt-2">
                  {PROTOTYPE_PRODUCTS.slice(0, zone.index === 2 ? 3 : 4).map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => setSelectedProduct(prod)}
                      className="min-h-[40px] cursor-pointer border border-chrome/40 bg-obsidian/80 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-bone backdrop-blur-sm transition-colors hover:border-bone hover:bg-bone hover:text-obsidian focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
                    >
                      {prod.code} · {prod.name.split(" ")[0]}
                    </button>
                  ))}
                </div>
              )}

              {/* Zone 06 Exit Actions */}
              {zone.index === 5 && (
                <div className="pointer-events-auto flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href="/shop"
                    className="inline-flex min-h-[44px] items-center border border-bone bg-bone px-5 text-[10px] font-bold uppercase tracking-[0.26em] text-obsidian transition-colors hover:bg-chrome"
                  >
                    SHOP ORIGINALS
                  </Link>
                  <Link
                    href="/studio"
                    className="inline-flex min-h-[44px] items-center border border-chrome/50 bg-obsidian/80 px-5 text-[10px] font-semibold uppercase tracking-[0.26em] text-bone transition-colors hover:border-bone"
                  >
                    PURASK STUDIO
                  </Link>
                  <a
                    href={`mailto:${brand.contact.email}`}
                    className="inline-flex min-h-[44px] items-center px-2 text-[10px] uppercase tracking-[0.24em] text-chrome underline underline-offset-4 hover:text-bone"
                  >
                    {brand.contact.email}
                  </a>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* BOTTOM ZONE SCRUBBER */}
      <nav
        aria-label="Universe Zones"
        className="pointer-events-auto fixed inset-x-0 bottom-0 z-30 border-t border-industrial/20 bg-obsidian/80 px-4 py-2.5 backdrop-blur-md sm:px-8"
        style={{ paddingBottom: "max(0.65rem, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
          <div className="flex flex-1 items-center gap-1 overflow-x-auto no-scrollbar sm:gap-2">
            {UNIVERSE_ZONES.map((z) => {
              const isActive = activeZone === z.index;
              return (
                <button
                  key={z.code}
                  type="button"
                  onClick={() => jumpToZone(z.index)}
                  className={cn(
                    "min-h-[38px] shrink-0 cursor-pointer px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone",
                    isActive
                      ? "bg-bone text-obsidian"
                      : "text-industrial hover:text-bone"
                  )}
                >
                  <span className="sm:hidden">0{z.index + 1}</span>
                  <span className="hidden sm:inline">
                    0{z.index + 1} {z.name.replace("THE ", "")}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hidden items-center gap-2 sm:flex">
            <div className="h-[2px] w-24 bg-industrial/30">
              <div
                className="h-full bg-bone transition-all duration-150"
                style={{ width: `${Math.round(scrollProgress * 100)}%` }}
              />
            </div>
            <span className="text-[9px] uppercase tracking-[0.24em] text-industrial tabular-nums">
              {Math.round(scrollProgress * 100)}%
            </span>
          </div>
        </div>
      </nav>

      {/* FULLSCREEN NAVIGATION OVERLAY */}
      <AnimatePresence>
        {navOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="PURASK Navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex flex-col justify-between bg-obsidian/95 p-6 backdrop-blur-md sm:p-10"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Logo variant="wordmark" className="h-7 w-auto" />
              </div>
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setNavOpen(false)}
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center text-chrome hover:text-bone"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
              <div className="space-y-3">
                <p className="text-[10px] uppercase tracking-[0.3em] text-industrial">
                  3D ZONES
                </p>
                <div className="flex flex-col gap-1">
                  {UNIVERSE_ZONES.map((z) => (
                    <button
                      key={z.code}
                      type="button"
                      onClick={() => {
                        setNavOpen(false);
                        jumpToZone(z.index);
                      }}
                      className="flex min-h-[44px] cursor-pointer items-center justify-between border-b border-industrial/20 py-2 text-left font-[family-name:var(--font-condensed)] text-2xl uppercase tracking-[0.1em] text-bone hover:text-chrome"
                    >
                      <span>{z.name}</span>
                      <span className="font-sans text-xs text-industrial">{z.code}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-[10px] uppercase tracking-[0.3em] text-industrial">
                  PAGES
                </p>
                <div className="flex flex-col gap-1">
                  {EXTRA_ROUTES.map((r) => (
                    <Link
                      key={r.href}
                      href={r.href}
                      onClick={() => setNavOpen(false)}
                      className="flex min-h-[44px] items-center justify-between border-b border-industrial/20 py-2 font-[family-name:var(--font-condensed)] text-2xl uppercase tracking-[0.1em] text-chrome hover:text-bone"
                    >
                      <span>{r.label}</span>
                      <span className="font-sans text-xs text-industrial">→</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-industrial/25 pt-4 text-[10px] uppercase tracking-[0.26em] text-industrial">
              <span>{brand.tagline}</span>
              <span>{brand.contact.email}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
