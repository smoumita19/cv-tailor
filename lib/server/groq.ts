import { z } from "zod";
import { jsonSchemaObject } from "./claude";
import { AiError } from "./errors";

/**
 * Groq backend, through its OpenAI-compatible chat completions endpoint.
 *
 * - Asks for JSON matching the zod schema with `response_format: json_schema`
 *   (best-effort, so optional fields and defaults are allowed). Models that
 *   don't support it fall back to plain JSON mode with the schema in the prompt.
 * - The answer is validated with zod. If it doesn't fit, the model gets one
 *   chance to fix it, with the validation errors.
 * - Text only: Groq can't open files, so PDFs are turned into text first.
 */

const API_URL = "https://api.groq.com/openai/v1/chat/completions";
export const GROQ_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
const TIMEOUT_MS = Number(process.env.GROQ_TIMEOUT_MS) || 3 * 60 * 1000;
const MAX_TOKENS = 32_768;

interface RunGroqOptions<T extends z.ZodType> {
  prompt: string;
  systemPrompt: string;
  schema: T;
  signal?: AbortSignal;
}

type Message = { role: "system" | "user" | "assistant"; content: string };

export async function runGroq<T extends z.ZodType>({
  prompt,
  systemPrompt,
  schema,
  signal,
}: RunGroqOptions<T>): Promise<z.infer<T>> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new AiError("GROQ_API_KEY is not set. Add it to .env.local.", 500);
  }
  const jsonSchema = jsonSchemaObject(schema);
  const messages: Message[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: prompt },
  ];

  let content = await complete(apiKey, messages, jsonSchema, signal);
  let result = validate(schema, content);
  if (result.ok) return result.data;

  // One repair round: show the model what was wrong with its answer.
  messages.push(
    { role: "assistant", content },
    {
      role: "user",
      content: `Your JSON did not match the schema:\n${result.problems}\n\nReturn the complete corrected JSON object only.`,
    },
  );
  content = await complete(apiKey, messages, jsonSchema, signal);
  result = validate(schema, content);
  if (result.ok) return result.data;

  console.error("Groq output failed validation:", result.problems);
  throw new AiError(
    "The model's answer did not match the expected format. Please try again, or use a larger GROQ_MODEL.",
  );
}

/** Models without json_schema support remember here, so we skip the failing request next time. */
const jsonObjectOnly = new Set<string>();

async function complete(
  apiKey: string,
  messages: Message[],
  jsonSchema: Record<string, unknown>,
  signal: AbortSignal | undefined,
): Promise<string> {
  if (!jsonObjectOnly.has(GROQ_MODEL)) {
    const res = await post(apiKey, messages, {
      type: "json_schema",
      json_schema: { name: "result", strict: false, schema: jsonSchema },
    }, signal);
    if (res.ok) return res.content;
    if (!res.unsupportedFormat) throw res.error;
    jsonObjectOnly.add(GROQ_MODEL);
  }

  // Plain JSON mode: the schema has to travel in the prompt.
  const withSchema: Message[] = [
    {
      role: "system",
      content: `${messages[0].content}\n\nRespond with a single JSON object that matches this JSON Schema:\n${JSON.stringify(jsonSchema)}`,
    },
    ...messages.slice(1),
  ];
  const res = await post(apiKey, withSchema, { type: "json_object" }, signal);
  if (res.ok) return res.content;
  throw res.error;
}

type PostResult =
  | { ok: true; content: string }
  | { ok: false; error: AiError; unsupportedFormat: boolean };

async function post(
  apiKey: string,
  messages: Message[],
  responseFormat: Record<string, unknown>,
  signal: AbortSignal | undefined,
): Promise<PostResult> {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages,
        response_format: responseFormat,
        temperature: 0.2,
        max_completion_tokens: MAX_TOKENS,
      }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (e) {
    if (signal?.aborted) throw new AiError("Request was cancelled.", 499);
    if (timeout.aborted) throw new AiError("Groq took too long to respond.", 504);
    throw new AiError(`Could not reach Groq: ${e instanceof Error ? e.message : String(e)}`);
  }

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message: string = body?.error?.message || `HTTP ${res.status}`;
    const unsupportedFormat =
      res.status === 400 && /response_format|json_schema|structured/i.test(message);
    return { ok: false, unsupportedFormat, error: groqError(res.status, message) };
  }

  const content: unknown = body?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    const reason = body?.choices?.[0]?.finish_reason;
    throw new AiError(
      reason === "length"
        ? "Groq's answer was cut off before it finished. Try a shorter job description."
        : "Groq returned an empty answer. Please try again.",
    );
  }
  return { ok: true, content };
}

function groqError(status: number, message: string): AiError {
  if (status === 401) return new AiError("Groq rejected the API key. Check GROQ_API_KEY in .env.local.", 500);
  if (status === 404) return new AiError(`Groq doesn't know the model "${GROQ_MODEL}". Check GROQ_MODEL.`, 500);
  if (status === 413 || (status === 400 && /context|too long|tokens/i.test(message))) {
    return new AiError("The CV and job description are too long for this Groq model.", 413);
  }
  if (status === 429) return new AiError("Groq's rate limit was hit. Wait a minute and try again.", 429);
  return new AiError(`Groq error: ${message}`);
}

type Validation<T> = { ok: true; data: T } | { ok: false; problems: string };

function validate<T extends z.ZodType>(schema: T, content: string): Validation<z.infer<T>> {
  let json: unknown;
  try {
    json = JSON.parse(stripFences(content));
  } catch {
    return { ok: false, problems: "The answer was not valid JSON." };
  }
  const parsed = schema.safeParse(json);
  if (parsed.success) return { ok: true, data: parsed.data };
  const problems = parsed.error.issues
    .slice(0, 20)
    .map((i) => `- ${i.path.join(".") || "(root)"}: ${i.message}`)
    .join("\n");
  return { ok: false, problems };
}

/** Some models wrap JSON in ```json fences even in JSON mode. */
function stripFences(s: string): string {
  const m = s.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return m ? m[1] : s;
}
