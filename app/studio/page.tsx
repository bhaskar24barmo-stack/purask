"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import {
  RotateCcw,
  Save,
  ShoppingBag,
  Trash2,
  Type,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { PROTOTYPE_COLORS, formatInr } from "@/lib/catalog";
import {
  useUniverse,
  type CustomDesignConfig,
  type CustomDesignLayer,
} from "@/lib/universe-store";
import { Container } from "@/components/ui/Container";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { DemoBadge } from "@/components/ui/Badge";
import { LiveFitGarment3D } from "@/components/LiveFit/LiveFitGarment3D";
import { createInitialFitState } from "@/services/garmentFittingService";
import { cn } from "@/lib/utils";

const GARMENT_OPTIONS: Array<{
  type: CustomDesignConfig["garmentType"];
  silhouette: "tee" | "hoodie" | "knit" | "cargo";
  priceInr: number;
}> = [
  { type: "Oversized Tee", silhouette: "tee", priceInr: 2499 },
  { type: "Heavyweight Hoodie", silhouette: "hoodie", priceInr: 4799 },
  { type: "Boxy Sweatshirt", silhouette: "knit", priceInr: 3699 },
  { type: "Tech Jacket", silhouette: "cargo", priceInr: 7299 },
];

const GRAPHIC_PRESETS = [
  { key: "pk-lockup", label: "PURASK CHROME", src: "/brand/purask-chrome-lockup.jpg" },
  { key: "pk-mark", label: "PK SIGIL", src: "/brand/purask-pk-mark.jpg" },
  { key: "star", label: "STAR EMBLEM", src: "/brand/icon-star.png" },
];

export default function StudioPage() {
  const { saveDesign, savedDesigns, addCustomDesignToCart } = useUniverse();

  const [garmentIdx, setGarmentIdx] = useState(0);
  const [colorIdx, setColorIdx] = useState(0);
  const [size, setSize] = useState("L");
  const [side, setSide] = useState<"front" | "back">("front");
  const [viewMode, setViewMode] = useState<"2d" | "3d">("2d");
  const [zoom, setZoom] = useState(1);
  const [designName, setDesignName] = useState("VOID CUSTOM 01");
  const [layers, setLayers] = useState<CustomDesignLayer[]>([
    {
      id: "init-text",
      type: "text",
      side: "front",
      content: "BEYOND THE ORDINARY",
      font: "Oswald",
      color: "#F1F0EC",
      x: 50,
      y: 36,
      scale: 1,
      rotation: 0,
    },
  ]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>("init-text");
  const [newText, setNewText] = useState("PURASK 2026");
  const [statusMsg, setStatusMsg] = useState("");
  const stageRef = useRef<HTMLDivElement>(null);
  const idCounterRef = useRef(1);
  const nextId = (prefix: string) => `${prefix}_${idCounterRef.current++}`;

  const garment = GARMENT_OPTIONS[garmentIdx];
  const color = PROTOTYPE_COLORS[colorIdx];
  const sideLayers = layers.filter((l) => l.side === side);
  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? null;

  const updateLayer = (id: string, patch: Partial<CustomDesignLayer>) => {
    setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const addTextLayer = () => {
    const id = nextId("txt");
    const layer: CustomDesignLayer = {
      id,
      type: "text",
      side,
      content: newText.trim() || "PURASK",
      font: "Oswald",
      color: color.hex === "#F1F0EC" ? "#080808" : "#F1F0EC",
      x: 50,
      y: 50,
      scale: 1,
      rotation: 0,
    };
    setLayers((prev) => [...prev, layer]);
    setSelectedLayerId(id);
  };

  const addGraphicLayer = (src: string) => {
    const id = nextId("gfx");
    const layer: CustomDesignLayer = {
      id,
      type: "graphic",
      side,
      content: src,
      x: 50,
      y: 48,
      scale: 1,
      rotation: 0,
    };
    setLayers((prev) => [...prev, layer]);
    setSelectedLayerId(id);
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        const id = nextId("up");
        setLayers((prev) => [
          ...prev,
          {
            id,
            type: "upload",
            side,
            content: reader.result as string,
            x: 50,
            y: 48,
            scale: 1,
            rotation: 0,
          },
        ]);
        setSelectedLayerId(id);
      }
    };
    reader.readAsDataURL(file);
  };

  const buildPreviewThumbnail = (): string => {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 400;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "/catalog/tee-black-flat.jpg";

    ctx.fillStyle = "#121212";
    ctx.fillRect(0, 0, 320, 400);
    ctx.fillStyle = color.hex;
    ctx.fillRect(60, 50, 200, 290);
    ctx.strokeStyle = "#6E6E6E";
    ctx.strokeRect(60, 50, 200, 290);

    layers
      .filter((l) => l.side === "front")
      .forEach((l) => {
        ctx.save();
        ctx.translate((l.x / 100) * 320, (l.y / 100) * 400);
        ctx.rotate((l.rotation * Math.PI) / 180);
        if (l.type === "text") {
          ctx.fillStyle = l.color ?? "#F1F0EC";
          ctx.font = `bold ${Math.round(14 * l.scale)}px sans-serif`;
          ctx.textAlign = "center";
          ctx.fillText(l.content, 0, 0);
        } else {
          ctx.strokeStyle = "#C8C8C8";
          ctx.strokeRect(-22 * l.scale, -22 * l.scale, 44 * l.scale, 44 * l.scale);
        }
        ctx.restore();
      });

    return canvas.toDataURL("image/png");
  };

  const buildConfig = (): CustomDesignConfig => ({
    id: nextId("dsn"),
    name: designName.trim() || "CUSTOM PIECE",
    garmentType: garment.type,
    garmentColorName: color.name,
    garmentColorHex: color.hex,
    size,
    priceInr: garment.priceInr,
    layers,
    previewDataUrl: buildPreviewThumbnail(),
    createdAt: new Date().toISOString(),
  });

  return (
    <section className="min-h-screen bg-obsidian pb-20 pt-24 text-bone">
      <Container>
        <div className="mb-8 flex flex-col gap-3 border-b border-industrial/25 pb-6 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <SectionLabel>PURASK STUDIO</SectionLabel>
              <DemoBadge />
            </div>
            <h1 className="font-[family-name:var(--font-condensed)] text-4xl font-bold uppercase tracking-[0.06em] sm:text-6xl">
              CUSTOMIZE YOUR STYLE
            </h1>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-chrome">
            Functional 2D garment customizer saving full JSON design specs
            (garment, colour, front/back layers, positions, rotations) + live 3D
            silhouette preview.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Interactive Stage (2D Editor or 3D Preview) */}
          <div className="space-y-3 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border border-industrial/30 bg-graphite/50 px-4 py-2.5">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setSide("front")}
                  className={cn(
                    "min-h-[36px] cursor-pointer px-3 text-[10px] font-semibold uppercase tracking-[0.2em]",
                    side === "front" ? "bg-bone text-obsidian" : "text-chrome"
                  )}
                >
                  FRONT
                </button>
                <button
                  type="button"
                  onClick={() => setSide("back")}
                  className={cn(
                    "min-h-[36px] cursor-pointer px-3 text-[10px] font-semibold uppercase tracking-[0.2em]",
                    side === "back" ? "bg-bone text-obsidian" : "text-chrome"
                  )}
                >
                  BACK
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode((v) => (v === "2d" ? "3d" : "2d"))}
                  className="min-h-[36px] cursor-pointer border border-chrome/40 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-bone"
                >
                  {viewMode === "2d" ? "SWITCH TO 3D VIEW" : "SWITCH TO 2D EDITOR"}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => setZoom((z) => Math.max(0.8, z - 0.1))}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-industrial/35 text-chrome hover:text-bone"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => setZoom((z) => Math.min(1.4, z + 0.1))}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-industrial/35 text-chrome hover:text-bone"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Reset design"
                  onClick={() => {
                    setLayers([]);
                    setSelectedLayerId(null);
                    setZoom(1);
                  }}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-industrial/35 text-chrome hover:text-bone"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Canvas Stage */}
            <div
              ref={stageRef}
              className="relative flex h-[480px] w-full items-center justify-center overflow-hidden border border-industrial/30 bg-[#0d0d0d] sm:h-[560px]"
            >
              {viewMode === "3d" ? (
                <Canvas camera={{ position: [0, 0.3, 3.2], fov: 40 }} dpr={[1, 1.5]}>
                  <color attach="background" args={["#0e0e0e"]} />
                  <ambientLight intensity={0.75} />
                  <directionalLight position={[4, 6, 4]} intensity={1.8} color="#F1F0EC" />
                  <LiveFitGarment3D
                    silhouette={garment.silhouette}
                    colorHex={color.hex}
                    fit={createInitialFitState()}
                    customText={
                      layers.find((l) => l.type === "text")?.content ?? "PURASK"
                    }
                    jerseyNumber={
                      layers.find((l) => l.type === "text" && /^\d{1,3}$/.test(l.content))?.content ?? ""
                    }
                    isJersey={layers.some((l) => l.id.startsWith("jrs_"))}
                    fallbackMode
                  />
                  <OrbitControls enablePan={false} />
                </Canvas>
              ) : (
                <div
                  className="relative flex h-[420px] w-[320px] items-center justify-center transition-transform duration-150 select-none"
                  style={{ transform: `scale(${zoom})` }}
                  onClick={(e) => {
                    if (!selectedLayerId || !stageRef.current) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = Math.min(88, Math.max(12, ((e.clientX - rect.left) / rect.width) * 100));
                    const y = Math.min(88, Math.max(15, ((e.clientY - rect.top) / rect.height) * 100));
                    updateLayer(selectedLayerId, { x: Math.round(x), y: Math.round(y) });
                  }}
                >
                  {/* Garment Base SVG Silhouette */}
                  <svg viewBox="0 0 320 420" className="h-full w-full drop-shadow-2xl">
                    <path
                      d={
                        garment.silhouette === "hoodie"
                          ? "M110 40 Q160 15 210 40 L295 110 L265 160 L235 135 L235 390 L85 390 L85 135 L55 160 L25 110 Z"
                          : "M115 48 Q160 72 205 48 L295 110 L260 165 L235 140 L235 390 L85 390 L85 140 L60 165 L25 110 Z"
                      }
                      fill={color.hex}
                      stroke="#6E6E6E"
                      strokeWidth="2"
                    />
                    {/* Printable area guide */}
                    <rect
                      x="98"
                      y="105"
                      width="124"
                      height="190"
                      fill="none"
                      stroke="#C8C8C8"
                      strokeOpacity="0.28"
                      strokeDasharray="4 4"
                    />
                  </svg>

                  {/* Active Side Layers */}
                  {sideLayers.map((layer) => {
                    const isSel = layer.id === selectedLayerId;
                    return (
                      <div
                        key={layer.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLayerId(layer.id);
                        }}
                        className={cn(
                          "absolute cursor-move px-1.5 py-0.5",
                          isSel && "outline-1 outline-dashed outline-bone"
                        )}
                        style={{
                          left: `${layer.x}%`,
                          top: `${layer.y}%`,
                          transform: `translate(-50%, -50%) scale(${layer.scale}) rotate(${layer.rotation}deg)`,
                        }}
                      >
                        {layer.type === "text" ? (
                          <span
                            className="whitespace-nowrap font-bold uppercase tracking-[0.14em]"
                            style={{
                              color: layer.color ?? "#F1F0EC",
                              fontFamily: layer.font ?? "Oswald",
                              fontSize: "15px",
                            }}
                          >
                            {layer.content}
                          </span>
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={layer.content}
                            alt="Custom graphic"
                            className="h-16 w-16 object-contain mix-blend-screen"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex justify-between text-[9px] uppercase tracking-[0.24em] text-industrial">
                <span>{viewMode === "2d" ? "CLICK STAGE TO REPOSITION SELECTED LAYER" : "DRAG TO ROTATE 3D SILHOUETTE"}</span>
                <span>{side.toUpperCase()} VIEW</span>
              </div>
            </div>
          </div>

          {/* Controls Panel */}
          <div className="space-y-5 border border-industrial/30 bg-graphite/40 p-5 lg:col-span-5">
            {/* A. Garment & Colour */}
            <div className="space-y-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-industrial">
                1. GARMENT, JERSEY PRESET & SIZE
              </p>
              <button
                type="button"
                onClick={() => {
                  setGarmentIdx(0);
                  setSide("back");
                  setLayers([
                    {
                      id: nextId("jrs_name"),
                      type: "text",
                      side: "back",
                      content: "PURASK",
                      font: "Oswald",
                      color: color.hex === "#F1F0EC" ? "#080808" : "#F1F0EC",
                      x: 50,
                      y: 28,
                      scale: 1.2,
                      rotation: 0,
                    },
                    {
                      id: nextId("jrs_num"),
                      type: "text",
                      side: "back",
                      content: "07",
                      font: "Syne",
                      color: color.hex === "#F1F0EC" ? "#080808" : "#F1F0EC",
                      x: 50,
                      y: 52,
                      scale: 2.2,
                      rotation: 0,
                    },
                  ]);
                  setStatusMsg("Loaded Streetwear Jersey template (Back Name + Number).");
                }}
                className="min-h-[38px] w-full cursor-pointer border border-burgundy/70 bg-burgundy/20 text-[10px] font-bold uppercase tracking-[0.2em] text-bone hover:bg-burgundy"
              >
                LOAD STREETWEAR JERSEY TEMPLATE (NAME + 07)
              </button>
              <div className="grid grid-cols-2 gap-2">
                {GARMENT_OPTIONS.map((g, idx) => (
                  <button
                    key={g.type}
                    type="button"
                    onClick={() => setGarmentIdx(idx)}
                    className={cn(
                      "min-h-[42px] cursor-pointer border px-3 text-left text-[10px] font-semibold uppercase tracking-[0.16em]",
                      garmentIdx === idx
                        ? "border-bone bg-bone text-obsidian"
                        : "border-industrial/35 text-chrome"
                    )}
                  >
                    <div>{g.type}</div>
                    <div className="text-[9px] opacity-75">{formatInr(g.priceInr)}</div>
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex gap-2">
                  {PROTOTYPE_COLORS.map((c, idx) => (
                    <button
                      key={c.name}
                      type="button"
                      aria-label={c.name}
                      onClick={() => setColorIdx(idx)}
                      className={cn(
                        "h-8 w-8 cursor-pointer border",
                        colorIdx === idx ? "border-bone ring-1 ring-bone" : "border-industrial/40"
                      )}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
                <div className="flex gap-1">
                  {["S", "M", "L", "XL"].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSize(s)}
                      className={cn(
                        "h-8 w-8 cursor-pointer border text-[10px] font-semibold",
                        size === s ? "border-bone bg-bone text-obsidian" : "border-industrial/35 text-chrome"
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* B. Add Text */}
            <div className="space-y-2 border-t border-industrial/25 pt-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-industrial">
                2. ADD TEXT
              </p>
              <div className="flex border border-industrial/35 bg-obsidian">
                <input
                  type="text"
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  className="min-h-[40px] flex-1 bg-transparent px-3 text-xs uppercase tracking-[0.16em] text-bone focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addTextLayer}
                  className="inline-flex cursor-pointer items-center gap-1.5 bg-bone px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-obsidian"
                >
                  <Type className="h-3.5 w-3.5" /> ADD
                </button>
              </div>
            </div>

            {/* C. Add Graphics / Upload */}
            <div className="space-y-2 border-t border-industrial/25 pt-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-industrial">
                3. GRAPHICS & ARTWORK
              </p>
              <div className="grid grid-cols-3 gap-2">
                {GRAPHIC_PRESETS.map((g) => (
                  <button
                    key={g.key}
                    type="button"
                    onClick={() => addGraphicLayer(g.src)}
                    className="cursor-pointer border border-industrial/35 bg-obsidian p-2 text-[9px] uppercase tracking-[0.14em] text-chrome hover:border-bone hover:text-bone"
                  >
                    + {g.label}
                  </button>
                ))}
              </div>
              <label className="flex min-h-[40px] cursor-pointer items-center justify-center gap-2 border border-dashed border-industrial/50 text-[10px] uppercase tracking-[0.2em] text-chrome hover:border-bone hover:text-bone">
                <Upload className="h-3.5 w-3.5" />
                <span>UPLOAD ARTWORK (PNG / JPG / SVG)</span>
                <input type="file" accept="image/*" onChange={handleUpload} className="sr-only" />
              </label>
            </div>

            {/* D. Selected Layer Controls */}
            {selectedLayer && (
              <div className="space-y-2 border-t border-industrial/25 pt-4">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-bone">
                    SELECTED LAYER ({selectedLayer.type.toUpperCase()})
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setLayers((prev) => prev.filter((l) => l.id !== selectedLayer.id));
                      setSelectedLayerId(null);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 text-[10px] text-industrial hover:text-bone"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> DELETE
                  </button>
                </div>

                {selectedLayer.type === "text" && (
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={selectedLayer.font}
                      onChange={(e) => updateLayer(selectedLayer.id, { font: e.target.value })}
                      className="min-h-[36px] border border-industrial/35 bg-obsidian px-2 text-[10px] uppercase text-bone"
                    >
                      <option value="Oswald">FONT: OSWALD</option>
                      <option value="Syne">FONT: SYNE</option>
                      <option value="Space Grotesk">FONT: GROTESK</option>
                    </select>
                    <input
                      type="color"
                      value={selectedLayer.color ?? "#F1F0EC"}
                      onChange={(e) => updateLayer(selectedLayer.id, { color: e.target.value })}
                      className="h-9 w-full cursor-pointer border border-industrial/35 bg-obsidian p-1"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 text-[10px] uppercase text-chrome">
                  <label>
                    SCALE ({selectedLayer.scale.toFixed(1)}x)
                    <input
                      type="range"
                      min={0.5}
                      max={2.2}
                      step={0.1}
                      value={selectedLayer.scale}
                      onChange={(e) => updateLayer(selectedLayer.id, { scale: Number(e.target.value) })}
                      className="w-full accent-bone"
                    />
                  </label>
                  <label>
                    ROTATE ({selectedLayer.rotation}°)
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={5}
                      value={selectedLayer.rotation}
                      onChange={(e) => updateLayer(selectedLayer.id, { rotation: Number(e.target.value) })}
                      className="w-full accent-bone"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* E. Save & Add to Bag */}
            <div className="space-y-2.5 border-t border-industrial/25 pt-4">
              <input
                type="text"
                value={designName}
                onChange={(e) => setDesignName(e.target.value)}
                placeholder="DESIGN NAME"
                className="min-h-[40px] w-full border border-industrial/35 bg-obsidian px-3 text-xs uppercase tracking-[0.18em] text-bone"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    saveDesign(buildConfig());
                    setStatusMsg("Design JSON saved to your Account.");
                  }}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 border border-chrome/50 text-[10px] font-semibold uppercase tracking-[0.2em] text-bone hover:border-bone"
                >
                  <Save className="h-3.5 w-3.5" /> SAVE DESIGN
                </button>
                <button
                  type="button"
                  onClick={() => addCustomDesignToCart(buildConfig())}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 bg-bone text-[10px] font-bold uppercase tracking-[0.2em] text-obsidian hover:bg-chrome"
                >
                  <ShoppingBag className="h-3.5 w-3.5" /> ADD ({formatInr(garment.priceInr)})
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  const cfg = buildConfig();
                  const blob = new Blob([JSON.stringify(cfg, null, 2)], {
                    type: "application/json",
                  });
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(blob);
                  a.download = `${cfg.name.toLowerCase().replace(/\s+/g, "-")}.json`;
                  a.click();
                }}
                className="min-h-[40px] w-full cursor-pointer border border-industrial/35 text-[10px] font-semibold uppercase tracking-[0.2em] text-industrial hover:border-chrome hover:text-bone"
              >
                EXPORT PRODUCTION JSON SPEC
              </button>
              <Link
                href="/live-fit"
                className="flex min-h-[42px] w-full items-center justify-center border border-industrial/40 text-[10px] font-semibold uppercase tracking-[0.22em] text-chrome hover:border-bone hover:text-bone"
              >
                TRY ON IN LIVE FIT CAMERA →
              </Link>
              {statusMsg && <p className="text-[11px] text-chrome">{statusMsg}</p>}
              {savedDesigns.length > 0 && (
                <p className="text-[10px] uppercase tracking-[0.18em] text-industrial">
                  {savedDesigns.length} SAVED DESIGN(S) IN ACCOUNT
                </p>
              )}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
