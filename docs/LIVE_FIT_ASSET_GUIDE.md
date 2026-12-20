# PURASK LIVE FIT — Garment Asset Preparation Guide

## 1. Transparent 2D Try-On Assets (Recommended for Current Engine)
- **Format:** Transparent PNG or WebP (`.png` / `.webp`), or flat-lay studio shot on a clean uniform background (the engine automatically keys out 4-corner studio backdrops).
- **Framing:** Front-facing, uncropped garment centered vertically:
  - `upper_body` (Tees, Hoodies, Jackets, Sweatshirts): Full shoulders, sleeves, and hem visible.
  - `lower_body` (Cargo Pants, Baggy Jeans, Shorts): Waistband to hems visible.
  - `full_body` (Co-ord Sets, Tracksuits, Jumpsuits, Dresses): Shoulders to ankles visible.
- **Recommended Size:** `800px – 1200px` max dimension for fast mobile Canvas2D warping.

## 2. 3D Garment Assets (`.glb` / `.gltf`)
- **Export:** Draco-compressed `.glb` under `2 MB` with `1024x1024` PBR textures.
- **Origin:** Pivot centered at chest/torso center for `upper_body` garments; positive `+Z` facing the camera.
- **Admin Configuration:** Open `/admin`, scroll to **LIVE FIT ASSET MANAGER**, select the product, enable Try-On, choose `upper_body` / `lower_body` / `full_body`, and paste the asset URL.
