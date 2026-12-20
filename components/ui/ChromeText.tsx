import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface ChromeTextProps {
  children: ReactNode;
  className?: string;
  as?: "span" | "h1" | "h2" | "h3" | "p";
}

export function ChromeText({ children, className, as: Tag = "span" }: ChromeTextProps) {
  return <Tag className={cn("chrome-text", className)}>{children}</Tag>;
}
