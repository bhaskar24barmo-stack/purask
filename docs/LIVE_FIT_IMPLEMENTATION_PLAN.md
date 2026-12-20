# PURASK LIVE FIT — Phased Engineering Implementation Plan

## Non-Negotiable Principles
- **Free-first, local privacy:** Uses `@mediapipe/tasks-vision` + WebRTC `getUserMedia` + Canvas2D + React Three Fiber locally in the browser. Zero paid AI APIs, zero camera footage uploads.
- **No fake functionality:** Buttons, stock checks, size/colour selection, and cart additions use real `UniverseProvider` catalog & cart state.
- **Preserve existing site:** Keep the 3D Universe entrance (`OpeningPortal`, `UniverseExperience`), 6-chapter `/lookbook`, `/shop`, `/product`, `/studio`, `/cart`, `/checkout`, `/account`, and Cloudflare Workers static export intact.
- **Honest labeling:** 2D transparent warp is clearly documented as a real-time AR preview (not cloth physics), and 3D mesh mode is labeled as a 3D preview with body alignment.

---

## Phased Execution Roadmap

### TASK 0 — Repository Inspection & Architecture (Current)
- Inspect framework, routing, 3D stack, store, Supabase schema, Cloudflare config, and build status.
- Deliver `docs/LIVE_FIT_ARCHITECTURE.md`, `docs/LIVE_FIT_IMPLEMENTATION_PLAN.md`, and `docs/LIVE_FIT_TEST_PLAN.md`.

### TASK 1 — Modular Camera Engine (`features/live-fit/camera/` + `useCamera`)
- Front-facing (`user`) default, rear (`environment`) camera switch when multiple video inputs exist.
- Explicit consent gate before calling `getUserMedia`.
- Clean error classification: permission denied, no camera found, camera in use (`NotReadableError`), HTTPS/browser unsupported.
- Guaranteed track cleanup on exit, close, or unmount.

### TASK 2 — Body Tracking Engine (`features/live-fit/tracking/` + `usePoseTracking`)
- MediaPipe `PoseLandmarker` in `VIDEO` mode with GPU delegate and automatic CPU fallback.
- Extract upper-body (shoulders, elbows, wrists, hips), lower-body (hips, knees, ankles, heels), and full-body landmarks.
- Deduplicate timestamps, throttle inference on low-end mobile devices, mirror coordinates cleanly for front camera, and compute smoothed transforms + confidence status (`READY`, `INITIALIZING`, `TRACKING`, `TRACKING LOST`, `CAMERA ERROR`).

### TASK 3 — Garment Asset Registry & Compatibility (`features/live-fit/garments/`)
- Define `types/live-fit.ts` metadata (`tryOnEnabled`, `tryOnCategory`, `tryOnMode`, `tryOnImageUrl`, `tryOnModelUrl`, `anchorConfig`, `assetStatus`).
- Support `upper_body`, `lower_body`, and `full_body` categories and compatibility checks so unavailable/unsupported items degrade gracefully.

### TASK 4 — Working 2D Upper-Body Try-On (`GarmentOverlay2D.ts`)
- Shoulder-width scaling, shoulder-angle tilt, torso-height alignment, and smoothed multi-strip contour warping for T-shirts, Hoodies, Sweatshirts, Shirts, and Jackets.

### TASK 5 — Working 2D Lower-Body Try-On (`GarmentOverlay2D.ts`)
- Hip-to-ankle alignment using `leftHip`, `rightHip`, `leftKnee`, `rightKnee`, `leftAnkle`, `rightAnkle` for Cargo Pants, Baggy Jeans, Trousers, Joggers, and Shorts.

### TASK 6 — Full-Body Try-On (`GarmentOverlay2D.ts` + Catalog)
- Add/support full-body outfits (Tracksuits / Co-ord Sets / Jumpsuits / Dresses) anchored from shoulders through hips to ankles.

### TASK 7 — Segmentation & Occlusion (`OcclusionRenderer.ts`)
- MediaPipe `ImageSegmenter` person silhouette mask with feathered edges, graceful fallback when segmentation is unavailable, and performance toggle.

### TASK 8 — Advanced 3D Garment Renderer (`GarmentRenderer3D.tsx`)
- Support GLB/GLTF model loading via `GLTFLoader` / `@react-three/drei` (`useGLTF` with error boundary & geometry/material disposal) alongside the procedural `LiveFitGarment3D` fallback.

### TASK 9 — Product Page Integration (`app/product/page.tsx` & `ProductInspectorModal.tsx`)
- Enable `"TRY IT ON"` only when `isProductTryOnCompatible(product)` is true; pass selected `id`, `color`, and `size` into `/live-fit` and preserve real cart/checkout flow.

### TASK 10 — Outfit Builder (`features/live-fit/outfit/`)
- Mix & match Top + Bottom or Full-Body outfit, switch colours/sizes with stock validation, preview together, and add individual items or the entire outfit to the real cart.

### TASK 11 — Admin Asset & Try-On Management (`app/admin/page.tsx`)
- Add LIVE FIT configuration tab/controls in Admin to toggle `tryOnEnabled`, select `tryOnCategory` / `tryOnMode`, upload/set transparent 2D try-on image or `.glb`/`.gltf` URL, calibrate anchor offsets/scale, and preview before saving.

### TASK 12 — Database & Backend Integration (`SUPABASE_SCHEMA.sql` + `lib/supabase.ts`)
- Add non-destructive `try_on_*` columns migration to `SUPABASE_SCHEMA.sql` keeping existing products compatible.

### TASK 13 — Mobile Performance Optimization
- Adaptive resolution/inference throttling on mobile/low-power devices, lazy MediaPipe loading, proper Three.js/Canvas disposal, and automatic 2D fallback.

### TASK 14 — Testing, Documentation & Deployment
- Run lint, static build, and real browser checks; document results in `docs/LIVE_FIT_SETUP.md`, `docs/LIVE_FIT_ASSET_GUIDE.md`, and `docs/LIVE_FIT_TEST_RESULTS.md`; push to `origin/main` for Cloudflare Workers.
