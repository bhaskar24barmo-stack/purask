# PURASK — Realistic AI Virtual Try-On Engine

## Provider Architecture (`FASHN AI tryon-v1.6`)

- **Endpoints (Official):**
  - `POST https://api.fashn.ai/v1/run` (`model_name: "tryon-v1.6"`, `inputs: { model_image, garment_image, category }`)
  - `GET https://api.fashn.ai/v1/status/{id}`
- **Categories Supported:**
  - `upper-body` → `"tops"`
  - `lower-body` → `"bottoms"`
  - `full-body` → `"one-pieces"`
- **Resolution & Latency:** Image-based async inference up to `864×1296`, ~10–15 seconds per generated image (not 60fps real-time video).
- **Pricing:** ~$0.075 USD per successful generation (failed generations do not consume credits).
- **Security:** `FASHN_API_KEY` is stored exclusively as a Cloudflare Worker secret (`env.FASHN_API_KEY`) and proxied via `POST /api/tryon` and `GET /api/tryon/status` in [worker/index.ts](file:///E:/purask-web/worker/index.ts).

## Setup Command

```powershell
cd E:\purask-web
npx wrangler secret put FASHN_API_KEY
```

Until `FASHN_API_KEY` is configured, `/api/tryon` returns HTTP `503` with `configured: false` and the UI displays an honest setup notice rather than faking AI results.
