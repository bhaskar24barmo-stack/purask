# STAGE 1 PROMPT (paste into Antigravity)

Read AGENTS.md, BRAND.md and PROJECT_BRIEF.md. Build STAGE 1 ONLY for the PURASK website. Do not start Stage 2.

## Step 0: inspect first
Inspect this Next.js project: list structure, package.json, config files. Report missing dependencies and write a short plan before coding. Do not overwrite existing files without understanding them.
Install what is needed: framer-motion, gsap, lenis (smooth scroll, optional, must be disabled for reduced motion), clsx, tailwind-merge, lucide-react. (Do not install three/konva/supabase yet.)

## Step 1: assets and config
- Copy `assets/brand/*` to `public/brand/` (keep the originals). Use `config/brand.config.ts` for every brand string, path and colour.
- Generate favicon and app icons from `icon-star.png`.
- Fonts via next/font/google: a wide display font (Unbounded or Syne or Michroma, pick best), plus Inter or Manrope for body.

## Step 2: global design system
- CSS variables and Tailwind theme tokens from brand colours (obsidian, bone, industrial, chrome, burgundy).
- Typography scale, uppercase tracking utilities (wide letter-spacing labels like "B R E A K  T H E  O R D I N A R Y"), thin divider lines, corner-metadata text style.
- Components: Button (primary burgundy, secondary outline chrome, ghost), Container, SectionLabel, ChromeText (subtle chrome gradient text effect), Divider, Badge (including DEMO badge), Loader, Logo (uses brand config; mix-blend-mode: screen on black), GrainOverlay (very low opacity).
- Focus states, 44px touch targets, dark theme only.

## Step 3: navigation and layout
- Header: logo wordmark, links (Shop, Studio, Showroom, About), cart icon with count badge (cart state stub, Stage 2 fills it), account icon (links to /account, placeholder page marked "coming in Stage 4"). Transparent over hero, solid after scroll. Mobile: full-screen menu with animation, scroll lock, focus trap, close on route change.
- Footer: lockup, tagline, secondary line, barcode-style PURASK detail, link columns, newsletter input (UI only, clearly state "not connected yet" in code comments and do not pretend it submits; disable submission or show honest message).
- Routes created as simple honest pages: /shop, /studio, /showroom, /about, /account, /cart ("Coming in Stage X" with brand styling, not fake features).
- Skip-to-content link, semantic landmarks.

## Step 4: homepage scroll experience
- Read chapters from `public/video/video-manifest.json`.
- Intro loader: chrome lockup reveal, progress that reflects real asset preloading of the first chapter (not a fake timer), minimum display ~1.2s, skippable, shown once per session.
- ScrollVideo component: pinned full-screen sections; each chapter's video currentTime is scrubbed by scroll (GSAP ScrollTrigger, scrub smoothing ~0.3). Crossfade between chapters. Use the mobile source on small screens or when `navigator.connection.saveData`. Show the poster until the video can play. If seeking is choppy or video fails, fall back gracefully to poster + simple fade reveal.
- Per-chapter text overlay (eyebrow, big title in display font, subtitle, CTAs) animated in/out with Framer Motion tied to chapter progress. Scroll hint indicator at start. Chapter progress indicator (thin vertical line with ticks) on the side.
- Mouse parallax on overlay text (desktop only, tiny range), touch works natively.
- Hero CTAs: SHOP COLLECTION (/shop) and CREATE YOUR OWN (/studio).
- After the video chapters, add below the pinned area: a "Two Identities" split section (PURASK ORIGINALS vs PURASK STUDIO, two large cards with hover effects linking to /shop and /studio), a short brand statement, a "Featured (DEMO)" placeholder strip clearly labelled demo, and the footer.
- If video files are missing, show a clearly styled placeholder per chapter (poster-less dark panel with the chapter title) and log a console warning, so the site still works before clips are added.
- prefers-reduced-motion: no scrubbing, no parallax, no smooth-scroll, static posters, normal scroll, instant transitions.

## Step 5: quality gate (do all, then report)
- `npm run lint` and `npm run build` pass with no errors.
- Run `npm run dev`; test at 360px, 768px, 1280px widths; test keyboard navigation and mobile menu; test reduced motion (emulate in dev tools).
- Check no layout shift from the loader, no horizontal scroll, images optimised.
- Report: what was built, how to run, what was tested, what is a placeholder, known issues, and exactly what I must provide for Stage 2 (e.g. demo product count, real photos).
Do not claim anything works that you did not test.
