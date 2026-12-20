export type GarmentSilhouette = "hoodie" | "tee" | "cargo" | "knit";

export interface ProductColor {
  name: string;
  hex: string;
}

export interface PuraskProduct {
  id: string;
  code: string;
  name: string;
  category: string;
  silhouette: GarmentSilhouette;
  description: string;
  fabricNote: string;
  priceDisplay: string;
  availability: string;
  isPrototype: true;
  colors: ProductColor[];
  sizes: string[];
}

export const PROTOTYPE_COLORS: ProductColor[] = [
  { name: "Obsidian Black", hex: "#080808" },
  { name: "Graphite", hex: "#171717" },
  { name: "Chrome Silver", hex: "#C8C8C8" },
  { name: "Off-White", hex: "#F1F0EC" },
];

export const PROTOTYPE_PRODUCTS: PuraskProduct[] = [
  {
    id: "monolith-hoodie",
    code: "PRK-01",
    name: "MONOLITH HEAVYWEIGHT HOODIE",
    category: "OUTERWEAR / PROTOTYPE",
    silhouette: "hoodie",
    description:
      "Boxy architectural silhouette with dropped shoulders and sculptural double-layered hood. 3D preview uses a procedural prototype until final .glb garment scan is supplied.",
    fabricNote: "Fabric specs & GSM pending final mill confirmation (DEMO).",
    priceDisplay: "TBA (DEMO)",
    availability: "PROTOTYPE PREVIEW",
    isPrototype: true,
    colors: PROTOTYPE_COLORS,
    sizes: ["S", "M", "L", "XL"],
  },
  {
    id: "chrome-stitch-tee",
    code: "PRK-02",
    name: "CHROME-STITCH OVERSIZED TEE",
    category: "ESSENTIALS / PROTOTYPE",
    silhouette: "tee",
    description:
      "Extended sleeve cut with high-density collar ribbing and metallic seam detailing. Replaceable 3D prototype slot.",
    fabricNote: "Fabric specs & GSM pending final mill confirmation (DEMO).",
    priceDisplay: "TBA (DEMO)",
    availability: "PROTOTYPE PREVIEW",
    isPrototype: true,
    colors: PROTOTYPE_COLORS,
    sizes: ["S", "M", "L", "XL"],
  },
  {
    id: "obsidian-cargo-shell",
    code: "PRK-03",
    name: "OBSIDIAN ARCHITECTURAL SHELL",
    category: "TECHWEAR / PROTOTYPE",
    silhouette: "cargo",
    description:
      "Multi-panel structured outerwear shell engineered for modular layering across the PURASK Studio system.",
    fabricNote: "Fabric specs pending final mill confirmation (DEMO).",
    priceDisplay: "TBA (DEMO)",
    availability: "PROTOTYPE PREVIEW",
    isPrototype: true,
    colors: PROTOTYPE_COLORS,
    sizes: ["S", "M", "L", "XL"],
  },
  {
    id: "kinetic-knit-sleeve",
    code: "PRK-04",
    name: "KINETIC SLEEVE KNIT",
    category: "ARCHIVE / PROTOTYPE",
    silhouette: "knit",
    description:
      "Sculpted long-sleeve knit with articulated elbow panelling and tonal chrome hardware.",
    fabricNote: "Fabric specs pending final mill confirmation (DEMO).",
    priceDisplay: "TBA (DEMO)",
    availability: "PROTOTYPE PREVIEW",
    isPrototype: true,
    colors: PROTOTYPE_COLORS,
    sizes: ["S", "M", "L", "XL"],
  },
];

export interface ZoneMeta {
  index: number;
  code: string;
  name: string;
  subtitle: string;
  z: number;
  progress: number;
}

export const UNIVERSE_ZONES: ZoneMeta[] = [
  {
    index: 0,
    code: "ZONE 01",
    name: "THE VOID",
    subtitle: "Monumental obsidian architecture & PURASK chrome identity.",
    z: 0,
    progress: 0.0,
  },
  {
    index: 1,
    code: "ZONE 02",
    name: "THE ARCHIVE",
    subtitle: "Campaign frames, street culture & visual artifacts.",
    z: -30,
    progress: 0.2,
  },
  {
    index: 2,
    code: "ZONE 03",
    name: "THE COLLECTION",
    subtitle: "Floating 3D garment pedestals. Click any piece to inspect.",
    z: -60,
    progress: 0.4,
  },
  {
    index: 3,
    code: "ZONE 04",
    name: "THE CAMPAIGN",
    subtitle: "Editorial monoliths under moving industrial spotlights.",
    z: -90,
    progress: 0.6,
  },
  {
    index: 4,
    code: "ZONE 05",
    name: "THE STORE",
    subtitle: "Interactive prototype catalogue & 3D product configurator.",
    z: -120,
    progress: 0.8,
  },
  {
    index: 5,
    code: "ZONE 06",
    name: "THE EXIT",
    subtitle: "BEYOND THE ORDINARY. Dispatch, social & studio contact.",
    z: -150,
    progress: 1.0,
  },
];
