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
import type { PuraskProduct } from "@/lib/catalog";

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  colorName: string;
  colorHex: string;
  size: string;
  quantity: number;
  priceDisplay: string;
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
  cart: CartItem[];
  cartCount: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: PuraskProduct, colorName: string, colorHex: string, size: string) => void;
  updateQty: (key: string, delta: number) => void;
  removeFromCart: (key: string) => void;
  muted: boolean;
  toggleMute: () => void;
  reducedMotion: boolean;
  isMobile: boolean;
  lowPower: boolean;
}

const UniverseContext = createContext<UniverseContextValue | null>(null);
const CART_STORAGE_KEY = "purask_demo_cart_v1";

export function UniverseProvider({ children }: { children: ReactNode }) {
  const [portalEntered, setPortalEntered] = useState(false);
  const [activeZone, setActiveZone] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<PuraskProduct | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [muted, setMuted] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [lowPower, setLowPower] = useState(false);
  const [jumpFn, setJumpFn] = useState<((zoneIndex: number) => void) | null>(null);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const raw = localStorage.getItem(CART_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as CartItem[];
          if (Array.isArray(parsed)) setCart(parsed);
        }
      } catch {
        // ignore invalid storage
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota errors
    }
  }, [cart]);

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
      if (reduced) {
        setPortalEntered(true);
      }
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
    (product: PuraskProduct, colorName: string, colorHex: string, size: string) => {
      audioEngine.playClick();
      const key = `${product.id}:${colorName}:${size}`;
      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) =>
            i.key === key ? { ...i, quantity: i.quantity + 1 } : i
          );
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            name: product.name,
            colorName,
            colorHex,
            size,
            quantity: 1,
            priceDisplay: product.priceDisplay,
          },
        ];
      });
      setCartOpen(true);
    },
    []
  );

  const updateQty = useCallback((key: string, delta: number) => {
    audioEngine.playClick();
    setCart((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((key: string) => {
    audioEngine.playClick();
    setCart((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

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
      cart,
      cartCount,
      cartOpen,
      setCartOpen,
      addToCart,
      updateQty,
      removeFromCart,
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
      cart,
      cartCount,
      cartOpen,
      addToCart,
      updateQty,
      removeFromCart,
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
