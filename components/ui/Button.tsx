import Link from "next/link";
import { cn } from "@/lib/utils";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "outline" | "ghost";
type Size = "sm" | "md" | "lg";

interface BaseProps {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
}

type ButtonAsButton = BaseProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

type ButtonAsLink = BaseProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
    href: string;
  };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

const variantStyles: Record<Variant, string> = {
  primary:
    "bg-burgundy text-bone border border-burgundy hover:bg-burgundy-hover hover:border-burgundy-hover shadow-[0_0_24px_rgba(121,30,41,0.35)]",
  outline:
    "bg-transparent text-bone border border-chrome/50 hover:border-bone hover:bg-bone/5",
  ghost:
    "bg-transparent text-chrome border border-transparent hover:text-bone hover:bg-bone/5",
};

const sizeStyles: Record<Size, string> = {
  sm: "min-h-[44px] px-4 py-2 text-[11px] tracking-[0.22em]",
  md: "min-h-[44px] px-6 py-3 text-xs tracking-[0.24em]",
  lg: "min-h-[48px] px-7 py-3.5 text-xs tracking-[0.26em]",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(
    "inline-flex items-center justify-center gap-2 uppercase font-semibold transition-all duration-200 select-none cursor-pointer",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone focus-visible:ring-offset-2 focus-visible:ring-offset-obsidian",
    "disabled:opacity-45 disabled:pointer-events-none active:scale-[0.98]",
    variantStyles[variant],
    sizeStyles[size],
    className
  );

  if ("href" in props && props.href !== undefined) {
    const { href, ...linkProps } = props;
    return (
      <Link href={href} className={classes} {...linkProps}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={(props as ButtonAsButton).type ?? "button"}
      className={classes}
      {...(props as ButtonAsButton)}
    >
      {children}
    </button>
  );
}
