# PURASK LIVE FIT — Test Plan

Only tests actually executed will be marked as passed in `docs/LIVE_FIT_TEST_RESULTS.md`.

## 1. Camera Engine Tests
- [ ] **Permission Accepted:** Clicking `ENABLE CAMERA & START LIVE FIT` requests permission and renders live video stream.
- [ ] **Permission Denied:** Denying browser camera permission shows clear recovery message + 2D/3D fallback preview without crashing.
- [ ] **Camera Unavailable / In Use:** Missing hardware or `NotReadableError` displays actionable error message.
- [ ] **Camera Switching:** Multi-camera device toggles between front (`user`) and rear (`environment`) cameras cleanly.
- [ ] **Exit & Cleanup:** Clicking `STOP` or `X` (or navigating away) stops all `MediaStreamTrack`s (`readyState === "ended"`).

## 2. Body Tracking Tests
- [ ] **Upper-Body Detection:** Shoulders, elbows, wrists, and hips tracked smoothly in `VIDEO` mode.
- [ ] **Lower-Body Detection:** Hips, knees, and ankles tracked when full body is framed.
- [ ] **Full-Body Detection:** Continuous tracking from shoulders to ankles for co-ords/tracksuits.
- [ ] **Tracking Loss & Recovery:** Stepping out of frame sets status to `TRACKING LOST` and displays repositioning prompt; stepping back recovers `TRACKING`.
- [ ] **Mirrored Preview Alignment:** Front camera left/right matches user movement naturally without inverted garment tilt.

## 3. Garment & Outfit Tests
- [ ] **Upper Body:** Oversized T-shirt, Hoodie, Sweatshirt, Jacket align to shoulders and torso.
- [ ] **Lower Body:** Cargo Pants / Baggy Jeans / Shorts align to hips, knees, and ankles.
- [ ] **Full Body:** Co-ord / Tracksuit / Full-body garment aligns across shoulders-to-ankles.
- [ ] **Outfit Builder:** Combining Top + Bottom renders layered outfit; removing one keeps the other; adding outfit adds valid variants to real cart.

## 4. Shopping & Admin Integration Tests
- [ ] **Product Page Handoff:** Selected `id`, `color`, and `size` carry into `/live-fit` and back into `CartDrawer` / `/cart`.
- [ ] **Stock Validation:** Out-of-stock or invalid sizes cannot be added as purchasable items.
- [ ] **Admin Asset Config:** Toggling `tryOnEnabled`, updating `tryOnMode`, uploading/setting 2D/GLB URL, and saving persists and reflects on product/live-fit pages.

## 5. Build, Device & Performance Tests
- [ ] `npm run lint` passes with 0 errors.
- [ ] `npm run build` (`output: "export"`) builds all static routes cleanly.
- [ ] Desktop browser verification + mobile viewport responsiveness check.
- [ ] Android Chrome real-device check (document any hardware/network caveats honestly).
