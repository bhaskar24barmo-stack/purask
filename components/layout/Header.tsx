"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { brand } from "@/config/brand.config";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui/Logo";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Divider } from "@/components/ui/Divider";
import { useUniverse } from "@/lib/universe-store";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "50 Archive", href: "/catalogue" },
  { label: "Men", href: "/shop?gender=men" },
  { label: "Women", href: "/shop?gender=women" },
  { label: "New Arrivals", href: "/shop?filter=new" },
  { label: "Lookbook", href: "/lookbook" },
  { label: "Customize", href: "/studio" },
  { label: "Live Fit", href: "/live-fit" },
  { label: "About", href: "/about" },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const menuOpen = openPath === pathname;
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const { cartCount, setCartOpen, wishlistIds } = useUniverse();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const drawer = drawerRef.current;
    const focusables = drawer?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])'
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

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    setSearchOpen(false);
    setOpenPath(null);
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  };

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-colors duration-300",
          scrolled || pathname !== "/"
            ? "bg-obsidian/92 backdrop-blur-md border-b border-industrial/20"
            : "bg-gradient-to-b from-obsidian/85 via-obsidian/40 to-transparent"
        )}
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            aria-label={`${brand.name} Home`}
            className="flex min-h-[44px] items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
          >
            <Logo variant="wordmark" className="h-5 w-auto max-w-[140px] sm:h-6" />
          </Link>

          <nav aria-label="Primary" className="hidden xl:flex items-center gap-5">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={cn(
                    "min-h-[44px] inline-flex items-center text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone",
                    active ? "text-bone" : "text-chrome hover:text-bone"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Toggle search"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center text-chrome hover:text-bone"
            >
              <Search className="h-4 w-4" />
            </button>

            <Link
              href="/account?tab=wishlist"
              aria-label={`Wishlist (${wishlistIds.length})`}
              className="relative inline-flex h-10 w-10 items-center justify-center text-chrome hover:text-bone"
            >
              <Heart className="h-4 w-4" />
              {wishlistIds.length > 0 && (
                <span className="absolute right-1 top-1.5 flex h-3.5 min-w-[14px] items-center justify-center bg-burgundy px-1 text-[8px] font-bold text-bone tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <Link
              href="/account"
              aria-label="Account"
              className="inline-flex h-10 w-10 items-center justify-center text-chrome hover:text-bone"
            >
              <User className="h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Cart (${cartCount} items)`}
              className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center text-chrome hover:text-bone"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="absolute right-1 top-1.5 flex h-4 min-w-[16px] items-center justify-center bg-bone px-1 text-[9px] font-bold text-obsidian tabular-nums">
                {cartCount}
              </span>
            </button>

            <button
              ref={menuButtonRef}
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setOpenPath((prev) => (prev === pathname ? null : pathname))}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center text-bone xl:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Inline Search Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.form
              onSubmit={submitSearch}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-industrial/20 bg-obsidian px-4 py-3"
            >
              <div className="mx-auto flex max-w-2xl border border-industrial/35 bg-graphite">
                <input
                  type="search"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="SEARCH OVERSIZED TEES, HOODIES, CARGOS..."
                  className="min-h-[42px] flex-1 bg-transparent px-3 text-xs uppercase tracking-[0.18em] text-bone placeholder:text-industrial focus:outline-none"
                />
                <button
                  type="submit"
                  className="bg-bone px-4 text-[10px] font-bold uppercase tracking-[0.22em] text-obsidian"
                >
                  GO
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-obsidian px-6 py-6 xl:hidden"
            style={{
              paddingTop: "max(1.25rem, env(safe-area-inset-top))",
              paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
            }}
          >
            <div className="flex items-center justify-between">
              <Link href="/" onClick={() => setOpenPath(null)}>
                <Logo variant="wordmark" className="h-6 w-auto" />
              </Link>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => {
                  setOpenPath(null);
                  menuButtonRef.current?.focus();
                }}
                className="inline-flex h-11 w-11 items-center justify-center text-bone"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <nav aria-label="Mobile primary" className="my-6 flex flex-col gap-1">
              {NAV_LINKS.map((item, idx) => (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setOpenPath(null)}
                  className="flex min-h-[48px] items-center justify-between border-b border-industrial/20 py-2 font-[family-name:var(--font-condensed)] text-2xl uppercase tracking-[0.08em] text-bone hover:text-chrome"
                >
                  <span>{item.label}</span>
                  <span className="font-sans text-xs tracking-[0.25em] text-industrial">
                    0{idx + 1}
                  </span>
                </Link>
              ))}
              <Link
                href="/admin"
                onClick={() => setOpenPath(null)}
                className="flex min-h-[44px] items-center justify-between py-2 text-xs font-semibold uppercase tracking-[0.22em] text-industrial hover:text-bone"
              >
                <span>Admin Dashboard</span>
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
