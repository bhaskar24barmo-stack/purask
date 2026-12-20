"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { audioEngine } from "@/lib/audio";
import { PROTOTYPE_PRODUCTS, type PuraskProduct } from "@/lib/catalog";

export interface CustomDesignLayer {
  id: string;
  type: "text" | "graphic" | "upload";
  side: "front" | "back";
  content: string; // text string, graphic key, or dataURL
  font?: string;
  color?: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  scale: number; // 0.4..2.5
  rotation: number; // -180..180
}

export interface CustomDesignConfig {
  id: string;
  name: string;
  garmentType: "Oversized Tee" | "Heavyweight Hoodie" | "Boxy Sweatshirt" | "Tech Jacket";
  garmentColorName: string;
  garmentColorHex: string;
  size: string;
  priceInr: number;
  layers: CustomDesignLayer[];
  previewDataUrl?: string;
  createdAt: string;
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  image?: string;
  colorName: string;
  colorHex: string;
  size: string;
  quantity: number;
  priceInr: number;
  priceDisplay: string;
  customDesign?: CustomDesignConfig;
}

export interface DemoUser {
  name: string;
  email: string;
}

export interface DemoAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  pin: string;
}

export interface DemoOrder {
  id: string;
  createdAt: string;
  status: "PENDING VERIFICATION (SANDBOX)" | "PROCESSING" | "SHIPPED" | "DELIVERED";
  customerName: string;
  email: string;
  totalInr: number;
  paymentMethod: string;
  items: CartItem[];
}

export interface PromoBanner {
  id: string;
  title: string;
  subtitle: string;
  active: boolean;
}

interface UniverseContextValue {
  portalEntered: boolean;
  enterPortal: (skipSound?: boolean) => void;
  activeZone: number;
  setActiveZone: (zone: number) => void;
  scrollProgress: number;
  setScrollProgress: (p: number) => void;
  jumpToZone: (zoneIndex: number) => void;
  registerJumpHandler: (fn: ((zoneIndex: number) => void) | null) => void;
  selectedProduct: PuraskProduct | null;
  setSelectedProduct: (product: PuraskProduct | null) => void;
  products: PuraskProduct[];
  addProduct: (product: PuraskProduct) => void;
  updateProduct: (product: PuraskProduct) => void;
  deleteProduct: (id: string) => void;
  banners: PromoBanner[];
  toggleBanner: (id: string) => void;
  cart: CartItem[];
  cartCount: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (
    product: PuraskProduct,
    colorName: string,
    colorHex: string,
    size: string,
    qty?: number
  ) => void;
  addCustomDesignToCart: (design: CustomDesignConfig) => void;
  updateQty: (key: string, delta: number) => void;
  updateCartSize: (key: string, nextSize: string) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  couponCode: string;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  subtotalInr: number;
  discountInr: number;
  deliveryInr: number;
  totalInr: number;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => void;
  savedDesigns: CustomDesignConfig[];
  saveDesign: (design: CustomDesignConfig) => void;
  deleteDesign: (id: string) => void;
  user: DemoUser | null;
  loginDemo: (name: string, email: string) => void;
  logoutDemo: () => void;
  addresses: DemoAddress[];
  addAddress: (addr: Omit<DemoAddress, "id">) => void;
  demoOrders: DemoOrder[];
  placeSandboxOrder: (order: Omit<DemoOrder, "id" | "createdAt" | "status">) => DemoOrder;
  updateOrderStatus: (orderId: string, status: DemoOrder["status"]) => void;
  muted: boolean;
  toggleMute: () => void;
  reducedMotion: boolean;
  isMobile: boolean;
  lowPower: boolean;
}

const UniverseContext = createContext<UniverseContextValue | null>(null);

const STORAGE_KEYS = {
  cart: "purask_cart_v2",
  wishlist: "purask_wishlist_v2",
  designs: "purask_designs_v2",
  products: "purask_admin_products_v2",
  orders: "purask_demo_orders_v2",
  user: "purask_demo_user_v2",
  addresses: "purask_demo_addresses_v2",
};

const DEFAULT_BANNERS: PromoBanner[] = [
  {
    id: "drop-01",
    title: "VOID 01 // LIMITED DROP",
    subtitle: "Use demo code PURASK10 for 10% off prototype bag.",
    active: true,
  },
];

export function UniverseProvider({ children }: { children: ReactNode }) {
  const [portalEntered, setPortalEntered] = useState(false);
  const [activeZone, setActiveZone] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<PuraskProduct | null>(null);

  const [products, setProducts] = useState<PuraskProduct[]>(PROTOTYPE_PRODUCTS);
  const [banners, setBanners] = useState<PromoBanner[]>(DEFAULT_BANNERS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [savedDesigns, setSavedDesigns] = useState<CustomDesignConfig[]>([]);
  const [user, setUser] = useState<DemoUser | null>(null);
  const [addresses, setAddresses] = useState<DemoAddress[]>([]);
  const [demoOrders, setDemoOrders] = useState<DemoOrder[]>([]);

  const [muted, setMuted] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [lowPower, setLowPower] = useState(false);
  const [jumpFn, setJumpFn] = useState<((zoneIndex: number) => void) | null>(null);

  // Hydrate persisted prototype state safely on client
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const c = localStorage.getItem(STORAGE_KEYS.cart);
        if (c) setCart(JSON.parse(c) as CartItem[]);
        const w = localStorage.getItem(STORAGE_KEYS.wishlist);
        if (w) setWishlistIds(JSON.parse(w) as string[]);
        const d = localStorage.getItem(STORAGE_KEYS.designs);
        if (d) setSavedDesigns(JSON.parse(d) as CustomDesignConfig[]);
        const p = localStorage.getItem(STORAGE_KEYS.products);
        if (p) {
          const parsed = JSON.parse(p) as PuraskProduct[];
          if (Array.isArray(parsed) && parsed.length > 0) setProducts(parsed);
        }
        const o = localStorage.getItem(STORAGE_KEYS.orders);
        if (o) setDemoOrders(JSON.parse(o) as DemoOrder[]);
        const u = localStorage.getItem(STORAGE_KEYS.user);
        if (u) setUser(JSON.parse(u) as DemoUser);
        const a = localStorage.getItem(STORAGE_KEYS.addresses);
        if (a) setAddresses(JSON.parse(a) as DemoAddress[]);
      } catch {
        // ignore storage parse failures
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {}
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlistIds));
    } catch {}
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.designs, JSON.stringify(savedDesigns));
    } catch {}
  }, [savedDesigns]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    } catch {}
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(demoOrders));
    } catch {}
  }, [demoOrders]);

  useEffect(() => {
    try {
      if (user) localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
      else localStorage.removeItem(STORAGE_KEYS.user);
    } catch {}
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.addresses, JSON.stringify(addresses));
    } catch {}
  }, [addresses]);

  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth < 768;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const nav = navigator as Navigator & { deviceMemory?: number };
      const low =
        mobile &&
        ((nav.hardwareConcurrency && nav.hardwareConcurrency <= 4) ||
          (nav.deviceMemory && nav.deviceMemory <= 4));
      setIsMobile(mobile);
      setReducedMotion(reduced);
      setLowPower(Boolean(low));
      if (reduced) setPortalEntered(true);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const enterPortal = useCallback((skipSound = false) => {
    setPortalEntered(true);
    if (!skipSound) {
      audioEngine.unlockAndStart();
      audioEngine.playPortalSweep();
      setMuted(false);
    }
  }, []);

  const toggleMute = useCallback(() => {
    const next = !muted;
    audioEngine.setMuted(next);
    setMuted(next);
  }, [muted]);

  const registerJumpHandler = useCallback(
    (fn: ((zoneIndex: number) => void) | null) => {
      setJumpFn(() => fn);
    },
    []
  );

  const jumpToZone = useCallback(
    (zoneIndex: number) => {
      audioEngine.playClick();
      setActiveZone(zoneIndex);
      if (jumpFn) jumpFn(zoneIndex);
    },
    [jumpFn]
  );

  const addToCart = useCallback(
    (
      product: PuraskProduct,
      colorName: string,
      colorHex: string,
      size: string,
      qty = 1
    ) => {
      audioEngine.playClick();
      const key = `${product.id}:${colorName}:${size}`;
      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) =>
            i.key === key ? { ...i, quantity: i.quantity + qty } : i
          );
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            name: product.name,
            image: product.images.main,
            colorName,
            colorHex,
            size,
            quantity: qty,
            priceInr: product.priceInr,
            priceDisplay: product.priceDisplay,
          },
        ];
      });
      setCartOpen(true);
    },
    []
  );

  const addCustomDesignToCart = useCallback((design: CustomDesignConfig) => {
    audioEngine.playClick();
    const key = `custom:${design.id}:${design.size}`;
    setCart((prev) => [
      ...prev,
      {
        key,
        productId: "custom-studio",
        name: `CUSTOM ${design.garmentType.toUpperCase()} — ${design.name}`,
        image: design.previewDataUrl,
        colorName: design.garmentColorName,
        colorHex: design.garmentColorHex,
        size: design.size,
        quantity: 1,
        priceInr: design.priceInr,
        priceDisplay: `₹${design.priceInr.toLocaleString("en-IN")} (CUSTOM DEMO)`,
        customDesign: design,
      },
    ]);
    setCartOpen(true);
  }, []);

  const updateQty = useCallback((key: string, delta: number) => {
    audioEngine.playClick();
    setCart((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  }, []);

  const updateCartSize = useCallback((key: string, nextSize: string) => {
    setCart((prev) =>
      prev.map((i) => (i.key === key ? { ...i, size: nextSize } : i))
    );
  }, []);

  const removeFromCart = useCallback((key: string) => {
    audioEngine.playClick();
    setCart((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const applyCoupon = useCallback((code: string) => {
    const clean = code.trim().toUpperCase();
    if (clean === "PURASK10" || clean === "BEYOND10") {
      setCouponCode(clean);
      return { ok: true, message: `Coupon ${clean} applied (10% demo discount).` };
    }
    if (clean === "") {
      setCouponCode("");
      return { ok: true, message: "Coupon cleared." };
    }
    return { ok: false, message: "Invalid demo coupon. Try PURASK10." };
  }, []);

  const toggleWishlist = useCallback((productId: string) => {
    audioEngine.playClick();
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  }, []);

  const saveDesign = useCallback((design: CustomDesignConfig) => {
    audioEngine.playClick();
    setSavedDesigns((prev) => [design, ...prev.filter((d) => d.id !== design.id)]);
  }, []);

  const deleteDesign = useCallback((id: string) => {
    setSavedDesigns((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const addProduct = useCallback((product: PuraskProduct) => {
    setProducts((prev) => [product, ...prev]);
  }, []);

  const updateProduct = useCallback((product: PuraskProduct) => {
    setProducts((prev) => prev.map((p) => (p.id === product.id ? product : p)));
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const toggleBanner = useCallback((id: string) => {
    setBanners((prev) =>
      prev.map((b) => (b.id === id ? { ...b, active: !b.active } : b))
    );
  }, []);

  const loginDemo = useCallback((name: string, email: string) => {
    setUser({ name, email });
  }, []);

  const logoutDemo = useCallback(() => {
    setUser(null);
  }, []);

  const addAddress = useCallback((addr: Omit<DemoAddress, "id">) => {
    setAddresses((prev) => [{ ...addr, id: `addr_${Date.now()}` }, ...prev]);
  }, []);

  const placeSandboxOrder = useCallback(
    (order: Omit<DemoOrder, "id" | "createdAt" | "status">) => {
      const created: DemoOrder = {
        ...order,
        id: `PRK-${Math.floor(100000 + Math.random() * 900000)}`,
        createdAt: new Date().toISOString(),
        status: "PENDING VERIFICATION (SANDBOX)",
      };
      setDemoOrders((prev) => [created, ...prev]);
      return created;
    },
    []
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: DemoOrder["status"]) => {
      setDemoOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
    },
    []
  );

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const subtotalInr = useMemo(
    () => cart.reduce((acc, item) => acc + item.priceInr * item.quantity, 0),
    [cart]
  );

  const discountInr = useMemo(
    () => (couponCode ? Math.round(subtotalInr * 0.1) : 0),
    [subtotalInr, couponCode]
  );

  const deliveryInr = useMemo(() => {
    if (subtotalInr === 0) return 0;
    return subtotalInr >= 4999 ? 0 : 199;
  }, [subtotalInr]);

  const totalInr = Math.max(0, subtotalInr - discountInr + deliveryInr);

  const value = useMemo<UniverseContextValue>(
    () => ({
      portalEntered,
      enterPortal,
      activeZone,
      setActiveZone,
      scrollProgress,
      setScrollProgress,
      jumpToZone,
      registerJumpHandler,
      selectedProduct,
      setSelectedProduct,
      products,
      addProduct,
      updateProduct,
      deleteProduct,
      banners,
      toggleBanner,
      cart,
      cartCount,
      cartOpen,
      setCartOpen,
      addToCart,
      addCustomDesignToCart,
      updateQty,
      updateCartSize,
      removeFromCart,
      clearCart,
      couponCode,
      applyCoupon,
      subtotalInr,
      discountInr,
      deliveryInr,
      totalInr,
      wishlistIds,
      toggleWishlist,
      savedDesigns,
      saveDesign,
      deleteDesign,
      user,
      loginDemo,
      logoutDemo,
      addresses,
      addAddress,
      demoOrders,
      placeSandboxOrder,
      updateOrderStatus,
      muted,
      toggleMute,
      reducedMotion,
      isMobile,
      lowPower,
    }),
    [
      portalEntered,
      enterPortal,
      activeZone,
      scrollProgress,
      jumpToZone,
      registerJumpHandler,
      selectedProduct,
      products,
      addProduct,
      updateProduct,
      deleteProduct,
      banners,
      toggleBanner,
      cart,
      cartCount,
      cartOpen,
      addToCart,
      addCustomDesignToCart,
      updateQty,
      updateCartSize,
      removeFromCart,
      clearCart,
      couponCode,
      applyCoupon,
      subtotalInr,
      discountInr,
      deliveryInr,
      totalInr,
      wishlistIds,
      toggleWishlist,
      savedDesigns,
      saveDesign,
      deleteDesign,
      user,
      loginDemo,
      logoutDemo,
      addresses,
      addAddress,
      demoOrders,
      placeSandboxOrder,
      updateOrderStatus,
      muted,
      toggleMute,
      reducedMotion,
      isMobile,
      lowPower,
    ]
  );

  return (
    <UniverseContext.Provider value={value}>{children}</UniverseContext.Provider>
  );
}

export function useUniverse() {
  const ctx = useContext(UniverseContext);
  if (!ctx) {
    throw new Error("useUniverse must be used inside UniverseProvider");
  }
  return ctx;
}
