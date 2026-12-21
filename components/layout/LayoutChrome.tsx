"use client";

import { usePathname } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { CartDrawer } from "@/components/universe/CartDrawer";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function LayoutChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isLiveFit = pathname === "/live-fit";

  return (
    <>
      {!isHome && !isLiveFit && <Header />}
      <main
        id="main-content"
        className={cn(
          "flex-1",
          !isLiveFit && "pb-[calc(3.75rem+env(safe-area-inset-bottom))] md:pb-0"
        )}
      >
        {children}
      </main>
      {!isHome && !isLiveFit && <Footer />}
      <MobileBottomNav />
      <CartDrawer />
    </>
  );
}
