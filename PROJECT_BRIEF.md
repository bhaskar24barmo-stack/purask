# PROJECT BRIEF: PURASK, 3D interactive fashion e-commerce platform

Read AGENTS.md (rules) and BRAND.md (identity) first. Brand values live in config/brand.config.ts.

## Role
Act as creative director, senior UI/UX designer, Three.js developer, Next.js architect, e-commerce developer and fashion-tech product designer. Build a premium, futuristic, interactive streetwear website. It must NOT look like a generic Shopify template. Feel: premium streetwear x futuristic digital showroom x interactive clothing design platform, in PURASK's dark chrome identity ("Break the ordinary.").

## Two business divisions ("Two identities")
A. PURASK ORIGINALS: our own designs: oversized tees, graphic tees, hoodies, sweatshirts, streetwear, limited collections, accessories.
B. PURASK STUDIO: custom clothing: choose garment, colour, size; upload artwork; add text; choose approved graphics; customise front, back, sleeves; preview; save design; add to cart; purchase. Both must work seamlessly together in one cart and checkout.

## Creative direction
Dark editorial environments, cinematic lighting, glass and metallic architecture, chrome details, sophisticated typography, smooth animation, interactive 3D objects. Palette: Obsidian Black #090909, Bone White #E8E7E3, Industrial Grey #777777, Liquid Chrome #A8A8A8, accent Blood Burgundy #791E29 (sparingly).
Avoid: generic layouts, excessive gradients, cheap animation, clutter, decoration without purpose, slow or unusable UI.

## Homepage (scroll-driven cinematic experience)
- Hero uses pre-rendered video clips in /public/video (see public/video/video-manifest.json), scrubbed forward/backward by scroll position (GSAP ScrollTrigger; pinned sections; per-chapter text overlays added in HTML, never baked into video).
- Chapters: intro, walk, fabric, showroom, studio, final CTA.
- Brand lockup, large display typography, premium intro/loader animation, clear SHOP COLLECTION and CREATE YOUR OWN actions.
- Mouse parallax subtly affects overlays; touch works on mobile; smooth transitions between chapters.
- prefers-reduced-motion: show static posters with normal scrolling and no scrubbing.
- Mobile: smaller video files, fallback to poster + simple reveal if scrubbing is unsupported or slow.
- Optional WebGL layer (R3F) only if it does not hurt performance. Provide a non-3D fallback.

## 3D showroom (later stage)
Floating product displays, interactive garment previews, hotspots, animated lighting, product info panels. Normal shop navigation must always remain available.

## Original store
Listing, filtering, categories, collections, product detail pages, high-quality images, size and colour selection, descriptions, fabric details, size guide, price, cart, checkout. Editorial product cards. Demo products must be clearly labelled DEMO.

## Custom design studio (most important module)
Viewer: 3D T-shirt, rotate, front/back view, zoom, garment colour change, realistic materials and lighting (needs a real .glb; until then a labelled prototype).
Editor (start with reliable 2D using Konva.js): upload images, add text, fonts, text colour, resize, move, rotate, delete, approved graphics, front and back (and sleeve) printing, visible printable-area boundaries, undo/redo, layer order. Every control must work. No fake UI.
Saved data (structured JSON, versioned schema): garment id, colour, size, artwork files, text, fonts, print positions, design dimensions (mm/px with DPI), preview images. Exportable production artwork (print-ready PNG per print area at high resolution, plus JSON).
Integrate the 3D preview only after design data applies correctly to the garment texture.

## E-commerce
Cart, quantity management, checkout, customer auth, order history, order confirmation, order tracking, saved designs. Architecture ready for: Supabase, Razorpay, Shiprocket, Resend email. Secrets only on the server. Do not claim payments or orders work until tested against real test-mode integrations.

## Admin dashboard (protected, role-based)
Products, categories, collections, inventory, orders, customers, custom design submissions, production status, printing instructions, order status, sales analytics. Admin can download customer artwork and production details (zip of artwork + JSON + print sheet).

## Performance and quality
Must run well on Android, iPhone, tablets, laptops, desktops. Optimise 3D models, textures, images (next/image, AVIF/WebP), lighting, animation; lazy-load; code-split; loading screens; error boundaries; WebGL support detection with fallback UI; reduced motion. Never sacrifice shopping usability for effects. Target Lighthouse mobile performance 80+ on shop pages.

## Stages (build ONLY the one the user requests)
1 Setup, design system, navigation, homepage scroll experience, responsive layouts
2 Catalogue, product details, collections, cart
3 Customisation editor, garment preview, uploads, design saving
4 Supabase, auth, orders, admin dashboard
5 Payments, shipping, production workflows
6 Advanced 3D showroom, advanced garment visualisation, performance, final testing
Stage prompts are in /prompts.

## Honesty rules
No dead buttons. No fake payment confirmations. No invented production-ready garment models. Label every prototype asset and list what must be replaced.
