import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface SectionLabelProps {
  children: ReactNode;
  className?: string;
  accent?: boolean;
}

export function SectionLabel({ children, className, accent = false }: SectionLabelProps) {
  return (
    <span
      className={cn(
        "inline-block uppercase text-[10px] sm:text-[11px] font-semibold tracking-[0.3em] leading-none",
        accent ? "text-burgundy" : "text-chrome",
        className
      )}
    >
      {children}
    </span>
  );
}
