import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface BadgeProps {
  children: ReactNode;
  variant?: "demo" | "chrome" | "burgundy";
  className?: string;
}

export function Badge({ children, variant = "chrome", className }: BadgeProps) {
  const styles = {
    demo: "bg-burgundy/20 text-bone border-burgundy/60",
    chrome: "bg-bone/5 text-chrome border-chrome/30",
    burgundy: "bg-burgundy text-bone border-burgundy",
  }[variant];

  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-1 border text-[10px] font-semibold uppercase tracking-[0.26em] leading-none",
        styles,
        className
      )}
    >
      {children}
    </span>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <Badge variant="demo" className={className}>
      DEMO / COMING SOON
    </Badge>
  );
}
