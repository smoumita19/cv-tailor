import { spawn } from "node:child_process";
import { z } from "zod";

/**
 * Thin wrapper around the Claude Code CLI in headless (`-p`) mode.
 *
 * - The prompt goes in on stdin (no argv length limits, no shell quoting).
 * - `--json-schema` makes Claude return `structured_output`, which we then
 *   validate again with zod before anything reaches the UI.
 * - Tools are off unless a caller opts in (parse-cv enables `Read` so Claude
 *   can look at the uploaded PDF inside a throw-away directory).
 * - Aborting `signal` (e.g. the browser navigated away) kills the process.
 */

const CLAUDE_BIN = process.env.CLAUDE_BIN || "claude";
const CLAUDE_MODEL = process.env.CLAUDE_MODEL || "sonnet";
const TIMEOUT_MS = Number(process.env.CLAUDE_TIMEOUT_MS) || 8 * 60 * 1000;

export class ClaudeError extends Error {
  constructor(
    message: string,
    readonly status = 502,
  ) {
    super(message);
    this.name = "ClaudeError";
  }
}

interface RunClaudeOptions<T extends z.ZodType> {
  prompt: string;
  systemPrompt: string;
  schema: T;
  /** Working directory; file tools are confined to it. */
  cwd?: string;
  /** Built-in tools to enable, e.g. ["Read"]. Default: none. */
  tools?: string[];
  signal?: AbortSignal;
}

interface CliResult {
  is_error?: boolean;
  subtype?: string;
  result?: string;
  structured_output?: unknown;
}

export async function runClaude<T extends z.ZodType>({
  prompt,
  systemPrompt,
  schema,
  cwd,
  tools = [],
  signal,
}: RunClaudeOptions<T>): Promise<z.infer<T>> {
  const args = [
    "-p",
    "--output-format",
    "json",
    "--model",
    CLAUDE_MODEL,
    "--system-prompt",
    systemPrompt,
    "--json-schema",
    jsonSchemaFor(schema),
    "--tools",
    tools.join(","),
    "--no-session-persistence",
    // Ignore the user's own settings, hooks and MCP servers: this is an app
    // backend, not an interactive session.
    "--setting-sources",
    "",
    "--strict-mcp-config",
  ];

  const stdout = await spawnCli(args, prompt, cwd, signal);

  let parsed: CliResult;
  try {
    parsed = JSON.parse(stdout);
  } catch {
    throw new ClaudeError("Claude CLI returned output that is not JSON.");
  }

  if (parsed.is_error || parsed.subtype !== "success") {
    throw new ClaudeError(
      `Claude CLI reported an error: ${parsed.result || parsed.subtype || "unknown"}`,
    );
  }

  const validated = schema.safeParse(parsed.structured_output);
  if (!validated.success) {
    console.error("Claude output failed validation:", validated.error.issues);
    throw new ClaudeError(
      "Claude's answer did not match the expected format. Please try again.",
    );
  }
  return validated.data;
}

/** The CLI's validator doesn't resolve the draft URL zod adds, so drop it. */
function jsonSchemaFor(schema: z.ZodType): string {
  const jsonSchema: Record<string, unknown> = { ...z.toJSONSchema(schema) };
  delete jsonSchema.$schema;
  return JSON.stringify(jsonSchema);
}

function spawnCli(
  args: string[],
  stdin: string,
  cwd: string | undefined,
  signal: AbortSignal | undefined,
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new ClaudeError("Request was cancelled.", 499));
      return;
    }

    const child = spawn(CLAUDE_BIN, args, {
      cwd,
      env: process.env,
      stdio: ["pipe", "pipe", "pipe"],
    });

    const out: Buffer[] = [];
    const err: Buffer[] = [];
    child.stdout.on("data", (c: Buffer) => out.push(c));
    child.stderr.on("data", (c: Buffer) => err.push(c));

    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new ClaudeError("Claude took too long to respond.", 504));
    }, TIMEOUT_MS);

    const onAbort = () => {
      child.kill("SIGTERM");
      reject(new ClaudeError("Request was cancelled.", 499));
    };
    signal?.addEventListener("abort", onAbort, { once: true });

    child.on("error", (e: NodeJS.ErrnoException) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      reject(
        new ClaudeError(
          e.code === "ENOENT"
            ? `Claude CLI not found ("${CLAUDE_BIN}"). Install Claude Code or set CLAUDE_BIN in .env.local.`
            : `Could not start Claude CLI: ${e.message}`,
          500,
        ),
      );
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      const stdout = Buffer.concat(out).toString("utf-8");
      if (code !== 0 && !stdout.trim()) {
        const stderr = Buffer.concat(err).toString("utf-8").trim();
        reject(
          new ClaudeError(
            `Claude CLI exited with code ${code}${stderr ? `: ${stderr.slice(0, 500)}` : ""}`,
          ),
        );
        return;
      }
      resolve(stdout);
    });

    child.stdin.end(stdin, "utf-8");
  });
}
