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
}

const worker: ExportedHandler<Env> = {
  async fetch(
    request: CfRequest,
    env: Env,
    ctx: ExecutionContext
  ): Promise<CfResponse> {
    const url = new URL(request.url);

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
