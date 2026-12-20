"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { brand } from "@/config/brand.config";
import { formatInr } from "@/lib/catalog";
import { useUniverse } from "@/lib/universe-store";

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartOpen,
    setCartOpen,
    updateQty,
    removeFromCart,
    couponCode,
    applyCoupon,
    subtotalInr,
    discountInr,
    deliveryInr,
    totalInr,
  } = useUniverse();

  const [couponInput, setCouponInput] = useState(couponCode);
  const [couponMsg, setCouponMsg] = useState("");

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
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center text-chrome hover:text-bone"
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
                  <Link
                    href="/shop"
                    onClick={() => setCartOpen(false)}
                    className="mt-4 border border-chrome/50 px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-bone hover:border-bone"
                  >
                    BROWSE STORE
                  </Link>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-start gap-3 border border-industrial/25 bg-graphite/60 p-3.5"
                  >
                    {item.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-20 w-16 shrink-0 border border-industrial/25 object-cover"
                      />
                    )}
                    <div className="flex-1 space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-bone">
                        {item.name}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-chrome">
                        <span
                          className="inline-block h-2.5 w-2.5 border border-chrome/50"
                          style={{ backgroundColor: item.colorHex }}
                        />
                        <span>{item.colorName}</span>
                        <span>/</span>
                        <span>SIZE {item.size}</span>
                      </div>
                      <p className="text-xs font-semibold text-bone">
                        {formatInr(item.priceInr * item.quantity)}{" "}
                        <span className="text-[9px] text-industrial">DEMO</span>
                      </p>
                      {item.customDesign && (
                        <p className="text-[9px] uppercase tracking-[0.18em] text-chrome">
                          CUSTOM: {item.customDesign.layers.length} LAYER(S) SAVED
                        </p>
                      )}

                      <div className="flex items-center gap-2 pt-1.5">
                        <button
                          type="button"
                          aria-label={`Decrease ${item.name} quantity`}
                          onClick={() => updateQty(item.key, -1)}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border border-industrial/35 text-chrome hover:border-bone"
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
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border border-industrial/35 text-chrome hover:border-bone"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeFromCart(item.key)}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center text-industrial hover:text-bone"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-3 border-t border-industrial/25 pt-4">
              {/* Coupon */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const res = applyCoupon(couponInput);
                  setCouponMsg(res.message);
                }}
                className="flex border border-industrial/35 bg-graphite/50"
              >
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="COUPON (TRY PURASK10)"
                  className="min-h-[38px] flex-1 bg-transparent px-3 text-[10px] uppercase tracking-[0.18em] text-bone placeholder:text-industrial focus:outline-none"
                />
                <button
                  type="submit"
                  className="border-l border-industrial/35 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-chrome hover:text-bone"
                >
                  APPLY
                </button>
              </form>
              {couponMsg && (
                <p className="text-[10px] text-chrome">{couponMsg}</p>
              )}

              <div className="space-y-1 text-xs uppercase tracking-[0.18em]">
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
                <div className="flex justify-between border-t border-industrial/20 pt-2 font-bold text-bone">
                  <span>TOTAL (DEMO)</span>
                  <span>{formatInr(totalInr)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/cart"
                  onClick={() => setCartOpen(false)}
                  className="flex min-h-[44px] items-center justify-center border border-chrome/50 text-[10px] font-semibold uppercase tracking-[0.22em] text-bone hover:border-bone"
                >
                  VIEW BAG
                </Link>
                <Link
                  href="/checkout"
                  onClick={() => setCartOpen(false)}
                  className="flex min-h-[44px] items-center justify-center bg-bone text-[10px] font-bold uppercase tracking-[0.22em] text-obsidian hover:bg-chrome"
                >
                  CHECKOUT
                </Link>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
