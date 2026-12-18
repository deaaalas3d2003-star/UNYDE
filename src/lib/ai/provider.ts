import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { env, features } from "@/lib/env";

export type LLMMessage = { role: "user" | "assistant"; content: string };
export type LLMResult = {
  text: string;
  refused: boolean;
  model: string;
  usage: { inputTokens: number; outputTokens: number; cacheReadTokens: number };
};
export interface LLMProvider {
  readonly name: string;
  generate(input: {
    system: string;
    messages: LLMMessage[];
    maxTokens: number;
    onText?: (delta: string) => void;
  }): Promise<LLMResult>;
}

/** USD per million tokens (input, output, cache read). Update when pricing changes. */
const PRICES: Record<string, { in: number; out: number; cacheRead: number }> = {
  "claude-opus-5-5": { in: 4, out: 20, cacheRead: 0.2 },
  "claude-sonnet-5-5": { in: 2, out: 10, cacheRead: 0.1 },
  "claude-haiku-5-5": { in: 0.1, out: 0.5, cacheRead: 0.01 },
};

export function estimateCostMicros(model: string, u: LLMResult["usage"]) {
  const p = PRICES[model] ?? PRICES["claude-opus-5-5"];
  const usd = (u.inputTokens * p.in + u.outputTokens * p.out + u.cacheReadTokens * p.cacheRead) / 1_000_000;
  return Math.round(usd * 1_000_000);
}

class AnthropicProvider implements LLMProvider {
  readonly name = "anthropic";
  private client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 2, timeout: 120_000 });

  async generate(input: Parameters<LLMProvider["generate"]>[0]): Promise<LLMResult> {
    const stream = this.client.beta.messages.stream({
      model: env.AI_MODEL,
      max_tokens: input.maxTokens,
      // Thinking is adaptive by default on current models; effort controls depth/cost.
      output_config: { effort: env.AI_EFFORT },
      // Re-run a safety-classifier decline on Anthropic's recommended fallback model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      cache_control: { type: "ephemeral" },
      system: input.system,
      messages: input.messages,
    });
    if (input.onText) stream.on("text", (delta) => input.onText!(delta));
    const message = await stream.finalMessage();
    const text = message.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");
    return {
      text,
      refused: message.stop_reason === "refusal",
      model: message.model,
      usage: {
        inputTokens: message.usage.input_tokens + (message.usage.cache_creation_input_tokens ?? 0),
        outputTokens: message.usage.output_tokens,
        cacheReadTokens: message.usage.cache_read_input_tokens ?? 0,
      },
    };
  }
}

let override: LLMProvider | null = null;
let instance: LLMProvider | null = null;

/** Returns null in demo mode (no API key configured). */
export function getLLM(): LLMProvider | null {
  if (override) return override;
  if (!features.liveAI) return null;
  instance ??= new AnthropicProvider();
  return instance;
}

/** Test hook: inject a fake provider (never used in production code paths). */
export function setLLMForTesting(p: LLMProvider | null) {
  override = p;
}
