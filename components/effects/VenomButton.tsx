"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface VenomButtonProps {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
  variant?: "bone" | "burgundy" | "chrome";
}

export function VenomButton({
  children,
  href,
  onClick,
  className,
  variant = "bone",
}: VenomButtonProps) {
  const [active, setActive] = useState(false);
  const [offset, setOffset] = useState({ x: 50, y: 50 });

  const handlePointer = (clientX: number, clientY: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    setOffset({
      x: Math.round(((clientX - rect.left) / rect.width) * 100),
      y: Math.round(((clientY - rect.top) / rect.height) * 100),
    });
  };

  const baseClass = cn(
    "group relative inline-flex min-h-[46px] items-center justify-center overflow-visible px-6 py-3 text-[11px] font-bold uppercase tracking-[0.24em] transition-transform duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone",
    variant === "bone" && "bg-bone text-obsidian hover:bg-chrome",
    variant === "burgundy" && "border border-burgundy bg-burgundy text-bone hover:bg-burgundy-hover",
    variant === "chrome" && "border border-chrome/60 bg-obsidian text-bone hover:border-bone",
    className
  );

  const tendrilColor = variant === "burgundy" ? "#791e29" : "#c8c8c8";
  const dx = (offset.x - 50) * 0.16;
  const dy = (offset.y - 50) * 0.16;

  const content = (
    <>
      {/* Procedural SVG Venom Tendrils */}
      <svg
        aria-hidden="true"
        viewBox="0 0 220 72"
        className={cn(
          "pointer-events-none absolute -inset-3 h-[calc(100%+24px)] w-[calc(100%+24px)] transition-opacity duration-300",
          active ? "opacity-90" : "opacity-0"
        )}
        preserveAspectRatio="none"
      >
        <path
          d={`M18,22 Q${8 + dx},${10 + dy} 2,4 M200,18 Q${212 + dx},${8 + dy} 218,3 M24,52 Q${10 + dx},${64 + dy} 4,69 M196,54 Q${210 + dx},${62 + dy} 217,68 M110,12 Q${110 + dx * 1.4},${2 + dy} 112,0`}
          fill="none"
          stroke={tendrilColor}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </>
  );

  const handlers = {
    onMouseEnter: () => setActive(true),
    onMouseLeave: () => setActive(false),
    onFocus: () => setActive(true),
    onBlur: () => setActive(false),
    onMouseMove: (e: React.MouseEvent<HTMLElement>) =>
      handlePointer(e.clientX, e.clientY, e.currentTarget),
    onTouchStart: (e: React.TouchEvent<HTMLElement>) => {
      setActive(true);
      const t = e.touches[0];
      if (t) handlePointer(t.clientX, t.clientY, e.currentTarget);
    },
    onTouchEnd: () => setActive(false),
  };

  if (href) {
    return (
      <Link href={href} className={baseClass} {...handlers}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={baseClass} {...handlers}>
      {content}
    </button>
  );
}
