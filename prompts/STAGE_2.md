# STAGE 2 PROMPT: Catalogue, product pages, collections, cart
Prerequisite: Stage 1 works and is committed. Read AGENTS.md, BRAND.md, PROJECT_BRIEF.md. Build STAGE 2 ONLY.

1. Inspect the current project first and plan.
2. Data layer: typed product model (id, slug, name, description, category, collection, price in paise, currency INR, colours, sizes, stock per variant, fabric details, care, images, isDemo). Put demo data in `data/demo-products.ts` with at least 12 products across tees, oversized tees, hoodies, sweatshirts, accessories, all with a visible DEMO badge. Access products via a repository function layer (`lib/products.ts`) so Stage 4 can swap in Supabase without touching UI.
3. Images: generate clean placeholder product images (dark, labelled "DEMO") unless I provide real photos in /public/products. Use next/image.
4. Pages: /shop (grid, category tabs, filters: category, size, colour, price range, sort; filters reflected in URL query; empty states), /collections and /collections/[slug], /product/[slug] (gallery with zoom, colour and size selectors with stock states, fabric details, size guide modal with a real size chart table, add to cart, related products).
5. Editorial product cards: image hover swap, DEMO badge, quick colour dots, price formatted en-IN INR.
6. Cart: Zustand (or Context) store persisted in localStorage, add/remove/update quantity, line variants (size, colour), cart drawer plus /cart page, subtotal, empty state, stock limits, hydration-safe. Cart line type must already support `type: "catalog" | "custom"` with a `designId` field for Stage 3.
7. Checkout page: build the form UI and validation (address, phone, pincode validation for India) and an order summary, but the "Pay" button must clearly be disabled with an honest "Payments connect in Stage 5" message. Do not fake confirmations.
8. SEO: metadata per page, JSON-LD Product, sitemap, robots.
9. Quality gate: lint, build, test flows (filter, add to cart, quantity, persistence on reload) at 360/768/1280 widths, keyboard use. Report honestly.
