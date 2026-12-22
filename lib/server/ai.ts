import { z } from "zod";
import { runClaude } from "./claude";
import { GROQ_MODEL, runGroq } from "./groq";

/**
 * Picks the AI backend.
 *
 * LLM_PROVIDER=claude|groq chooses explicitly. Without it, Groq is used when
 * GROQ_API_KEY is set, otherwise the Claude Code CLI.
 */
export type Provider = "claude" | "groq";

export function aiProvider(): Provider {
  const chosen = process.env.LLM_PROVIDER?.trim().toLowerCase();
  if (chosen === "claude" || chosen === "groq") return chosen;
  return process.env.GROQ_API_KEY ? "groq" : "claude";
}

export function providerInfo(): { provider: Provider; label: string } {
  const provider = aiProvider();
  return provider === "groq"
    ? { provider, label: `Groq · ${GROQ_MODEL}` }
    : { provider, label: "Claude Code" };
}

interface RunAiOptions<T extends z.ZodType> {
  prompt: string;
  systemPrompt: string;
  schema: T;
  signal?: AbortSignal;
}

/** A text-only call on whichever provider is configured. */
export function runAi<T extends z.ZodType>(opts: RunAiOptions<T>): Promise<z.infer<T>> {
  return aiProvider() === "groq" ? runGroq(opts) : runClaude(opts);
}
