# PURASK — 8-Effect 3D & WebGL Implementation Plan

## 1. Existing Repository Audit (`E:\purask-web`)

- **Framework & Language:** Next.js `16.5.3` (App Router + Turbopack, static export `output: "export"`), React `19.3.1`, TypeScript `5` (`strict: true`), Tailwind CSS `4.3.3`. (Does not use Vite; uses Next.js App Router.)
- **Homepage & Routing:**
  - `/` (`app/page.tsx`): Renders `UniverseExperience` (3D `OpeningPortal`, 6 scroll-driven 3D zones via GSAP `ScrollTrigger` + `Canvas`, `UniverseHUD`, and `StorefrontSections`).
  - `/lookbook` (`app/lookbook/page.tsx`): 6-chapter `ScrollSequence` + `StorefrontSections`.
  - `/shop`, `/product`, `/studio`, `/live-fit`, `/cart`, `/checkout`, `/account`, `/admin`, `/about`, `/showroom`.
- **State & Shopping Integration:** `lib/universe-store.tsx` (`UniverseProvider` + `localStorage` persistence) manages `products` (`lib/catalog.ts`, 11 demo items across 9 categories), `cart`, `wishlistIds`, `savedDesigns`, and `demoOrders`.
- **Existing 3D & Animation Stack:**
  - `three` (`^0.187.0`), `@types/three`, `@react-three/fiber` (`^9.8.2`), `@react-three/drei` (`^10.7.9`), `gsap` (`^3.15.1`), `framer-motion` (`^15.0.3`), `lucide-react` (`^1.94.0`).
  - Newly added: `lenis` for smooth scrolling.
- **Real Brand & Campaign Assets:**
  - `public/catalog/`: 26+ dark-luxury streetwear & campaign photos (`campaign-neon-void.jpg`, `campaign-portal-back.jpg`, `cat-dark-luxury.jpg`, `cat-techwear.jpg`, `cat-vintage-grunge.jpg`, `cat-women-street.jpg`, `cat-campaign-group.jpg`, product fronts/backs/details).
  - `public/brand/`: `purask-chrome-lockup.jpg`, `purask-pk-mark.jpg`, `purask-wordmark-chrome.jpg`.
  - `public/frames/` + `public/video/video-manifest.json`: 6-chapter lookbook frame sequences.

---

## 2. Proposed Component Architecture (`components/effects/`)

All 8 effects will be built as modular, reusable components under `components/effects/` without deleting existing 3D Universe, Storefront, Studio, or Live Fit functionality:

1. `components/effects/ParticlePortrait.tsx` (Effect 03) — Three.js `BufferGeometry` + custom GLSL vertex/fragment shader sampling `/catalog/campaign-neon-void.jpg` (or configurable image) into thousands of GPU particles with mouse 3D displacement and scroll scatter/reform.
2. `components/effects/ThreeDParallax.tsx` (Effect 01) — React Three Fiber layered 3D fashion hero (`background`, `subject`, `foreground` depth planes) with mouse/touch perspective, scroll depth, GSAP smoothing, and reduced-motion fallback.
3. `components/effects/LiquidDistortion.tsx` (Effect 02) — Custom WebGL `ShaderMaterial` + GLSL simplex/FBM noise UV displacement triggered by GSAP `ScrollTrigger` and cursor velocity for editorial transitions.
4. `components/effects/VenomButton.tsx` (Effect 04) — Interactive SVG procedural tendril CTA button reacting to cursor/touch/focus while preserving native `<button>` / `<Link>` semantics and readability.
5. `components/effects/SpiralGallery.tsx` (Effect 05) — React Three Fiber 3D spiral product showcase using real `products` from `UniverseProvider`, orbiting around the central `BEYOND THE ORDINARY.` headline; hover brings pieces forward and click navigates to `/product?id=...`.
6. `components/effects/ImageAccordion.tsx` (Effect 06) — Responsive horizontal campaign accordion using PURASK campaign images (`cat-dark-luxury.jpg`, `cat-techwear.jpg`, `cat-vintage-grunge.jpg`, `cat-women-street.jpg`, `campaign-portal-back.jpg`) with hover/tap expansion and lightbox modal.
7. `components/effects/ASCIIAnimation.tsx` (Effect 07) — HTML `<canvas>` ASCII renderer cycling authorized lookbook frames/video with `ORIGINAL` vs `ASCII` mode toggle, mobile resolution scaling, and optional scroll sync.
8. `components/effects/DitherExplosion.tsx` (Effect 08) — Custom GLSL + Three.js dithered particle burst synchronized with GSAP `ScrollTrigger` that explodes a campaign image into directional light streaks and reforms cleanly.
9. `components/effects/ShowcaseTimeline.tsx` (Step 5) — Coordinates all 8 effects in sequence on `/lookbook` (and integrated into `StorefrontSections.tsx`) with Lenis smooth scroll, shared GSAP `ScrollTrigger` lifecycle, lazy mounting, and WebGL resource disposal.

---

## 3. Performance, Disposal & Accessibility Strategy

- **GPU Disposal:** Every Three.js `BufferGeometry`, `ShaderMaterial`, and `Texture` is disposed on unmount (`geometry.dispose()`, `material.dispose()`, `texture.dispose()`).
- **Mobile & Low-Power Optimization:** Particle counts scale down on mobile/low-power devices (`isMobile || lowPower` from `useUniverse()`); `dpr` capped at `[1, 1.5]`.
- **Reduced Motion:** `prefers-reduced-motion` and `useUniverse().reducedMotion` fall back cleanly to static editorial imagery without disabling navigation or shopping actions.
- **No Overlapping ScrollTriggers:** All scroll-linked effects use scoped `gsap.context()` cleanup and `ScrollTrigger.refresh()` coordination.
