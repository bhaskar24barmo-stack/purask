# STAGE 6 PROMPT: 3D showroom, advanced visualisation, optimisation, final testing
Prerequisite: Stage 5 committed. Read AGENTS.md first. Build STAGE 6 ONLY.

1. Inspect and plan. Install any missing 3D deps (three, @react-three/fiber, @react-three/drei, @react-three/postprocessing optional).
2. /showroom: lazy-loaded R3F scene: dark glossy environment, floating garments on light beams, slow rotation, animated lighting, camera path navigation (arrow controls, drag, keyboard), product hotspots that open an info panel (name, price, add to cart, link to product page), collection switcher. Always visible "Skip to shop" link and a simple list/grid view toggle. Mobile gets a lighter scene (fewer lights, lower DPR, no postprocessing). Use `.glb` assets compressed with Draco/Meshopt and KTX2 textures where possible; use `useGLTF` preload carefully.
3. Advanced garment visualisation: better materials (fabric normal/roughness maps), print decals with correct UV mapping, wrinkle-friendly lighting, environment map (HDR small), colour switching, before/after of design on model.
4. Performance: device capability detection (GPU tier, memory, save-data), adaptive quality, `frameloop="demand"` where possible, dispose of geometries and textures, limit DPR, pause rendering off-screen, code-split routes, analyse bundle (`@next/bundle-analyzer`), image and video optimisation, caching headers. Target: Lighthouse mobile performance 80+ on /shop and /product pages, no main thread jank during scroll video.
5. Resilience: error boundaries around all 3D and editor modules, WebGL context loss handling, offline-friendly loading states, 404 and 500 pages in brand style.
6. Accessibility audit (axe), keyboard paths, reduced motion across the showroom.
7. Final testing: Playwright end-to-end tests for browse > add to cart > checkout (test mode), custom design > add to cart, admin order handling. Test on Chrome, Safari (WebKit) and mobile emulation. Write TESTING.md and DEPLOY.md (Vercel env vars, domain, Supabase production, Razorpay live checklist, Shiprocket live checklist, backups).
8. Final report: honest status table of every feature: working / prototype / needs real asset / not tested.
