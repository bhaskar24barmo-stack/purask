# PURASK LIVE FIT — Setup & Deployment Guide

## 1. Local Development

```powershell
cd E:\purask-web
npm install
npm run dev
```

Open `http://localhost:3000/live-fit` (or click **TRY IT ON** from any compatible product page).
Camera access requires `localhost` or `HTTPS`.

## 2. Environment Variables

Public client variables (safe for browser):
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase publishable/anon key

Never expose `SUPABASE_SECRET_KEY` or payment secrets in `NEXT_PUBLIC_*` variables or frontend code.

## 3. Database Migration

Run [SUPABASE_SCHEMA.sql](file:///E:/purask-web/SUPABASE_SCHEMA.sql) in the Supabase SQL Editor. The `try_on_*` columns on `public.products` are added non-destructively via `alter table ... add column if not exists`.

## 4. Build & Cloudflare Workers Deployment

```powershell
cd E:\purask-web
npm run lint
npm run build
```

`next.config.ts` uses `output: "export"`, emitting static files into `./out`, which `wrangler.jsonc` deploys directly to Cloudflare Workers (`https://purask.bhaskar24barmo.workers.dev/`).
