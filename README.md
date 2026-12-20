# PURASK x Antigravity Starter Kit

## How to use (5 steps)
1. In a terminal: `npx create-next-app@latest purask` (TypeScript, Tailwind, App Router, src/ dir = No, import alias = default).
2. Copy EVERYTHING from this kit into the `purask` project root (merge folders). Keep `AGENTS.md` and `PROJECT_BRIEF.md` in the root.
3. Put your finished video clips into `public/video/` and edit `public/video/video-manifest.json` (see `public/video/README.md`).
4. Open the `purask` folder in Antigravity.
5. Paste `prompts/STAGE_1.md` into the agent. Do NOT start Stage 2 until Stage 1 runs and looks right. Commit to Git after each stage.

## What is inside
- `AGENTS.md` - permanent rules the agent must follow on every task
- `PROJECT_BRIEF.md` - full product brief for PURASK
- `BRAND.md` - brand identity, colours, tone, logo usage
- `prompts/STAGE_1.md ... STAGE_6.md` - one prompt per build stage
- `config/brand.config.ts` - single source of truth for brand name, colours, copy
- `assets/brand/` - logo crops from your brand board (reference + usable on black)
- `public/video/` - where your scroll clips go
- `.env.example` - environment variable names only (never put real keys in the kit)

## Important notes
- Logo crops are PNGs with a black background (cropped from the board). On the black site they work with `mix-blend-mode: screen`. For a true transparent logo, ask a designer for an SVG/PNG export, or use the original files from wherever the board was generated.
- You must supply a real T-shirt `.glb` model before Stage 3's 3D preview. Until then the agent builds a labelled prototype shape.
- Payments and shipping need real accounts (Razorpay, Shiprocket). The agent must not claim they work until tested in test mode.
