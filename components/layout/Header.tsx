"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, ShoppingBag, User, X } from "lucide-react";
import { brand } from "@/config/brand.config";
import { cn } from "@/lib/utils";
import { useUniverse } from "@/lib/universe-store";
import { EmblemSvg } from "@/components/ui/EmblemSvg";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Divider } from "@/components/ui/Divider";

const NAV_LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "Studio", href: "/studio" },
  { label: "Showroom", href: "/showroom" },
  { label: "About", href: "/about" },
];

export function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const menuOpen = openPath === pathname;
  const setMenuOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    setOpenPath((prev) => {
      const currentlyOpen = prev === pathname;
      const shouldOpen = typeof next === "function" ? next(currentlyOpen) : next;
      return shouldOpen ? pathname : null;
    });
  };
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const { cartCount, setCartOpen } = useUniverse();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Body scroll lock + Escape + Focus trap for mobile full-screen menu
  useEffect(() => {
    if (!menuOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const drawer = drawerRef.current;
    const focusables = drawer?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    const first = focusables?.[0];
    const last = focusables?.[focusables.length - 1];
    first?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenPath(null);
        menuButtonRef.current?.focus();
        return;
      }
      if (e.key === "Tab" && focusables && focusables.length > 0) {
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-colors duration-300",
          scrolled || pathname !== "/"
            ? "bg-obsidian/92 backdrop-blur-md border-b border-industrial/20"
            : "bg-gradient-to-b from-obsidian/80 via-obsidian/35 to-transparent"
        )}
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10">
          <Link
            href="/"
            aria-label={`${brand.name} Home`}
            className="flex min-h-[44px] items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
          >
            <EmblemSvg className="h-7 w-7" />
            <span className="ml-2 font-[family-name:var(--font-condensed)] text-lg font-bold uppercase tracking-[0.22em] text-bone">
              {brand.name}
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-5 lg:gap-8">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "min-h-[44px] inline-flex items-center text-xs font-semibold uppercase tracking-[0.25em] transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone",
                    active ? "text-bone" : "text-chrome hover:text-bone"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/account"
              aria-label="Account"
              className="inline-flex h-11 w-11 items-center justify-center text-chrome hover:text-bone transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
            >
              <User className="h-5 w-5" strokeWidth={1.6} />
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Cart (${cartCount} items)`}
              className="relative inline-flex h-11 w-11 cursor-pointer items-center justify-center text-chrome hover:text-bone transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
            >
              <ShoppingBag className="h-5 w-5" strokeWidth={1.6} />
              <span className="absolute right-1.5 top-2 flex h-4 min-w-[16px] items-center justify-center bg-bone px-1 text-[9px] font-bold text-obsidian tabular-nums">
                {cartCount}
              </span>
            </button>

            <button
              ref={menuButtonRef}
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex h-11 w-11 items-center justify-center text-bone md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
            >
              {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-nav-drawer"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-obsidian px-6 py-6 md:hidden"
            style={{
              paddingTop: "max(1.25rem, env(safe-area-inset-top))",
              paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
            }}
          >
            <div className="flex items-center justify-between">
              <Link href="/" onClick={() => setMenuOpen(false)} className="flex items-center gap-2">
                <EmblemSvg className="h-7 w-7" />
                <span className="font-[family-name:var(--font-condensed)] text-lg font-bold uppercase tracking-[0.22em] text-bone">
                  {brand.name}
                </span>
              </Link>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => {
                  setMenuOpen(false);
                  menuButtonRef.current?.focus();
                }}
                className="inline-flex h-11 w-11 items-center justify-center text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <nav aria-label="Mobile primary" className="flex flex-col gap-2">
              {NAV_LINKS.map((item, idx) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="group flex min-h-[56px] items-center justify-between border-b border-industrial/20 py-3 font-[family-name:var(--font-display)] text-2xl uppercase tracking-[0.08em] text-bone hover:text-chrome focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
                >
                  <span>{item.label}</span>
                  <span className="font-sans text-xs tracking-[0.25em] text-industrial group-hover:text-burgundy">
                    0{idx + 1}
                  </span>
                </Link>
              ))}
              <Link
                href="/account"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[48px] items-center justify-between py-2 text-xs font-semibold uppercase tracking-[0.25em] text-chrome hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
              >
                <span>Account</span>
                <span>→</span>
              </Link>
              <Link
                href="/cart"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[48px] items-center justify-between py-2 text-xs font-semibold uppercase tracking-[0.25em] text-chrome hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
              >
                <span>Cart ({cartCount})</span>
                <span>→</span>
              </Link>
            </nav>

            <div className="space-y-4">
              <Divider />
              <div className="flex items-center justify-between">
                <SectionLabel>{brand.established}</SectionLabel>
                <SectionLabel className="text-industrial">{brand.tagline}</SectionLabel>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
