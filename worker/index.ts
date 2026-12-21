import * as ai from "ai";
import { createAI } from "agents/models/ai-sdk";
import { otlpTracing } from "agents/observability";
import { wrapAISDK } from "agents/observability/ai";
import type {
  Ai,
  ExecutionContext,
  ExportedHandler,
  Fetcher,
  Request as CfRequest,
  Response as CfResponse,
} from "@cloudflare/workers-types";
import type { OTLPSink } from "agents/observability";

export interface Env {
  ASSETS: Fetcher;
  AI: Ai;
  OTLP: OTLPSink;
  FASHN_API_KEY?: string;
  HF_TOKEN?: string;
  NVIDIA_API_KEY?: string;
  NVIDIA_FLUX_API_KEY?: string;
}

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: string } {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl);
  if (!match) {
    throw new Error("Invalid image data URL.");
  }
  const mime = match[1];
  const ext = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg";
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { blob: new Blob([bytes], { type: mime }), ext };
}

async function resolveAssetBlob(
  src: string,
  origin: string,
  assets: Fetcher
): Promise<{ blob: Blob; ext: string }> {
  if (src.startsWith("data:image/")) {
    return dataUrlToBlob(src);
  }
  if (src.startsWith("/")) {
    const res = await assets.fetch(new Request(`${origin}${src}`) as unknown as CfRequest);
    if (!res.ok) {
      throw new Error(`Garment asset not found (${res.status}): ${src}`);
    }
    const contentType = res.headers.get("content-type") || "image/jpeg";
    const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
    const buf = await res.arrayBuffer();
    return { blob: new Blob([buf], { type: contentType }), ext };
  }
  const res = await fetch(src);
  if (!res.ok) {
    throw new Error(`Failed to fetch image (${res.status})`);
  }
  const contentType = res.headers.get("content-type") || "image/jpeg";
  const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
  const buf = await res.arrayBuffer();
  return { blob: new Blob([buf], { type: contentType }), ext };
}

async function uploadToGradio(
  spaceBase: string,
  blob: Blob,
  filename: string,
  hfToken?: string
): Promise<string> {
  const form = new FormData();
  form.append("files", blob, filename);
  const headers: Record<string, string> = {};
  if (hfToken) headers.Authorization = `Bearer ${hfToken}`;
  const res = await fetch(`${spaceBase}/upload`, {
    method: "POST",
    headers,
    body: form,
  });
  if (!res.ok) {
    throw new Error(`Gradio upload failed (${res.status})`);
  }
  const paths = (await res.json()) as string[];
  if (!Array.isArray(paths) || !paths[0]) {
    throw new Error("Gradio upload returned no file path.");
  }
  return paths[0];
}

const worker: ExportedHandler<Env> = {
  async fetch(
    request: CfRequest,
    env: Env,
    ctx: ExecutionContext
  ): Promise<CfResponse> {
    const url = new URL(request.url);

    if (url.pathname === "/api/tryon" && request.method === "POST") {
      try {
        const body = (await request.json()) as {
          modelImage?: string;
          garmentImage?: string;
          garmentDescription?: string;
          category?: "tops" | "bottoms" | "one-pieces" | "auto";
        };
        if (!body.modelImage || !body.garmentImage) {
          return Response.json(
            { error: "modelImage and garmentImage are required." },
            { status: 400 }
          ) as unknown as CfResponse;
        }

        // 1. Optional FASHN AI if FASHN_API_KEY secret is configured
        if (env.FASHN_API_KEY) {
          const runRes = await fetch("https://api.fashn.ai/v1/run", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${env.FASHN_API_KEY}`,
            },
            body: JSON.stringify({
              model_name: "tryon-v1.6",
              inputs: {
                model_image: body.modelImage,
                garment_image: body.garmentImage.startsWith("/")
                  ? `${url.origin}${body.garmentImage}`
                  : body.garmentImage,
                category: body.category ?? "auto",
              },
            }),
          });
          const runJson = (await runRes.json()) as { id?: string; error?: unknown };
          if (runRes.ok && runJson.id) {
            for (let i = 0; i < 18; i++) {
              await new Promise((r) => setTimeout(r, 1500));
              const pollRes = await fetch(`https://api.fashn.ai/v1/status/${runJson.id}`, {
                headers: { Authorization: `Bearer ${env.FASHN_API_KEY}` },
              });
              const pollJson = (await pollRes.json()) as {
                status?: string;
                output?: string[];
                error?: unknown;
              };
              if (pollJson.status === "completed" && pollJson.output?.length) {
                return Response.json({
                  provider: "fashn",
                  status: "completed",
                  output: pollJson.output,
                }) as unknown as CfResponse;
              }
              if (pollJson.status === "failed") {
                break;
              }
            }
          }
        }

        // 2. Free HuggingFace IDM-VTON Gradio Space
        const spaceBase = "https://yisol-idm-vton.hf.space";
        const [personAsset, garmentAsset] = await Promise.all([
          resolveAssetBlob(body.modelImage, url.origin, env.ASSETS),
          resolveAssetBlob(body.garmentImage, url.origin, env.ASSETS),
        ]);
        const [personPath, garmentPath] = await Promise.all([
          uploadToGradio(spaceBase, personAsset.blob, `person.${personAsset.ext}`, env.HF_TOKEN),
          uploadToGradio(spaceBase, garmentAsset.blob, `garment.${garmentAsset.ext}`, env.HF_TOKEN),
        ]);

        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (env.HF_TOKEN) headers.Authorization = `Bearer ${env.HF_TOKEN}`;

        const callRes = await fetch(`${spaceBase}/call/tryon`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            data: [
              {
                background: { path: personPath },
                layers: [],
                composite: null,
              },
              { path: garmentPath },
              body.garmentDescription || "fashionable garment",
              true,
              true,
              25,
              42,
            ],
          }),
        });
        if (!callRes.ok) {
          return Response.json(
            {
              provider: "hf-idm-vton",
              status: "failed",
              error: `AI queue unavailable (${callRes.status}). Local studio fit applied.`,
            },
            { status: 502 }
          ) as unknown as CfResponse;
        }
        const { event_id } = (await callRes.json()) as { event_id?: string };
        if (!event_id) {
          return Response.json(
            { provider: "hf-idm-vton", status: "failed", error: "Missing event_id from AI space." },
            { status: 502 }
          ) as unknown as CfResponse;
        }

        const sseRes = await fetch(`${spaceBase}/call/tryon/${event_id}`, { headers });
        const sseText = await sseRes.text();
        const lines = sseText.split("\n");
        let lastData = "";
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            lastData = line.slice(6).trim();
          }
        }
        if (lastData && lastData !== "null") {
          const parsed = JSON.parse(lastData) as Array<{ url?: string; path?: string }>;
          const outUrl = parsed?.[0]?.url || (parsed?.[0]?.path ? `${spaceBase}/file=${parsed[0].path}` : null);
          if (outUrl) {
            return Response.json({
              provider: "hf-idm-vton",
              status: "completed",
              output: [outUrl],
            }) as unknown as CfResponse;
          }
        }

        // 3. Optional NVIDIA FLUX.1-dev endpoint (if active & configured)
        if (env.NVIDIA_FLUX_API_KEY) {
          try {
            const fluxRes = await fetch(
              "https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-dev",
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${env.NVIDIA_FLUX_API_KEY}`,
                  Accept: "application/json",
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  prompt: `Editorial dark-luxury studio fashion photograph of a model wearing ${body.garmentDescription || "PURASK dress"}, crisp garment tailoring, realistic fabric folds`,
                  mode: "base",
                  cfg_scale: 5,
                  width: 1024,
                  height: 1024,
                  seed: 0,
                  steps: 30,
                }),
              }
            );
            if (fluxRes.ok) {
              const fluxJson = (await fluxRes.json()) as {
                artifacts?: Array<{ base64?: string }>;
                image?: string;
              };
              const b64 = fluxJson.artifacts?.[0]?.base64 || fluxJson.image;
              if (b64) {
                return Response.json({
                  provider: "nvidia-flux",
                  status: "completed",
                  output: [b64.startsWith("data:") ? b64 : `data:image/jpeg;base64,${b64}`],
                }) as unknown as CfResponse;
              }
            }
          } catch {
            // Fall through to local studio fit notice
          }
        }

        return Response.json(
          {
            provider: "hf-idm-vton",
            status: "failed",
            error: "Free AI GPU queue is currently busy. Showing instant local studio fit.",
          },
          { status: 503 }
        ) as unknown as CfResponse;
      } catch (err) {
        return Response.json(
          {
            provider: "hf-idm-vton",
            status: "failed",
            error: err instanceof Error ? err.message : "AI try-on failed.",
          },
          { status: 500 }
        ) as unknown as CfResponse;
      }
    }

    if (url.pathname === "/api/live-fit-ai" && request.method === "POST") {
      try {
        const body = (await request.json()) as {
          frameDataUrl?: string;
          garmentName?: string;
          garmentCategory?: string;
          currentSize?: string;
          confidence?: number;
        };
        const garmentName = (body.garmentName || "PURASK Garment").slice(0, 100);
        const garmentCategory = (body.garmentCategory || "apparel").slice(0, 60);
        const currentSize = (body.currentSize || "M").slice(0, 6);

        const instruction = `You are PURASK Live Fit AI. Analyze the user's posture/proportions and selected garment (${garmentName}, ${garmentCategory}, current size ${currentSize}, tracking confidence ${body.confidence ?? 0}). Reply with ONLY raw JSON (no markdown fences): {"recommendedSize":"S|M|L|XL","fitScaleSuggestion":number_between_0.88_and_1.15,"fitNote":"1 concise sentence","stylingTip":"1 concise streetwear styling sentence"}`;

        if (env.NVIDIA_API_KEY) {
          const content: Array<
            | { type: "text"; text: string }
            | { type: "image_url"; image_url: { url: string } }
          > = [{ type: "text", text: instruction }];
          if (body.frameDataUrl && body.frameDataUrl.startsWith("data:image/")) {
            content.push({
              type: "image_url",
              image_url: { url: body.frameDataUrl },
            });
          }

          const nimRes = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${env.NVIDIA_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "nvidia/nemotron-3.5-super-vl-120b-a12b",
              max_tokens: 220,
              temperature: 0.2,
              messages: [{ role: "user", content }],
            }),
          });
          if (nimRes.ok) {
            const nimJson = (await nimRes.json()) as {
              choices?: Array<{ message?: { content?: string } }>;
            };
            const raw = nimJson.choices?.[0]?.message?.content || "";
            const match = /\{[\s\S]*\}/.exec(raw);
            if (match) {
              const parsed = JSON.parse(match[0]) as {
                recommendedSize?: string;
                fitScaleSuggestion?: number;
                fitNote?: string;
                stylingTip?: string;
              };
              return Response.json({
                provider: "nvidia-nemotron-vl",
                recommendedSize: parsed.recommendedSize || currentSize,
                fitScaleSuggestion: Math.min(1.18, Math.max(0.85, Number(parsed.fitScaleSuggestion) || 1.0)),
                fitNote: parsed.fitNote || "Shoulders and torso proportions aligned.",
                stylingTip: parsed.stylingTip || "Pair with monochrome footwear for a clean silhouette.",
              }) as unknown as CfResponse;
            }
          }
        }

        // Workers AI fallback if NVIDIA_API_KEY is not configured in Worker secrets
        const workersAI = createAI({ binding: env.AI });
        const { generateText } = ai;
        const fallbackRes = await generateText({
          model: workersAI("@cf/meta/llama-3.1-8b-instruct"),
          prompt: instruction,
        });
        const match = /\{[\s\S]*\}/.exec(fallbackRes.text);
        if (match) {
          const parsed = JSON.parse(match[0]) as {
            recommendedSize?: string;
            fitScaleSuggestion?: number;
            fitNote?: string;
            stylingTip?: string;
          };
          return Response.json({
            provider: "workers-ai",
            recommendedSize: parsed.recommendedSize || currentSize,
            fitScaleSuggestion: Math.min(1.18, Math.max(0.85, Number(parsed.fitScaleSuggestion) || 1.0)),
            fitNote: parsed.fitNote || "Estimated fit based on garment category.",
            stylingTip: parsed.stylingTip || "Keep accessories minimal.",
          }) as unknown as CfResponse;
        }

        return Response.json({
          provider: "local-fallback",
          recommendedSize: currentSize,
          fitScaleSuggestion: 1.0,
          fitNote: "Standard shoulder-to-hip alignment ready.",
          stylingTip: "Pair with clean monochrome layers.",
        }) as unknown as CfResponse;
      } catch (err) {
        return Response.json(
          { error: err instanceof Error ? err.message : "Live fit AI check failed." },
          { status: 500 }
        ) as unknown as CfResponse;
      }
    }

    if (url.pathname === "/api/stylist" && request.method === "POST") {
      let prompt = "";
      let opaqueConversationId: string | undefined;

      try {
        const body = (await request.json()) as {
          prompt?: unknown;
          conversationId?: unknown;
        };
        if (typeof body.prompt === "string") {
          prompt = body.prompt.trim().slice(0, 800);
        }
        if (typeof body.conversationId === "string" && body.conversationId.trim()) {
          opaqueConversationId = body.conversationId.trim().slice(0, 64);
        }
      } catch {
        return Response.json({ error: "Invalid JSON body." }, { status: 400 }) as unknown as CfResponse;
      }

      if (!prompt) {
        return Response.json({ error: "Missing prompt." }, { status: 400 }) as unknown as CfResponse;
      }

      const tracing = otlpTracing({
        exporter: env.OTLP,
        agentName: "purask-stylist",
        agentId: "purask-stylist-v1",
        content: false,
        ...(opaqueConversationId ? { conversationId: opaqueConversationId } : {}),
      });

      const { generateText } = wrapAISDK(ai, { tracing });
      const workersAI = createAI({ binding: env.AI });

      try {
        const result = await generateText({
          model: workersAI("@cf/meta/llama-3.1-8b-instruct"),
          system:
            "You are PURASK Stylist, an editorial dark-luxury Gen-Z streetwear fit assistant. Keep answers concise, practical, and honest about sizing.",
          prompt,
        });

        return Response.json({
          reply: result.text,
          agent: "purask-stylist",
        }) as unknown as CfResponse;
      } catch (err) {
        return Response.json(
          {
            error: err instanceof Error ? err.message : "Stylist request failed.",
          },
          { status: 500 }
        ) as unknown as CfResponse;
      } finally {
        ctx.waitUntil(tracing.flush());
      }
    }

    return env.ASSETS.fetch(request);
  },
};

export default worker;
