# PURASK 2.0 — Setup, Environment Variables & Deployment Guide

## 1. Local Development
```bash
npm install
npm run dev
```

## 2. Environment Variables (`.env.local`, never commit secrets)
Only `NEXT_PUBLIC_*` variables reach the browser. Keep service role keys and payment secrets on the server / Cloudflare Worker Secrets:

```env
# Public (safe for browser)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_RAZORPAY_KEY_ID=

# Server-only secrets (Cloudflare Worker Secrets / Vercel Env)
SUPABASE_SERVICE_ROLE_KEY=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
SHIPROCKET_EMAIL=
SHIPROCKET_PASSWORD=
RESEND_API_KEY=
```

## 3. Cloudflare Workers Deployment
This repository is configured for static export (`output: "export"` in `next.config.ts`) and Cloudflare Workers Static Assets (`wrangler.jsonc` pointing `assets.directory` to `./out`).
- **Build command:** `npm run build`
- **Deploy command:** `npx wrangler deploy`
