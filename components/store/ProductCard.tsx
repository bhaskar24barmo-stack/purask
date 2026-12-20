"use client";

import Link from "next/link";
import { Camera, Eye, Heart, ShoppingBag } from "lucide-react";
import { formatInr, type PuraskProduct } from "@/lib/catalog";
import { isProductTryOnCompatible } from "@/features/live-fit/garments/garmentCompatibility";
import { useUniverse } from "@/lib/universe-store";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: PuraskProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const { setSelectedProduct, addToCart, wishlistIds, toggleWishlist } =
    useUniverse();
  const wished = wishlistIds.includes(product.id);
  const canTryOn = isProductTryOnCompatible(product);
  const defaultColor = product.colors[0];
  const defaultSize = product.sizes.includes("M") ? "M" : product.sizes[0];

  return (
    <article className="group flex flex-col justify-between border border-industrial/25 bg-graphite/40 transition-colors hover:border-chrome/60">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-obsidian">
        <Link href={`/product?id=${product.id}`} className="relative block h-full w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.images.main}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-all duration-500 group-hover:scale-105 group-hover:opacity-0"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.images.lifestyle}
            alt={`${product.name} alternate view`}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          />
        </Link>

        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {product.isNewArrival && (
            <span className="bg-obsidian/85 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-bone">
              NEW
            </span>
          )}
          {product.isLimitedDrop && (
            <span className="bg-burgundy px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-bone">
              LIMITED
            </span>
          )}
          {product.stockDemo <= 15 && (
            <span className="bg-obsidian/90 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-chrome">
              ONLY {product.stockDemo} LEFT (DEMO)
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={wished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={cn(
            "absolute right-2.5 top-2.5 inline-flex h-9 w-9 cursor-pointer items-center justify-center border backdrop-blur-sm transition-colors",
            wished
              ? "border-bone bg-bone text-obsidian"
              : "border-industrial/40 bg-obsidian/70 text-chrome hover:border-bone hover:text-bone"
          )}
        >
          <Heart className="h-4 w-4" fill={wished ? "currentColor" : "none"} />
        </button>

        {/* Quick actions bar */}
        <div className="absolute inset-x-2.5 bottom-2.5 flex gap-1.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
          <button
            type="button"
            onClick={() => setSelectedProduct(product)}
            className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1 border border-chrome/50 bg-obsidian/90 px-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-bone backdrop-blur-sm hover:border-bone"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>VIEW</span>
          </button>
          {canTryOn && (
            <Link
              href={`/live-fit?id=${product.id}`}
              className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 border border-burgundy bg-obsidian/90 px-2 text-[9px] font-bold uppercase tracking-[0.18em] text-bone backdrop-blur-sm hover:bg-burgundy"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>TRY ON</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() =>
              addToCart(product, defaultColor.name, defaultColor.hex, defaultSize)
            }
            className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1 bg-bone px-2 text-[9px] font-bold uppercase tracking-[0.18em] text-obsidian hover:bg-chrome"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>ADD</span>
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.24em] text-industrial">
            <span>{product.category}</span>
            <span>{product.code}</span>
          </div>
          <Link
            href={`/product?id=${product.id}`}
            className="block font-[family-name:var(--font-condensed)] text-lg font-bold uppercase tracking-[0.05em] text-bone hover:text-chrome"
          >
            {product.name}
          </Link>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-industrial/20 pt-2.5">
          <span className="text-xs font-semibold tracking-[0.14em] text-bone">
            {formatInr(product.priceInr)}{" "}
            <span className="text-[9px] text-industrial">DEMO</span>
          </span>
          <div className="flex items-center gap-1">
            {product.colors.slice(0, 4).map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="h-2.5 w-2.5 border border-industrial/50"
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
