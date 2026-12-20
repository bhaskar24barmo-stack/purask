"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { formatInr } from "@/lib/catalog";
import { useUniverse } from "@/lib/universe-store";
import { Container } from "@/components/ui/Container";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { DemoBadge } from "@/components/ui/Badge";

export default function CartPage() {
  const {
    cart,
    updateQty,
    updateCartSize,
    removeFromCart,
    subtotalInr,
    discountInr,
    deliveryInr,
    totalInr,
    couponCode,
  } = useUniverse();

  return (
    <section className="min-h-screen bg-obsidian pb-20 pt-24 text-bone">
      <Container>
        <div className="mb-8 flex items-center justify-between border-b border-industrial/25 pb-5">
          <div className="space-y-1">
            <SectionLabel>BAG</SectionLabel>
            <h1 className="font-[family-name:var(--font-condensed)] text-4xl font-bold uppercase tracking-[0.06em] sm:text-5xl">
              SHOPPING CART
            </h1>
          </div>
          <DemoBadge />
        </div>

        {cart.length === 0 ? (
          <div className="border border-industrial/30 bg-graphite/40 p-12 text-center">
            <p className="text-sm uppercase tracking-[0.24em] text-chrome">
              YOUR SHOPPING BAG IS EMPTY
            </p>
            <Link
              href="/shop"
              className="mt-5 inline-flex min-h-[44px] items-center bg-bone px-6 text-xs font-bold uppercase tracking-[0.24em] text-obsidian hover:bg-chrome"
            >
              EXPLORE COLLECTIONS
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              {cart.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-col gap-4 border border-industrial/25 bg-graphite/40 p-4 sm:flex-row sm:items-center"
                >
                  {item.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-28 w-24 shrink-0 border border-industrial/25 object-cover"
                    />
                  )}
                  <div className="flex-1 space-y-1.5">
                    <p className="font-[family-name:var(--font-condensed)] text-xl font-bold uppercase tracking-[0.05em]">
                      {item.name}
                    </p>
                    <p className="text-xs uppercase tracking-[0.18em] text-chrome">
                      {item.colorName} · {formatInr(item.priceInr)} EACH (DEMO)
                    </p>
                    {item.customDesign && (
                      <p className="text-[10px] uppercase tracking-[0.18em] text-industrial">
                        SAVED CUSTOM CONFIG: {item.customDesign.layers.length} LAYER(S)
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <select
                        aria-label="Change size"
                        value={item.size}
                        onChange={(e) => updateCartSize(item.key, e.target.value)}
                        className="min-h-[36px] border border-industrial/35 bg-obsidian px-2 text-xs uppercase text-bone"
                      >
                        {["XS", "S", "M", "L", "XL", "ONE SIZE"].map((s) => (
                          <option key={s} value={s}>
                            SIZE: {s}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center border border-industrial/35">
                        <button
                          type="button"
                          onClick={() => updateQty(item.key, -1)}
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center text-chrome hover:text-bone"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.key, 1)}
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center text-chrome hover:text-bone"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <p className="text-sm font-bold text-bone">
                      {formatInr(item.priceInr * item.quantity)}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center text-industrial hover:text-bone"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="h-fit space-y-4 border border-industrial/30 bg-graphite/50 p-6 lg:col-span-4">
              <h2 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em]">
                ORDER SUMMARY
              </h2>
              <div className="space-y-2 text-xs uppercase tracking-[0.18em]">
                <div className="flex justify-between text-chrome">
                  <span>SUBTOTAL</span>
                  <span>{formatInr(subtotalInr)}</span>
                </div>
                {discountInr > 0 && (
                  <div className="flex justify-between text-chrome">
                    <span>DISCOUNT ({couponCode})</span>
                    <span>-{formatInr(discountInr)}</span>
                  </div>
                )}
                <div className="flex justify-between text-chrome">
                  <span>DELIVERY</span>
                  <span>{deliveryInr === 0 ? "FREE" : formatInr(deliveryInr)}</span>
                </div>
                <div className="flex justify-between border-t border-industrial/25 pt-3 text-sm font-bold text-bone">
                  <span>TOTAL (DEMO)</span>
                  <span>{formatInr(totalInr)}</span>
                </div>
              </div>
              <Link
                href="/checkout"
                className="flex min-h-[48px] w-full items-center justify-center bg-bone text-xs font-bold uppercase tracking-[0.26em] text-obsidian hover:bg-chrome"
              >
                PROCEED TO CHECKOUT
              </Link>
            </div>
          </div>
        )}
      </Container>
    </section>
  );
}
