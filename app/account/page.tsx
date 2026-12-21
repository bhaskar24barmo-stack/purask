"use client";

import { useState } from "react";
import Link from "next/link";
import { formatInr } from "@/lib/catalog";
import { useUniverse } from "@/lib/universe-store";
import { Container } from "@/components/ui/Container";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { DemoBadge } from "@/components/ui/Badge";
import { ProductCard } from "@/components/store/ProductCard";

export default function AccountPage() {
  const {
    user,
    loginDemo,
    logoutDemo,
    products,
    wishlistIds,
    savedDesigns,
    deleteDesign,
    addCustomDesignToCart,
    addresses,
    addAddress,
    demoOrders,
  } = useUniverse();

  const [nameInput, setNameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pin, setPin] = useState("");
  const [phone, setPhone] = useState("");
  const [orderQuery, setOrderQuery] = useState("");

  const wishedProducts = products.filter((p) => wishlistIds.includes(p.id));
  const filteredOrders = demoOrders.filter((o) =>
    orderQuery.trim()
      ? o.id.toLowerCase().includes(orderQuery.trim().toLowerCase()) ||
        o.status.toLowerCase().includes(orderQuery.trim().toLowerCase())
      : true
  );
  const ORDER_STEPS = [
    { key: "PENDING VERIFICATION (SANDBOX)", label: "PLACED" },
    { key: "PROCESSING", label: "PROCESSING" },
    { key: "SHIPPED", label: "SHIPPED" },
    { key: "DELIVERED", label: "DELIVERED" },
  ] as const;

  return (
    <section className="min-h-screen bg-obsidian pb-20 pt-24 text-bone">
      <Container>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-industrial/25 pb-5">
          <div className="space-y-1">
            <SectionLabel>CLIENT PORTAL</SectionLabel>
            <h1 className="font-[family-name:var(--font-condensed)] text-4xl font-bold uppercase tracking-[0.06em] sm:text-5xl">
              {user ? `WELCOME, ${user.name}` : "ACCOUNT"}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <DemoBadge />
            {user && (
              <button
                type="button"
                onClick={logoutDemo}
                className="min-h-[38px] cursor-pointer border border-industrial/40 px-4 text-[10px] font-semibold uppercase tracking-[0.22em] text-chrome hover:border-bone hover:text-bone"
              >
                SIGN OUT
              </button>
            )}
          </div>
        </div>

        {/* Auth Prototype */}
        {!user && (
          <div className="mb-12 max-w-lg border border-industrial/30 bg-graphite/40 p-6">
            <h2 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em]">
              SIGN IN / CREATE PROFILE (LOCAL PROTOTYPE)
            </h2>
            <p className="mt-1 text-xs text-chrome">
              Local session only (no passwords stored). Production authentication
              connects via Supabase Auth.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!nameInput.trim() || !emailInput.trim()) return;
                loginDemo(nameInput.trim(), emailInput.trim());
              }}
              className="mt-4 space-y-3"
            >
              <input
                required
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="FULL NAME"
                className="min-h-[42px] w-full border border-industrial/35 bg-obsidian px-3 text-xs uppercase tracking-[0.16em] text-bone"
              />
              <input
                required
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="EMAIL"
                className="min-h-[42px] w-full border border-industrial/35 bg-obsidian px-3 text-xs uppercase tracking-[0.16em] text-bone"
              />
              <button
                type="submit"
                className="min-h-[44px] w-full cursor-pointer bg-bone text-xs font-bold uppercase tracking-[0.24em] text-obsidian hover:bg-chrome"
              >
                ENTER CLIENT PORTAL
              </button>
            </form>
          </div>
        )}

        {/* Saved Custom Designs */}
        <div className="mb-12 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em]">
              SAVED CUSTOM DESIGNS ({savedDesigns.length})
            </h2>
            <Link href="/studio" className="text-xs uppercase tracking-[0.2em] text-chrome underline">
              OPEN STUDIO →
            </Link>
          </div>
          {savedDesigns.length === 0 ? (
            <p className="text-xs uppercase tracking-[0.18em] text-industrial">
              No saved designs yet. Create one in PURASK Studio.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {savedDesigns.map((d) => (
                <div key={d.id} className="border border-industrial/30 bg-graphite/40 p-4 space-y-3">
                  {d.previewDataUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={d.previewDataUrl} alt={d.name} className="aspect-[4/5] w-full border border-industrial/20 object-cover" />
                  )}
                  <div>
                    <p className="font-bold uppercase tracking-[0.14em] text-xs">{d.name}</p>
                    <p className="text-[10px] uppercase text-chrome">
                      {d.garmentType} · {d.garmentColorName} · {d.size} · {d.layers.length} layer(s)
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => addCustomDesignToCart(d)}
                      className="min-h-[38px] flex-1 cursor-pointer bg-bone text-[10px] font-bold uppercase tracking-[0.2em] text-obsidian"
                    >
                      ADD TO BAG
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteDesign(d.id)}
                      className="min-h-[38px] cursor-pointer border border-industrial/40 px-3 text-[10px] uppercase text-chrome"
                    >
                      DELETE
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Wishlist */}
        <div className="mb-12 space-y-4">
          <h2 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em]">
            WISHLIST ({wishedProducts.length})
          </h2>
          {wishedProducts.length === 0 ? (
            <p className="text-xs uppercase tracking-[0.18em] text-industrial">
              No saved wishlist items yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {wishedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>

        {/* Live Order Tracker & Addresses */}
        <div id="orders" className="mb-12 grid scroll-mt-24 grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="space-y-4 border border-industrial/25 bg-graphite/35 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em]">
                LIVE ORDER CHECK ({filteredOrders.length})
              </h2>
              <input
                type="search"
                value={orderQuery}
                onChange={(e) => setOrderQuery(e.target.value)}
                placeholder="TRACK ORDER ID..."
                className="min-h-[36px] w-full border border-industrial/35 bg-obsidian px-3 text-[10px] uppercase tracking-[0.16em] text-bone placeholder:text-industrial sm:w-44"
              />
            </div>
            {filteredOrders.length === 0 ? (
              <div className="space-y-2 border border-industrial/25 bg-obsidian p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-industrial">
                  No orders found yet. Place an order from your bag or checkout.
                </p>
                <Link
                  href="/catalogue"
                  className="inline-block text-[10px] font-semibold uppercase tracking-[0.2em] text-bone underline"
                >
                  EXPLORE 50 DESIGNS →
                </Link>
              </div>
            ) : (
              filteredOrders.map((o) => {
                const stepIdx = Math.max(
                  0,
                  ORDER_STEPS.findIndex((s) => s.key === o.status)
                );
                return (
                  <div key={o.id} className="space-y-3 border border-industrial/30 bg-obsidian p-4 text-xs">
                    <div className="flex items-center justify-between font-bold">
                      <span>{o.id}</span>
                      <span>{formatInr(o.totalInr)}</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1 pt-1">
                      {ORDER_STEPS.map((st, idx) => (
                        <div key={st.key} className="space-y-1">
                          <div
                            className={`h-1.5 w-full ${
                              idx <= stepIdx ? "bg-bone" : "bg-industrial/30"
                            }`}
                          />
                          <p
                            className={`text-[8px] font-semibold uppercase tracking-[0.12em] ${
                              idx <= stepIdx ? "text-bone" : "text-industrial"
                            }`}
                          >
                            {st.label}
                          </p>
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] uppercase tracking-[0.14em] text-chrome">
                      {o.items.map((it) => `${it.name} (${it.size}×${it.quantity})`).join(" · ")}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          <div className="space-y-4 border border-industrial/25 bg-graphite/35 p-6">
            <h2 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em]">
              SAVED ADDRESSES ({addresses.length})
            </h2>
            {addresses.map((a) => (
              <div key={a.id} className="border border-industrial/30 bg-obsidian p-3 text-xs text-chrome">
                <p className="font-semibold text-bone">{a.fullName} · {a.phone}</p>
                <p>{a.line1}, {a.city}, {a.state} — {a.pin}</p>
              </div>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addAddress({
                  label: "HOME",
                  fullName: user?.name ?? "Customer",
                  phone,
                  line1,
                  city,
                  state: stateName,
                  pin,
                });
                setLine1(""); setCity(""); setStateName(""); setPin(""); setPhone("");
              }}
              className="grid grid-cols-2 gap-2 pt-2"
            >
              <input required value={line1} onChange={(e) => setLine1(e.target.value)} placeholder="ADDRESS LINE" className="col-span-2 min-h-[38px] border border-industrial/35 bg-obsidian px-3 text-xs text-bone" />
              <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="CITY" className="min-h-[38px] border border-industrial/35 bg-obsidian px-3 text-xs text-bone" />
              <input required value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="STATE" className="min-h-[38px] border border-industrial/35 bg-obsidian px-3 text-xs text-bone" />
              <input required value={pin} onChange={(e) => setPin(e.target.value)} placeholder="PIN" className="min-h-[38px] border border-industrial/35 bg-obsidian px-3 text-xs text-bone" />
              <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="PHONE" className="min-h-[38px] border border-industrial/35 bg-obsidian px-3 text-xs text-bone" />
              <button type="submit" className="col-span-2 min-h-[40px] cursor-pointer bg-bone text-[10px] font-bold uppercase tracking-[0.22em] text-obsidian">
                SAVE ADDRESS
              </button>
            </form>
          </div>
        </div>
      </Container>
    </section>
  );
}
