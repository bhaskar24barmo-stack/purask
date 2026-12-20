"use client";

import { usePathname } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/universe/CartDrawer";
import type { ReactNode } from "react";

export function LayoutChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isUniverse = pathname === "/";

  return (
    <>
      {!isUniverse && <Header />}
      <main id="main-content" className="flex-1">
        {children}
      </main>
      {!isUniverse && <Footer />}
      <CartDrawer />
    </>
  );
}
