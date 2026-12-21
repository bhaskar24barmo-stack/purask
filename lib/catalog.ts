import { IMAGE_REGISTRY } from "./image-registry";
import type { ProductTryOnMetadata } from "@/types/live-fit";

export type GarmentSilhouette = "hoodie" | "tee" | "cargo" | "knit";

export type ProductCategory =
  | "Oversized T-shirts"
  | "Premium Hoodies"
  | "Streetwear Jackets"
  | "Cargo Pants"
  | "Baggy Jeans"
  | "Sweatshirts"
  | "Co-ord Sets & Tracksuits"
  | "Accessories"
  | "Limited Edition Drops";

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  "Oversized T-shirts",
  "Premium Hoodies",
  "Streetwear Jackets",
  "Cargo Pants",
  "Baggy Jeans",
  "Sweatshirts",
  "Co-ord Sets & Tracksuits",
  "Accessories",
  "Limited Edition Drops",
];

export type GenderFilter = "all" | "men" | "women" | "unisex";

export interface ProductColor {
  name: string;
  hex: string;
}

export interface ProductGallery {
  main: string;
  front: string;
  back: string;
  detail: string;
  lifestyle: string;
}

export interface PuraskProduct {
  id: string;
  code: string;
  name: string;
  category: ProductCategory;
  gender: "men" | "women" | "unisex";
  collection: string;
  silhouette: GarmentSilhouette;
  description: string;
  fabricNote: string;
  priceInr: number;
  priceDisplay: string;
  availability: "IN STOCK (DEMO)" | "LIMITED DROP (DEMO)" | "PROTOTYPE / DEMO";
  stockDemo: number;
  isNewArrival?: boolean;
  isBestseller?: boolean;
  isLimitedDrop?: boolean;
  isPrototype: true;
  colors: ProductColor[];
  sizes: string[];
  images: ProductGallery;
  tryOn?: Partial<ProductTryOnMetadata>;
}

export const PROTOTYPE_COLORS: ProductColor[] = [
  { name: "Obsidian Black", hex: "#080808" },
  { name: "Graphite", hex: "#171717" },
  { name: "Chrome Silver", hex: "#C8C8C8" },
  { name: "Off-White", hex: "#F1F0EC" },
];

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export const PROTOTYPE_PRODUCTS: PuraskProduct[] = [
  {
    id: "monolith-hoodie",
    code: "PRK-01",
    name: "MONOLITH HEAVYWEIGHT HOODIE",
    category: "Premium Hoodies",
    gender: "unisex",
    collection: "VOID 01",
    silhouette: "hoodie",
    description:
      "Boxy architectural silhouette with dropped shoulders, double-layered structured hood, and tonal embroidery. Demo pricing & stock shown for prototype verification.",
    fabricNote: "480 GSM Brushed French Terry (Demo Spec)",
    priceInr: 4499,
    priceDisplay: "₹4,499 (DEMO)",
    availability: "IN STOCK (DEMO)",
    stockDemo: 24,
    isNewArrival: true,
    isBestseller: true,
    isPrototype: true,
    colors: PROTOTYPE_COLORS,
    sizes: ["S", "M", "L", "XL"],
    images: {
      main: IMAGE_REGISTRY.products.hoodieBlackModel,
      front: IMAGE_REGISTRY.products.hoodieGreyFlat,
      back: IMAGE_REGISTRY.campaigns.portalBack,
      detail: IMAGE_REGISTRY.details.fleece,
      lifestyle: IMAGE_REGISTRY.products.hoodieCategory,
    },
    tryOn: {
      tryOnEnabled: true,
      tryOnCategory: "upper_body",
      tryOnMode: "image_2d",
      tryOnImageUrl: "/assets/ar/hoodie-001.png",
      tryOnAssetStatus: "ACTIVE",
    },
  },
  {
    id: "chrome-stitch-tee",
    code: "PRK-02",
    name: "CHROME-STITCH OVERSIZED TEE",
    category: "Oversized T-shirts",
    gender: "men",
    collection: "VOID 01",
    silhouette: "tee",
    description:
      "Dropped-shoulder oversized tee with high-density 2cm collar rib and metallic PURASK chest mark.",
    fabricNote: "280 GSM Combed Jersey (Demo Spec)",
    priceInr: 2199,
    priceDisplay: "₹2,199 (DEMO)",
    availability: "IN STOCK (DEMO)",
    stockDemo: 40,
    isNewArrival: true,
    isBestseller: true,
    isPrototype: true,
    colors: PROTOTYPE_COLORS,
    sizes: ["S", "M", "L", "XL"],
    images: {
      main: IMAGE_REGISTRY.products.teeBlackModel,
      front: IMAGE_REGISTRY.products.teeBlackFlat,
      back: IMAGE_REGISTRY.products.teeWhiteBack,
      detail: IMAGE_REGISTRY.details.starEmbroidery,
      lifestyle: IMAGE_REGISTRY.products.oversizedTee,
    },
    tryOn: {
      tryOnEnabled: true,
      tryOnCategory: "upper_body",
      tryOnMode: "image_2d",
      tryOnImageUrl: "/assets/ar/tee-001.png",
      tryOnAssetStatus: "ACTIVE",
    },
  },
  {
    id: "obsidian-cargo-shell",
    code: "PRK-03",
    name: "OBSIDIAN TECHWEAR JACKET",
    category: "Streetwear Jackets",
    gender: "unisex",
    collection: "APEX ARCHIVE",
    silhouette: "cargo",
    description:
      "Structured multi-panel shell jacket with reflective piping, high funnel collar, and concealed storm zip.",
    fabricNote: "Water-Repellent Technical Ripstop (Demo Spec)",
    priceInr: 6999,
    priceDisplay: "₹6,999 (DEMO)",
    availability: "LIMITED DROP (DEMO)",
    stockDemo: 12,
    isNewArrival: true,
    isLimitedDrop: true,
    isPrototype: true,
    colors: PROTOTYPE_COLORS.slice(0, 3),
    sizes: ["S", "M", "L", "XL"],
    images: {
      main: IMAGE_REGISTRY.products.jacketTechModel,
      front: IMAGE_REGISTRY.products.techwearHero,
      back: IMAGE_REGISTRY.campaigns.neonVoid,
      detail: IMAGE_REGISTRY.details.fleece,
      lifestyle: IMAGE_REGISTRY.campaigns.groupLook,
    },
    tryOn: {
      tryOnEnabled: true,
      tryOnCategory: "upper_body",
      tryOnMode: "image_2d",
      tryOnImageUrl: "/assets/ar/jacket-001.png",
      tryOnAssetStatus: "ACTIVE",
    },
  },
  {
    id: "kinetic-knit-sleeve",
    code: "PRK-04",
    name: "STAR-SIGIL WHITE OVERSIZED TEE",
    category: "Oversized T-shirts",
    gender: "women",
    collection: "VOID 01",
    silhouette: "tee",
    description:
      "Crisp bone-white boxy fit with embroidered PURASK star sigil on chest and elongated back print.",
    fabricNote: "260 GSM Heavy Cotton (Demo Spec)",
    priceInr: 2299,
    priceDisplay: "₹2,299 (DEMO)",
    availability: "IN STOCK (DEMO)",
    stockDemo: 30,
    isBestseller: true,
    isPrototype: true,
    colors: [PROTOTYPE_COLORS[3], PROTOTYPE_COLORS[0]],
    sizes: ["XS", "S", "M", "L"],
    images: {
      main: IMAGE_REGISTRY.products.teeWhiteModel,
      front: IMAGE_REGISTRY.products.teeWhiteBack,
      back: IMAGE_REGISTRY.products.teeWhiteBack,
      detail: IMAGE_REGISTRY.details.starEmbroidery,
      lifestyle: IMAGE_REGISTRY.products.womenTeeJeans,
    },
  },
  {
    id: "utility-cargo-pant",
    code: "PRK-05",
    name: "INDUSTRIAL 8-POCKET CARGO PANT",
    category: "Cargo Pants",
    gender: "unisex",
    collection: "APEX ARCHIVE",
    silhouette: "cargo",
    description:
      "Wide-leg utility cargo with gusseted bellow pockets, articulated knees, and adjustable ankle drawcords.",
    fabricNote: "340 GSM Washed Cotton Twill (Demo Spec)",
    priceInr: 3999,
    priceDisplay: "₹3,999 (DEMO)",
    availability: "IN STOCK (DEMO)",
    stockDemo: 18,
    isBestseller: true,
    isPrototype: true,
    colors: PROTOTYPE_COLORS.slice(0, 2),
    sizes: ["S", "M", "L", "XL"],
    images: {
      main: IMAGE_REGISTRY.products.cargoBaggy,
      front: IMAGE_REGISTRY.products.cargoBlackFlat,
      back: IMAGE_REGISTRY.products.womenCargoModel,
      detail: IMAGE_REGISTRY.details.fleece,
      lifestyle: IMAGE_REGISTRY.products.womenCargoModel,
    },
  },
  {
    id: "raw-washed-baggy-denim",
    code: "PRK-06",
    name: "ACID-WASHED BAGGY DENIM",
    category: "Baggy Jeans",
    gender: "women",
    collection: "STREET CULT",
    silhouette: "cargo",
    description:
      "Relaxed wide-cut charcoal denim with subtle acid distressing and oversized back pocket hardware.",
    fabricNote: "14 oz Raw Selvedge Denim (Demo Spec)",
    priceInr: 4299,
    priceDisplay: "₹4,299 (DEMO)",
    availability: "IN STOCK (DEMO)",
    stockDemo: 15,
    isNewArrival: true,
    isPrototype: true,
    colors: [PROTOTYPE_COLORS[1], PROTOTYPE_COLORS[0]],
    sizes: ["XS", "S", "M", "L"],
    images: {
      main: IMAGE_REGISTRY.products.womenStreet,
      front: IMAGE_REGISTRY.products.womenTeeJeans,
      back: IMAGE_REGISTRY.products.womenCargoModel,
      detail: IMAGE_REGISTRY.details.fleece,
      lifestyle: IMAGE_REGISTRY.products.womenJacketModel,
    },
  },
  {
    id: "obsidian-crew-sweatshirt",
    code: "PRK-07",
    name: "OBSIDIAN MINIMAL CREWNECK",
    category: "Sweatshirts",
    gender: "men",
    collection: "ESSENTIALS",
    silhouette: "knit",
    description:
      "Clean boxy crewneck sweatshirt engineered with reverse-weave side gussets and tonal chest mark.",
    fabricNote: "440 GSM Loopback Terry (Demo Spec)",
    priceInr: 3499,
    priceDisplay: "₹3,499 (DEMO)",
    availability: "IN STOCK (DEMO)",
    stockDemo: 22,
    isPrototype: true,
    colors: PROTOTYPE_COLORS,
    sizes: ["S", "M", "L", "XL"],
    images: {
      main: IMAGE_REGISTRY.products.minimalistTee,
      front: IMAGE_REGISTRY.products.hoodieGreyFlat,
      back: IMAGE_REGISTRY.products.teeBlackFlat,
      detail: IMAGE_REGISTRY.details.fleece,
      lifestyle: IMAGE_REGISTRY.campaigns.darkLuxury,
    },
  },
  {
    id: "sigil-vintage-drop-tee",
    code: "PRK-08",
    name: "SIGIL ACID-WASH DROP TEE",
    category: "Limited Edition Drops",
    gender: "unisex",
    collection: "LIMITED 001",
    silhouette: "tee",
    description:
      "Numbered limited drop featuring chrome-inspired cyber-sigilism chest artwork on distressed charcoal jersey.",
    fabricNote: "300 GSM Vintage Enzyme-Washed Jersey (Demo Spec)",
    priceInr: 2899,
    priceDisplay: "₹2,899 (DEMO)",
    availability: "LIMITED DROP (DEMO)",
    stockDemo: 9,
    isLimitedDrop: true,
    isNewArrival: true,
    isPrototype: true,
    colors: [PROTOTYPE_COLORS[1], PROTOTYPE_COLORS[0]],
    sizes: ["S", "M", "L", "XL"],
    images: {
      main: IMAGE_REGISTRY.products.teeGraphicModel,
      front: IMAGE_REGISTRY.products.vintageGrunge,
      back: IMAGE_REGISTRY.products.teeBlackFlat,
      detail: IMAGE_REGISTRY.details.starEmbroidery,
      lifestyle: IMAGE_REGISTRY.campaigns.neonVoid,
    },
  },
  {
    id: "women-cropped-shell",
    code: "PRK-09",
    name: "APEX WOMEN CROPPED BOMBER",
    category: "Streetwear Jackets",
    gender: "women",
    collection: "APEX ARCHIVE",
    silhouette: "cargo",
    description:
      "Cropped architectural bomber with exaggerated sleeves, matte obsidian finish, and heavy chrome hardware.",
    fabricNote: "Matte Nylon Twill + Quilted Lining (Demo Spec)",
    priceInr: 5899,
    priceDisplay: "₹5,899 (DEMO)",
    availability: "IN STOCK (DEMO)",
    stockDemo: 14,
    isNewArrival: true,
    isPrototype: true,
    colors: [PROTOTYPE_COLORS[0], PROTOTYPE_COLORS[1]],
    sizes: ["XS", "S", "M", "L"],
    images: {
      main: IMAGE_REGISTRY.products.womenJacketModel,
      front: IMAGE_REGISTRY.products.womenStreet,
      back: IMAGE_REGISTRY.products.jacketTechModel,
      detail: IMAGE_REGISTRY.details.fleece,
      lifestyle: IMAGE_REGISTRY.products.womenCargoModel,
    },
  },
  {
    id: "chrome-pack-accessories",
    code: "PRK-10",
    name: "PURASK CAPSULE ARCHIVE PACK",
    category: "Accessories",
    gender: "unisex",
    collection: "ESSENTIALS",
    silhouette: "knit",
    description:
      "Curated essential pack with woven hangtags, chrome hardware keychain, and heavyweight cotton tote.",
    fabricNote: "Brushed Steel + 500 GSM Canvas (Demo Spec)",
    priceInr: 1499,
    priceDisplay: "₹1,499 (DEMO)",
    availability: "IN STOCK (DEMO)",
    stockDemo: 35,
    isPrototype: true,
    colors: [PROTOTYPE_COLORS[0], PROTOTYPE_COLORS[2]],
    sizes: ["ONE SIZE"],
    images: {
      main: IMAGE_REGISTRY.details.flatlayPack,
      front: IMAGE_REGISTRY.details.starEmbroidery,
      back: IMAGE_REGISTRY.details.fleece,
      detail: IMAGE_REGISTRY.details.starEmbroidery,
      lifestyle: IMAGE_REGISTRY.campaigns.groupLook,
    },
  },
  {
    id: "void-coord-tracksuit",
    code: "PRK-11",
    name: "VOID FULL-BODY CO-ORD TRACKSUIT",
    category: "Co-ord Sets & Tracksuits",
    gender: "unisex",
    collection: "VOID 01",
    silhouette: "hoodie",
    description:
      "Matched architectural top and wide-leg utility trouser co-ord set engineered for full-body streetwear proportions.",
    fabricNote: "420 GSM Heavy Interlock Knit (Demo Spec)",
    priceInr: 6899,
    priceDisplay: "₹6,899 (DEMO)",
    availability: "IN STOCK (DEMO)",
    stockDemo: 16,
    isNewArrival: true,
    isPrototype: true,
    colors: PROTOTYPE_COLORS,
    sizes: ["S", "M", "L", "XL"],
    images: {
      main: IMAGE_REGISTRY.campaigns.darkLuxury,
      front: IMAGE_REGISTRY.campaigns.darkLuxury,
      back: IMAGE_REGISTRY.campaigns.portalBack,
      detail: IMAGE_REGISTRY.details.fleece,
      lifestyle: IMAGE_REGISTRY.campaigns.groupLook,
    },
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
