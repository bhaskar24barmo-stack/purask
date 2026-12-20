"use client";

import { useState } from "react";
import { Camera, Plus, Trash2 } from "lucide-react";
import {
  PRODUCT_CATEGORIES,
  PROTOTYPE_COLORS,
  formatInr,
  type ProductCategory,
  type PuraskProduct,
} from "@/lib/catalog";
import { getProductTryOnMetadata } from "@/features/live-fit/garments/garmentRegistry";
import type { TryOnCategory, TryOnMode } from "@/types/live-fit";
import { IMAGE_REGISTRY } from "@/lib/image-registry";
import { useUniverse, type DemoOrder } from "@/lib/universe-store";
import { Container } from "@/components/ui/Container";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { DemoBadge } from "@/components/ui/Badge";

const DEMO_ADMIN_CODE = "PURASK-ADMIN-2026";

export default function AdminPage() {
  const {
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    demoOrders,
    updateOrderStatus,
    banners,
    toggleBanner,
  } = useUniverse();

  const [unlocked, setUnlocked] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState("");

  const [name, setName] = useState("");
  const [category, setCategory] = useState<ProductCategory>("Oversized T-shirts");
  const [priceInr, setPriceInr] = useState(2999);
  const [stockDemo, setStockDemo] = useState(20);
  const [imageUrl, setImageUrl] = useState<string>(IMAGE_REGISTRY.products.teeBlackModel);

  // Live Fit Asset Manager state
  const [tryOnProductId, setTryOnProductId] = useState(products[0]?.id ?? "");
  const activeTryOnProduct =
    products.find((p) => p.id === tryOnProductId) ?? products[0];
  const activeTryOnMeta = activeTryOnProduct
    ? getProductTryOnMetadata(activeTryOnProduct)
    : null;
  const [tryOnSavedMsg, setTryOnSavedMsg] = useState("");

  if (!unlocked) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-obsidian px-4 pt-20 text-bone">
        <div className="w-full max-w-md space-y-4 border border-industrial/35 bg-graphite/50 p-6">
          <div className="flex items-center justify-between">
            <SectionLabel>PROTECTED ADMIN</SectionLabel>
            <DemoBadge />
          </div>
          <h1 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.06em]">
            PURASK ADMIN CONSOLE
          </h1>
          <p className="text-xs text-chrome">
            Prototype gate (production uses Supabase role-based auth). Demo
            passcode: <code className="text-bone">{DEMO_ADMIN_CODE}</code>
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (passcode.trim() === DEMO_ADMIN_CODE) {
                setUnlocked(true);
                setAuthError("");
              } else {
                setAuthError("Invalid passcode.");
              }
            }}
            className="space-y-3"
          >
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="ENTER ADMIN PASSCODE"
              className="min-h-[44px] w-full border border-industrial/35 bg-obsidian px-3 text-xs uppercase tracking-[0.18em] text-bone"
            />
            {authError && <p className="text-xs text-burgundy">{authError}</p>}
            <button
              type="submit"
              className="min-h-[44px] w-full cursor-pointer bg-bone text-xs font-bold uppercase tracking-[0.24em] text-obsidian"
            >
              UNLOCK DASHBOARD
            </button>
          </form>
        </div>
      </section>
    );
  }

  const totalSandboxRevenue = demoOrders.reduce((s, o) => s + o.totalInr, 0);

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const newProd: PuraskProduct = {
      id: `prod_${Date.now()}`,
      code: `PRK-${products.length + 1}`,
      name: name.trim().toUpperCase(),
      category,
      gender: "unisex",
      collection: "ADMIN DROP",
      silhouette: category.includes("Hoodie") ? "hoodie" : "tee",
      description: "Added live via PURASK Admin Dashboard.",
      fabricNote: "Demo Spec",
      priceInr,
      priceDisplay: `${formatInr(priceInr)} (DEMO)`,
      availability: "IN STOCK (DEMO)",
      stockDemo,
      isNewArrival: true,
      isPrototype: true,
      colors: PROTOTYPE_COLORS,
      sizes: ["S", "M", "L", "XL"],
      images: {
        main: imageUrl,
        front: imageUrl,
        back: imageUrl,
        detail: IMAGE_REGISTRY.details.fleece,
        lifestyle: imageUrl,
      },
    };
    addProduct(newProd);
    setName("");
  };

  return (
    <section className="min-h-screen bg-obsidian pb-20 pt-24 text-bone">
      <Container>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-industrial/25 pb-5">
          <div>
            <SectionLabel>ADMINISTRATION</SectionLabel>
            <h1 className="font-[family-name:var(--font-condensed)] text-4xl font-bold uppercase tracking-[0.06em]">
              PURASK ADMIN DASHBOARD
            </h1>
          </div>
          <DemoBadge />
        </div>

        {/* Analytics */}
        <div className="mb-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { label: "CATALOGUE ITEMS", val: String(products.length) },
            { label: "SANDBOX ORDERS", val: String(demoOrders.length) },
            { label: "SANDBOX VOLUME", val: formatInr(totalSandboxRevenue) },
            { label: "ACTIVE BANNERS", val: String(banners.filter((b) => b.active).length) },
          ].map((stat) => (
            <div key={stat.label} className="border border-industrial/30 bg-graphite/40 p-4">
              <p className="text-[10px] uppercase tracking-[0.22em] text-industrial">{stat.label}</p>
              <p className="mt-1 font-[family-name:var(--font-condensed)] text-3xl font-bold text-bone">{stat.val}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Add Product */}
          <form onSubmit={handleAddProduct} className="h-fit space-y-3 border border-industrial/30 bg-graphite/40 p-5 lg:col-span-5">
            <h2 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em]">
              ADD NEW PRODUCT
            </h2>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="PRODUCT NAME" className="min-h-[40px] w-full border border-industrial/35 bg-obsidian px-3 text-xs uppercase text-bone" />
            <select value={category} onChange={(e) => setCategory(e.target.value as ProductCategory)} className="min-h-[40px] w-full border border-industrial/35 bg-obsidian px-3 text-xs uppercase text-bone">
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min={499} value={priceInr} onChange={(e) => setPriceInr(Number(e.target.value))} placeholder="PRICE (INR)" className="min-h-[40px] border border-industrial/35 bg-obsidian px-3 text-xs text-bone" />
              <input type="number" min={0} value={stockDemo} onChange={(e) => setStockDemo(Number(e.target.value))} placeholder="STOCK" className="min-h-[40px] border border-industrial/35 bg-obsidian px-3 text-xs text-bone" />
            </div>
            <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="IMAGE URL (/catalog/...)" className="min-h-[40px] w-full border border-industrial/35 bg-obsidian px-3 text-xs text-bone" />
            <button type="submit" className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 bg-bone text-xs font-bold uppercase tracking-[0.22em] text-obsidian">
              <Plus className="h-4 w-4" /> PUBLISH TO STORE
            </button>

            <div className="border-t border-industrial/25 pt-4 space-y-2">
              <p className="text-[10px] uppercase tracking-[0.22em] text-industrial">PROMO BANNERS</p>
              {banners.map((b) => (
                <div key={b.id} className="flex items-center justify-between border border-industrial/25 bg-obsidian p-2.5 text-xs">
                  <span>{b.title}</span>
                  <button type="button" onClick={() => toggleBanner(b.id)} className="cursor-pointer border border-chrome/40 px-2.5 py-1 text-[10px] uppercase">
                    {b.active ? "ACTIVE" : "PAUSED"}
                  </button>
                </div>
              ))}
            </div>
          </form>

          {/* Product & Order Management */}
          <div className="space-y-6 lg:col-span-7">
            <div className="space-y-3 border border-industrial/30 bg-graphite/40 p-5">
              <h2 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em]">
                PRODUCTS ({products.length})
              </h2>
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {products.map((p) => (
                  <div key={p.id} className="flex items-center justify-between border border-industrial/25 bg-obsidian p-3 text-xs">
                    <div>
                      <p className="font-semibold">{p.name}</p>
                      <p className="text-[10px] text-chrome">
                        {p.category} · {formatInr(p.priceInr)} · STOCK {p.stockDemo}
                      </p>
                    </div>
                    <button type="button" aria-label={`Delete ${p.name}`} onClick={() => deleteProduct(p.id)} className="cursor-pointer p-2 text-industrial hover:text-bone">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3 border border-industrial/30 bg-graphite/40 p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em]">
                  <Camera className="h-5 w-5" /> LIVE FIT ASSET MANAGER
                </h2>
                {tryOnSavedMsg && (
                  <span className="text-[10px] uppercase tracking-[0.18em] text-bone">
                    {tryOnSavedMsg}
                  </span>
                )}
              </div>
              {activeTryOnProduct && activeTryOnMeta && (
                <div className="space-y-3 text-xs">
                  <select
                    value={activeTryOnProduct.id}
                    onChange={(e) => {
                      setTryOnProductId(e.target.value);
                      setTryOnSavedMsg("");
                    }}
                    className="min-h-[40px] w-full border border-industrial/35 bg-obsidian px-3 text-xs uppercase text-bone"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} · {p.name}
                      </option>
                    ))}
                  </select>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <label className="flex items-center gap-2 border border-industrial/25 bg-obsidian px-3 py-2 text-[10px] uppercase">
                      <input
                        type="checkbox"
                        checked={activeTryOnMeta.tryOnEnabled}
                        onChange={(e) => {
                          updateProduct({
                            ...activeTryOnProduct,
                            tryOn: { ...activeTryOnMeta, tryOnEnabled: e.target.checked },
                          });
                          setTryOnSavedMsg("UPDATED");
                        }}
                      />
                      <span>TRY-ON ENABLED</span>
                    </label>

                    <select
                      value={activeTryOnMeta.tryOnCategory}
                      onChange={(e) => {
                        updateProduct({
                          ...activeTryOnProduct,
                          tryOn: {
                            ...activeTryOnMeta,
                            tryOnCategory: e.target.value as TryOnCategory,
                          },
                        });
                        setTryOnSavedMsg("UPDATED");
                      }}
                      className="min-h-[38px] border border-industrial/35 bg-obsidian px-2 text-[10px] uppercase text-bone"
                    >
                      <option value="upper_body">UPPER BODY</option>
                      <option value="lower_body">LOWER BODY</option>
                      <option value="full_body">FULL BODY</option>
                      <option value="accessory">ACCESSORY</option>
                    </select>

                    <select
                      value={activeTryOnMeta.tryOnMode}
                      onChange={(e) => {
                        updateProduct({
                          ...activeTryOnProduct,
                          tryOn: {
                            ...activeTryOnMeta,
                            tryOnMode: e.target.value as TryOnMode,
                          },
                        });
                        setTryOnSavedMsg("UPDATED");
                      }}
                      className="min-h-[38px] border border-industrial/35 bg-obsidian px-2 text-[10px] uppercase text-bone"
                    >
                      <option value="image_2d">2D IMAGE WARP</option>
                      <option value="model_3d">3D GLB/MESH</option>
                      <option value="none">NONE</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      value={activeTryOnMeta.tryOnImageUrl}
                      onChange={(e) => {
                        updateProduct({
                          ...activeTryOnProduct,
                          tryOn: { ...activeTryOnMeta, tryOnImageUrl: e.target.value },
                        });
                        setTryOnSavedMsg("SAVED IMAGE URL");
                      }}
                      placeholder="2D TRY-ON ASSET URL"
                      className="min-h-[38px] border border-industrial/35 bg-obsidian px-3 text-[10px] text-bone"
                    />
                    <input
                      value={activeTryOnMeta.tryOnModelUrl ?? ""}
                      onChange={(e) => {
                        updateProduct({
                          ...activeTryOnProduct,
                          tryOn: { ...activeTryOnMeta, tryOnModelUrl: e.target.value },
                        });
                        setTryOnSavedMsg("SAVED MODEL URL");
                      }}
                      placeholder="OPTIONAL .GLB / .GLTF URL"
                      className="min-h-[38px] border border-industrial/35 bg-obsidian px-3 text-[10px] text-bone"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3 border border-industrial/30 bg-graphite/40 p-5">
              <h2 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em]">
                ORDERS ({demoOrders.length})
              </h2>
              {demoOrders.length === 0 ? (
                <p className="text-xs text-industrial">No sandbox orders yet.</p>
              ) : (
                demoOrders.map((o) => (
                  <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 border border-industrial/25 bg-obsidian p-3 text-xs">
                    <div>
                      <p className="font-bold">{o.id} — {o.customerName}</p>
                      <p className="text-[10px] text-chrome">{formatInr(o.totalInr)} · {o.items.length} item(s)</p>
                    </div>
                    <select
                      value={o.status}
                      onChange={(e) => updateOrderStatus(o.id, e.target.value as DemoOrder["status"])}
                      className="min-h-[34px] border border-industrial/35 bg-graphite px-2 text-[10px] uppercase text-bone"
                    >
                      <option value="PENDING VERIFICATION (SANDBOX)">PENDING VERIFICATION</option>
                      <option value="PROCESSING">PROCESSING</option>
                      <option value="SHIPPED">SHIPPED</option>
                      <option value="DELIVERED">DELIVERED</option>
                    </select>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
