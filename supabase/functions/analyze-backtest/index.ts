import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createOpenAI } from "npm:@ai-sdk/openai";
import { streamText } from "npm:ai";
import { z } from "npm:zod";

const GATEWAY = "https://ai.gateway.lovable.dev/v1";
const MODEL = "openai/gpt-6-astra";
const MAX_INPUT = 60_000;

const SYSTEM = `You are a senior MT5 risk analyst specialising in hedging grids, Martingale recovery systems and equity risk.
The trader gives you StrategyTune backtest output (summary stats, trade lists, or report text). Produce a clear markdown report with exactly these sections:
## Performance Summary
## Drawdown Analysis
## Hedging & Martingale Risk
## Recommendations
## Risk Score
In Risk Score, state one of: Low, Medium, High, Extreme, with a one-line justification.
Quote concrete numbers from the data. If data is missing, say what is missing instead of inventing it. Be direct and concise.`;

const Body = z.object({
  data: z.string().min(10).max(500_000),
  context: z.string().max(2000).optional(),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  const apiKey = Deno.env.get("LOVABLE_API_KEY");
  if (!apiKey) return json(500, { error: "AI is not configured." });

  let parsed;
  try {
    parsed = Body.safeParse(await req.json());
  } catch {
    return json(400, { error: "Invalid JSON body." });
  }
  if (!parsed.success) return json(400, { error: "Please paste backtest results (at least a few lines)." });

  let { data, context } = parsed.data;
  if (data.length > MAX_INPUT) data = data.slice(0, MAX_INPUT) + "\n...[truncated]";

  // Capture the first upstream error status so we can return it before streaming.
  let upstream: Response | undefined;
  const provider = createOpenAI({
    baseURL: GATEWAY,
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: async (input, init) => {
      const r = await fetch(input, init);
      upstream ??= r.clone();
      return r;
    },
  });

  const result = streamText({
    model: provider.responses(MODEL),
    system: SYSTEM,
    messages: [{
      role: "user",
      content: `${context ? `Trader context: ${context}\n\n` : ""}Backtest results:\n${data}`,
    }],
    abortSignal: req.signal,
    providerOptions: {
      openai: {
        store: false,
        forceReasoning: true,
        reasoningEffort: "medium",
        reasoningSummary: "auto",
        include: ["reasoning.encrypted_content"],
      },
    },
  });

  // Pull the first text chunk so errors surface with the right status.
  const reader = result.textStream.getReader();
  let first: ReadableStreamReadResult<string>;
  try {
    first = await reader.read();
  } catch (e) {
    const status = upstream && !upstream.ok ? upstream.status : 500;
    let message = "AI analysis failed.";
    try {
      const b = upstream ? await upstream.json() : null;
      message = b?.error?.message ?? b?.message ?? message;
    } catch { /* ignore */ }
    if (status === 402) message ||= "AI credits are exhausted.";
    if (status === 429) message = "Too many requests right now. Please wait a moment and try again.";
    console.error("analyze-backtest failed", status, e);
    return json(status, { error: message });
  }

  const enc = new TextEncoder();
  const body = new ReadableStream({
    async start(c) {
      try {
        if (!first.done) c.enqueue(enc.encode(first.value));
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          c.enqueue(enc.encode(value));
        }
        c.close();
      } catch (e) {
        c.enqueue(enc.encode("\n\n_[Analysis interrupted]_"));
        c.close();
        console.error(e);
      }
    },
    cancel(r) { return reader.cancel(r); },
  });
  return new Response(body, { headers: { ...corsHeaders, "Content-Type": "text/plain; charset=utf-8" } });
});
