import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ResumeSchema, TailorResultSchema } from "@/lib/schema";
import { runClaude } from "@/lib/server/claude";
import { badRequest, errorResponse } from "@/lib/server/http";
import { buildTailorPrompt, TAILOR_SYSTEM_PROMPT } from "@/lib/server/prompts";
import { ensureUniqueIds } from "@/lib/resume";

export const maxDuration = 600;

const RequestSchema = z.object({
  resume: ResumeSchema,
  jobDescription: z.string().trim().min(1).max(30_000),
});

export async function POST(req: NextRequest) {
  try {
    const body = RequestSchema.safeParse(await req.json().catch(() => null));
    if (!body.success) {
      return badRequest(
        "Request must include a parsed resume and a job description (up to 30,000 characters).",
      );
    }
    const { resume, jobDescription } = body.data;

    const result = await runClaude({
      systemPrompt: TAILOR_SYSTEM_PROMPT,
      prompt: buildTailorPrompt(resume, jobDescription),
      schema: TailorResultSchema,
      signal: req.signal,
    });

    const seen = new Set<string>();
    const keywords = result.keywords.filter((k) => {
      const key = k.term.trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    return NextResponse.json({
      ...result,
      keywords,
      resume: ensureUniqueIds(result.resume),
    });
  } catch (err) {
    return errorResponse(err, "tailor the CV");
  }
}
