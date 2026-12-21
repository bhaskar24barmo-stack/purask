"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Camera, Grid2x2, Home, PackageCheck, ShoppingBag } from "lucide-react";
import { useUniverse } from "@/lib/universe-store";
import { cn } from "@/lib/utils";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { cartCount, setCartOpen, portalEntered } = useUniverse();

  // Hide on Live Fit (full-screen camera UI) and while Opening Portal is closed on /
  if (pathname === "/live-fit") return null;
  if (pathname === "/" && !portalEntered) return null;

  const items = [
    { label: "HOME", href: "/", icon: Home },
    { label: "50 DROPS", href: "/catalogue", icon: Grid2x2 },
    { label: "LIVE FIT", href: "/live-fit", icon: Camera, accent: true },
    { label: "ORDERS", href: "/account#orders", icon: PackageCheck },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-industrial/30 bg-obsidian/95 backdrop-blur-md md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex min-h-[56px] flex-col items-center justify-center gap-1 text-[9px] font-semibold uppercase tracking-[0.16em] transition-colors",
              active
                ? "text-bone"
                : item.accent
                ? "text-burgundy-hover"
                : "text-chrome/75 hover:text-bone"
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{item.label}</span>
          </Link>
        );
      })}

      <button
        type="button"
        onClick={() => setCartOpen(true)}
        className="relative flex min-h-[56px] cursor-pointer flex-col items-center justify-center gap-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-chrome/80 hover:text-bone"
      >
        <div className="relative">
          <ShoppingBag className="h-4 w-4" />
          {cartCount > 0 && (
            <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center bg-bone px-1 text-[9px] font-bold text-obsidian">
              {cartCount}
            </span>
          )}
        </div>
        <span>BAG</span>
      </button>
    </nav>
  );
}
