# PURASK LIVE FIT — System Architecture (Task 0 Audit)

## 1. Existing Repository Audit (`E:\purask-web`)

| Layer | Current Implementation | Observed Details |
| :--- | :--- | :--- |
| **Framework & Runtime** | Next.js `16.5.3` (App Router + Turbopack), React `19.3.1`, TypeScript `5` | Static export configured in `next.config.ts` (`output: "export"`, `images.unoptimized: true`). |
| **Styling & Design System** | Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), CSS variables in `app/globals.css` | Tokens: `--color-obsidian` (`#080808`), `--color-graphite` (`#171717`), `--color-bone` (`#f1f0ec`), `--color-industrial` (`#6e6e6e`), `--color-chrome` (`#c8c8c8`), `--color-burgundy` (`#791e29`). Fonts: `Syne` (`--font-display`), `Oswald` (`--font-condensed`), `Space Grotesk` (`--font-sans`). |
| **Routing (App Router)** | Static routes in `app/` | `/`, `/shop`, `/product`, `/studio`, `/live-fit`, `/lookbook`, `/cart`, `/checkout`, `/account`, `/admin`, `/about`, `/showroom`. Dynamic query params (`?id=`) wrapped in `<Suspense>`. |
| **3D Stack** | `three`, `@types/three`, `@react-three/fiber`, `@react-three/drei`, `gsap` | `components/3d/*` (`WorldEnvironment`, `Zones3D`, `CameraRig`, `PhotoSculpture3D`, `GarmentSculpture3D`, `PuraskEmblem3D`) + `UniverseExperience.tsx` + `LiveFitGarment3D.tsx`. |
| **Product & Cart State** | `lib/universe-store.tsx` (`UniverseProvider` React Context + `localStorage`) | Manages `products`, `cart` (persisted in `localStorage`), `wishlistIds`, `savedDesigns`, `demoUser`, `demoAddresses`, `demoOrders`, `banners`. |
| **Catalog & Assets** | `lib/catalog.ts`, `lib/image-registry.ts`, `public/catalog/*` | 10+ products across 8 categories (`Oversized T-shirts`, `Premium Hoodies`, `Streetwear Jackets`, `Cargo Pants`, `Baggy Jeans`, `Sweatshirts`, `Accessories`, `Limited Edition Drops`). Each has `main`, `front`, `back`, `detail`, `lifestyle` images. |
| **Backend & Database** | Supabase (`@supabase/supabase-js` `^2.120.1`), `lib/supabase.ts`, `SUPABASE_SCHEMA.sql` | Client reads `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Schema defines `categories`, `products`, `product_variants`, `customers`, `custom_designs`, `wishlist`, `orders`, `order_items`. Currently falls back to `localStorage` demo mode when unauthenticated/unseeded. |
| **Deployment** | Cloudflare Workers Static Assets (`wrangler.jsonc`) | Serves `./out` with `compatibility_date: "2025-04-01"` and `404-page` handling. Live URL: `https://purask.bhaskar24barmo.workers.dev/`. |
| **Existing Live Fit Code** | `@mediapipe/tasks-vision` `^1.5.0` | `services/cameraService.ts`, `services/poseTrackingService.ts`, `services/garmentFittingService.ts`, `services/tryOnProvider.ts`, `components/LiveFit/LiveFitExperience.tsx`, `GarmentCanvasEngine.ts`, `LiveFitGarment3D.tsx`, `SizeAssistModal.tsx`. |
| **Build & Lint Status** | `npm run lint` & `npm run build` | Verified passing (0 errors, 17/17 static pages built). |

---

## 2. Current Gaps Identified for Production-Oriented LIVE FIT

1. **Modular Separation:** Camera lifecycle, pose tracking, smoothing, garment registry/compatibility, 2D warped rendering, occlusion/segmentation, and 3D GLTF rendering are partially coupled inside `LiveFitExperience.tsx`.
2. **Garment Asset Registry & Compatibility:** `lib/catalog.ts` lacks explicit per-product try-on metadata (`tryOnEnabled`, `tryOnCategory`, `tryOnMode`, `tryOnImageUrl`, `tryOnModelUrl`, `anchorConfig`, `assetStatus`). Full-body (`Dresses`, `Jumpsuits`, `Co-ord outfits`, `Tracksuits`) and lower-body (`Shorts`, `Trousers`, `Joggers`) anchor pipelines need dedicated geometry/positioning logic.
3. **Lower-Body & Full-Body Fitting:** `GarmentCanvasEngine.ts` currently warps upper-body strips cleanly and uses a basic hip-to-ankle box for lower-body; it needs dual-leg/hip alignment for pants/shorts and shoulder-to-ankle alignment for full-body garments.
4. **Admin & Database Integration:** `app/admin/page.tsx` does not yet manage `try_on_*` metadata, transparent 2D asset uploads, GLB/GLTF asset URLs, or anchor calibration; `SUPABASE_SCHEMA.sql` needs non-destructive `try_on_*` columns.
5. **Performance & Resource Management:** Need frame-rate throttling / adaptive inference frequency for low-powered Android devices, explicit `PoseLandmarker` / `ImageSegmenter` / Three.js disposal, and clear status states (`READY`, `INITIALIZING`, `TRACKING`, `TRACKING LOST`, `CAMERA ERROR`).

---

## 3. Target Modular Architecture

Adapting the requested `features/live-fit/` architecture cleanly into Next.js App Router (`E:\purask-web`):

```text
types/
  live-fit.ts                 # Shared TryOn types, status enums, anchor configs, outfit state

features/live-fit/
  camera/
    cameraManager.ts          # getUserMedia, front/rear switching, stream lifecycle
    cameraPermissions.ts      # Permission state & browser/HTTPS capability checks
  tracking/
    poseLandmarker.ts         # MediaPipe PoseLandmarker VIDEO-mode singleton + inference throttle
    landmarkProcessor.ts      # Shoulder/torso/hip/knee/ankle extraction & mirrored coords
    landmarkSmoothing.ts      # Exponential moving average & jump/jitter clamping
    trackingStatus.ts         # READY / INITIALIZING / TRACKING / TRACKING_LOST / CAMERA_ERROR
  garments/
    garmentRegistry.ts        # Per-product try-on metadata & anchor defaults
    garmentCompatibility.ts   # Category -> renderer compatibility checker
    garmentAssetLoader.ts     # Cached transparent 2D sprite loader + GLTF/GLB loader
  rendering/
    GarmentOverlay2D.ts       # Upper-body, lower-body (hip/knee/ankle), and full-body 2D warp
    OcclusionRenderer.ts      # MediaPipe ImageSegmenter person mask & edge feathering
    GarmentPositioning3D.ts   # Landmark-to-3D transform & yaw/roll/sleeve mapping
    GarmentRenderer3D.tsx     # R3F GLTF/GLB + procedural fallback renderer with disposal
  outfit/
    outfitManager.ts          # Top + Bottom + Full-Body co-ord state & stock/size validation
  hooks/
    useCamera.ts
    usePoseTracking.ts
    useLiveFit.ts
  components/
    LiveFitModal.tsx
    CameraPreview.tsx
    CameraControls.tsx
    GarmentSelector.tsx
    OutfitBuilder.tsx
    TryOnStatus.tsx
    PermissionScreen.tsx
```
