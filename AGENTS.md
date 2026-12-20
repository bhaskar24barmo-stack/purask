# PERMANENT RULES FOR THE AGENT (PURASK)

Project: PURASK, independent streetwear brand + custom clothing studio. Tagline: "Break the ordinary."

## Always
1. Read PROJECT_BRIEF.md and BRAND.md before starting any stage. Work on ONE stage at a time, only the stage the user names.
2. Before coding: inspect the existing project, list its structure, list missing dependencies, write a short plan, then implement.
3. After each stage: run `npm run build` and `npm run dev`, fix errors and lint issues, test desktop and mobile widths (360, 768, 1280), and report honestly what works and what does not.
4. Every button and control that is shown must work. No dead buttons, no fake UI.
5. Never hardcode the brand name, colours or taglines in components. Read them from `config/brand.config.ts` and CSS variables so branding can be replaced globally.
6. Never put secrets in frontend code. Use `.env.local` (git-ignored). Only `NEXT_PUBLIC_*` variables may reach the browser. Never ask the user to paste keys in chat.
7. Do not claim payments, orders, emails or shipping work until tested against the real provider's test mode. Never fake a payment confirmation.
8. Demo products must be clearly labelled "DEMO". Never invent real inventory, prices as final, or reviews.
9. Placeholder 3D assets must be clearly labelled as prototype, and you must list what needs replacing.
10. Do not overwrite existing files without understanding their purpose.
11. Accessibility: respect `prefers-reduced-motion`, keyboard navigation, visible focus states, alt text, sufficient contrast.
12. Performance: lazy-load heavy assets, code-split 3D and editor routes, serve smaller assets on mobile, provide a non-3D fallback.
13. At the end of each stage output: what was built, how to run it, what was tested, known issues, and what the next stage needs from the user.

## Stack
Next.js (App Router), TypeScript, Tailwind CSS, Framer Motion, GSAP + ScrollTrigger (scroll video), React Three Fiber + Drei + Three.js, Konva.js (design editor), Supabase, Vercel. India: Razorpay payments, Shiprocket shipping, Resend email (integration architecture first, real keys added by the user later).

## Style
Premium, dark, minimal, editorial, chrome-metal. Not a generic Shopify look. No excessive gradients, no clutter, no cheap animation.
