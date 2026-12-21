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

async function imageInputToBlob(
  input: string,
  assets: Fetcher,
  origin: string
): Promise<Blob> {
  if (input.startsWith("data:")) {
    const [header, b64] = input.split(",");
    const mime = header.match(/data:([^;]+)/)?.[1] ?? "image/jpeg";
    const bin = atob(b64 ?? "");
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }
  const resolved = input.startsWith("/") ? `${origin}${input}` : input;
  if (resolved.startsWith(origin)) {
    const assetRes = await assets.fetch(resolved);
    if (assetRes.ok) return (await assetRes.blob()) as unknown as Blob;
  }
  const res = await fetch(resolved);
  if (!res.ok) throw new Error(`Failed to fetch image (${res.status}) from ${resolved}`);
  return await res.blob();
}

const HF_IDM_VTON_BASE = "https://yisol-idm-vton.hf.space";

export interface Env {
  ASSETS: Fetcher;
  AI: Ai;
  OTLP: OTLPSink;
  FASHN_API_KEY?: string;
  HF_TOKEN?: string;
}

const worker: ExportedHandler<Env> = {
  async fetch(
    request: CfRequest,
    env: Env,
    ctx: ExecutionContext
  ): Promise<CfResponse> {
    const url = new URL(request.url);

    if (url.pathname === "/api/tryon" && request.method === "POST") {
      let payload: {
        modelImage?: string;
        garmentImage?: string;
        garmentDescription?: string;
        category?: "tops" | "bottoms" | "one-pieces" | "auto";
      };
      try {
        payload = (await request.json()) as typeof payload;
      } catch {
        return Response.json({ error: "Invalid JSON body." }, { status: 400 }) as unknown as CfResponse;
      }

      if (!payload.modelImage || !payload.garmentImage) {
        return Response.json(
          { error: "Both modelImage and garmentImage are required." },
          { status: 400 }
        ) as unknown as CfResponse;
      }

      // 1. If FASHN_API_KEY is configured, use FASHN AI tryon-v1.6
      if (env.FASHN_API_KEY) {
        try {
          const res = await fetch("https://api.fashn.ai/v1/run", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${env.FASHN_API_KEY}`,
            },
            body: JSON.stringify({
              model_name: "tryon-v1.6",
              inputs: {
                model_image: payload.modelImage,
                garment_image: payload.garmentImage,
                category: payload.category ?? "auto",
                mode: "balanced",
              },
            }),
          });
          const data = (await res.json()) as Record<string, unknown>;
          return Response.json({ ...data, provider: "fashn" }, { status: res.status }) as unknown as CfResponse;
        } catch (err) {
          return Response.json(
            { error: err instanceof Error ? err.message : "Upstream FASHN request failed." },
            { status: 502 }
          ) as unknown as CfResponse;
        }
      }

      // 2. Free Tier: Hugging Face Space yisol/IDM-VTON (Gradio 4 HTTP API)
      try {
        const [personBlob, garmentBlob] = await Promise.all([
          imageInputToBlob(payload.modelImage, env.ASSETS, url.origin),
          imageInputToBlob(payload.garmentImage, env.ASSETS, url.origin),
        ]);

        const form = new FormData();
        form.append("files", personBlob, "person.jpg");
        form.append("files", garmentBlob, "garment.jpg");

        const hfHeaders: Record<string, string> = {};
        if (env.HF_TOKEN) hfHeaders["Authorization"] = `Bearer ${env.HF_TOKEN}`;

        const uploadRes = await fetch(`${HF_IDM_VTON_BASE}/upload`, {
          method: "POST",
          headers: hfHeaders,
          body: form,
        });
        if (!uploadRes.ok) {
          const txt = await uploadRes.text();
          return Response.json(
            { error: `Free IDM-VTON upload failed (${uploadRes.status}): ${txt.slice(0, 200)}` },
            { status: 502 }
          ) as unknown as CfResponse;
        }
        const uploadedPaths = (await uploadRes.json()) as string[];
        if (!Array.isArray(uploadedPaths) || uploadedPaths.length < 2) {
          return Response.json(
            { error: "Free IDM-VTON upload did not return file paths." },
            { status: 502 }
          ) as unknown as CfResponse;
        }

        const callRes = await fetch(`${HF_IDM_VTON_BASE}/call/tryon`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...hfHeaders },
          body: JSON.stringify({
            data: [
              {
                background: { path: uploadedPaths[0], meta: { _type: "gradio.FileData" } },
                layers: [],
                composite: null,
              },
              { path: uploadedPaths[1], meta: { _type: "gradio.FileData" } },
              payload.garmentDescription ?? "Streetwear garment",
              true,
              false,
              30,
              42,
            ],
          }),
        });
        if (!callRes.ok) {
          const txt = await callRes.text();
          return Response.json(
            { error: `Free IDM-VTON queue error (${callRes.status}): ${txt.slice(0, 200)}` },
            { status: 502 }
          ) as unknown as CfResponse;
        }
        const { event_id } = (await callRes.json()) as { event_id?: string };
        if (!event_id) {
          return Response.json(
            { error: "Free IDM-VTON did not return an event_id." },
            { status: 502 }
          ) as unknown as CfResponse;
        }

        return Response.json({
          id: event_id,
          provider: "hf-idm-vton",
          status: "processing",
        }) as unknown as CfResponse;
      } catch (err) {
        return Response.json(
          { error: err instanceof Error ? err.message : "Free IDM-VTON request failed." },
          { status: 502 }
        ) as unknown as CfResponse;
      }
    }

    if (url.pathname === "/api/tryon/status" && request.method === "GET") {
      const id = url.searchParams.get("id");
      const provider = url.searchParams.get("provider") ?? (env.FASHN_API_KEY ? "fashn" : "hf-idm-vton");
      if (!id) {
        return Response.json({ error: "Missing prediction id." }, { status: 400 }) as unknown as CfResponse;
      }

      if (provider === "fashn" && env.FASHN_API_KEY) {
        try {
          const res = await fetch(`https://api.fashn.ai/v1/status/${encodeURIComponent(id)}`, {
            headers: { Authorization: `Bearer ${env.FASHN_API_KEY}` },
          });
          const data = await res.json();
          return Response.json(data, { status: res.status }) as unknown as CfResponse;
        } catch (err) {
          return Response.json(
            { error: err instanceof Error ? err.message : "Status check failed." },
            { status: 502 }
          ) as unknown as CfResponse;
        }
      }

      // Free Tier: Stream Gradio SSE result for event_id
      try {
        const hfHeaders: Record<string, string> = {};
        if (env.HF_TOKEN) hfHeaders["Authorization"] = `Bearer ${env.HF_TOKEN}`;
        const sseRes = await fetch(
          `${HF_IDM_VTON_BASE}/call/tryon/${encodeURIComponent(id)}`,
          { headers: hfHeaders }
        );
        const text = await sseRes.text();

        if (text.includes("event: error")) {
          const dataLine = text.split("\n").find((l) => l.startsWith("data:")) ?? "";
          return Response.json({
            id,
            status: "failed",
            error: dataLine.replace(/^data:\s*/, "") || "Free ZeroGPU queue busy or quota exceeded.",
          }) as unknown as CfResponse;
        }

        if (text.includes("event: complete")) {
          const lines = text.split("\n");
          const completeIdx = lines.findIndex((l) => l.startsWith("event: complete"));
          const dataLine = lines.slice(completeIdx).find((l) => l.startsWith("data:")) ?? "";
          const parsed = JSON.parse(dataLine.replace(/^data:\s*/, "") || "[]") as Array<{
            url?: string;
            path?: string;
          }>;
          const first = parsed[0];
          const outUrl =
            first?.url ??
            (first?.path ? `${HF_IDM_VTON_BASE}/file=${first.path}` : undefined);

          if (outUrl) {
            return Response.json({ id, status: "completed", output: [outUrl] }) as unknown as CfResponse;
          }
        }

        return Response.json({ id, status: "processing" }) as unknown as CfResponse;
      } catch (err) {
        return Response.json(
          { error: err instanceof Error ? err.message : "Free IDM-VTON status failed." },
          { status: 502 }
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
