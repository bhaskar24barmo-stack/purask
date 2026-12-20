"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { brand } from "@/config/brand.config";
import { useUniverse } from "@/lib/universe-store";

export function CartDrawer() {
  const { cart, cartCount, cartOpen, setCartOpen, updateQty, removeFromCart } =
    useUniverse();

  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCartOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cartOpen, setCartOpen]);

  return (
    <AnimatePresence>
      {cartOpen && (
        <div className="fixed inset-0 z-[80] flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 bg-obsidian/75 backdrop-blur-xs"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping Bag"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex h-full w-full max-w-md flex-col justify-between border-l border-industrial/30 bg-obsidian p-6 text-bone"
            style={{
              paddingTop: "max(1.5rem, env(safe-area-inset-top))",
              paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
            }}
          >
            <div className="flex items-center justify-between border-b border-industrial/25 pb-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.3em] text-industrial">
                  {brand.name} BAG
                </p>
                <h2 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.1em]">
                  CART ({cartCount})
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close cart"
                onClick={() => setCartOpen(false)}
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center text-chrome hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="my-4 flex-1 space-y-4 overflow-y-auto pr-1">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <p className="text-xs uppercase tracking-[0.26em] text-industrial">
                    YOUR BAG IS EMPTY
                  </p>
                  <p className="mt-2 max-w-xs text-xs text-chrome/70">
                    Explore Zone 03 or Zone 05 and click any 3D garment to configure
                    and add it here.
                  </p>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-start justify-between gap-4 border border-industrial/25 bg-graphite/60 p-4"
                  >
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-bone">
                        {item.name}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-chrome">
                        <span
                          className="inline-block h-2.5 w-2.5 border border-chrome/50"
                          style={{ backgroundColor: item.colorHex }}
                        />
                        <span>{item.colorName}</span>
                        <span>/</span>
                        <span>SIZE {item.size}</span>
                      </div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-industrial">
                        {item.priceDisplay}
                      </p>

                      <div className="flex items-center gap-2 pt-2">
                        <button
                          type="button"
                          aria-label={`Decrease ${item.name} quantity`}
                          onClick={() => updateQty(item.key, -1)}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-industrial/35 text-chrome hover:border-bone hover:text-bone"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[20px] text-center text-xs tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase ${item.name} quantity`}
                          onClick={() => updateQty(item.key, 1)}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-industrial/35 text-chrome hover:border-bone hover:text-bone"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeFromCart(item.key)}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center text-industrial hover:text-bone"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-3 border-t border-industrial/25 pt-4">
              <div className="flex items-center justify-between text-xs uppercase tracking-[0.22em]">
                <span className="text-industrial">ESTIMATED TOTAL</span>
                <span className="text-bone">TBA (DEMO)</span>
              </div>
              <p className="text-[10px] leading-relaxed uppercase tracking-[0.16em] text-industrial">
                PROTOTYPE CART — REAL INVENTORY, PRICING & RAZORPAY CHECKOUT
                CONNECT IN LATER STAGES.
              </p>
              <button
                type="button"
                disabled
                className="min-h-[46px] w-full border border-industrial/30 bg-graphite text-xs font-semibold uppercase tracking-[0.25em] text-industrial opacity-60 cursor-not-allowed"
              >
                CHECKOUT (STAGE 5)
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
