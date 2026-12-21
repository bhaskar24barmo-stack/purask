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
}

const worker: ExportedHandler<Env> = {
  async fetch(
    request: CfRequest,
    env: Env,
    ctx: ExecutionContext
  ): Promise<CfResponse> {
    const url = new URL(request.url);

    if (url.pathname === "/api/tryon" && request.method === "POST") {
      if (!env.FASHN_API_KEY) {
        return Response.json(
          {
            configured: false,
            error:
              "AI Try-On backend requires FASHN_API_KEY configured as a Cloudflare Worker secret.",
          },
          { status: 503 }
        ) as unknown as CfResponse;
      }

      let payload: {
        modelImage?: string;
        garmentImage?: string;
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
        const data = await res.json();
        return Response.json(data, { status: res.status }) as unknown as CfResponse;
      } catch (err) {
        return Response.json(
          { error: err instanceof Error ? err.message : "Upstream AI request failed." },
          { status: 502 }
        ) as unknown as CfResponse;
      }
    }

    if (url.pathname === "/api/tryon/status" && request.method === "GET") {
      if (!env.FASHN_API_KEY) {
        return Response.json(
          { configured: false, error: "FASHN_API_KEY not configured." },
          { status: 503 }
        ) as unknown as CfResponse;
      }
      const id = url.searchParams.get("id");
      if (!id) {
        return Response.json({ error: "Missing prediction id." }, { status: 400 }) as unknown as CfResponse;
      }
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
