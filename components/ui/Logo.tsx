import { brand } from "@/config/brand.config";
import { cn } from "@/lib/utils";

type LogoVariant = "lockup" | "mark" | "wordmark" | "icon" | "badge";

interface LogoProps {
  variant?: LogoVariant;
  className?: string;
  priority?: boolean;
}

const sizeHints: Record<LogoVariant, { width: number; height: number; label: string }> = {
  lockup: { width: 320, height: 110, label: `${brand.name} lockup` },
  mark: { width: 120, height: 120, label: `${brand.name} star mark` },
  wordmark: { width: 220, height: 52, label: `${brand.name} wordmark` },
  icon: { width: 48, height: 48, label: `${brand.name} icon` },
  badge: { width: 88, height: 44, label: `${brand.name} badge` },
};

export function Logo({ variant = "wordmark", className }: LogoProps) {
  const src = brand.logo[variant];
  const hint = sizeHints[variant];

  return (
    // Brand PNGs have black backgrounds; mix-blend-mode: screen integrates them on #090909
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={hint.label}
      width={hint.width}
      height={hint.height}
      className={cn("object-contain mix-blend-screen select-none", className)}
      draggable={false}
    />
  );
}
