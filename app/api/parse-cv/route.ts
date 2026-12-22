import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { ParseResultSchema } from "@/lib/schema";
import { aiProvider, runAi } from "@/lib/server/ai";
import { runClaude } from "@/lib/server/claude";
import { badRequest, errorResponse } from "@/lib/server/http";
import { buildParsePrompt, PARSE_SYSTEM_PROMPT } from "@/lib/server/prompts";
import { ensureUniqueIds } from "@/lib/resume";
import { sanitizeStyle } from "@/lib/style";

export const maxDuration = 600;

const MAX_BYTES = 10 * 1024 * 1024;
const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/**
 * Reads an uploaded CV and returns its structured content plus a description
 * of its visual style, so the tailored version can look like the original.
 *
 * PDF: Claude opens the file itself (it sees the rendered pages, so layout,
 *      colours and fonts can be detected, and there are no text-extraction
 *      artefacts). The file lives in a private temp dir that is deleted after.
 *      With Groq (text only), the PDF's text is extracted instead, so layout,
 *      colours and fonts fall back to defaults, as with DOCX.
 * DOCX: converted to HTML with mammoth; the model infers structure from that.
 */
export async function POST(req: NextRequest) {
  let workDir: string | null = null;
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return badRequest("No file provided.");
    if (file.size > MAX_BYTES) return badRequest("File is larger than 10 MB.");

    const name = file.name.toLowerCase();
    const isPdf = file.type === "application/pdf" || name.endsWith(".pdf");
    const isDocx = file.type === DOCX_MIME || name.endsWith(".docx");
    if (!isPdf && !isDocx) {
      return badRequest("Unsupported file type. Please upload a PDF or DOCX.");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const provider = aiProvider();
    let result;

    if (isPdf && provider === "groq") {
      const pdfText = await extractPdfText(buffer);
      if (!pdfText) {
        return badRequest(
          "No text could be read from this PDF (it may be a scanned image). Try a DOCX, or a PDF exported from a word processor.",
        );
      }
      result = await runAi({
        systemPrompt: PARSE_SYSTEM_PROMPT,
        prompt: buildParsePrompt({ pdfText }),
        schema: ParseResultSchema,
        signal: req.signal,
      });
    } else if (isPdf) {
      workDir = await mkdtemp(path.join(tmpdir(), "cv-tailor-"));
      const pdfPath = path.join(workDir, "cv.pdf");
      await writeFile(pdfPath, buffer);
      result = await runClaude({
        systemPrompt: PARSE_SYSTEM_PROMPT,
        prompt: buildParsePrompt({ pdfPath }),
        schema: ParseResultSchema,
        cwd: workDir,
        tools: ["Read"],
        signal: req.signal,
      });
    } else {
      const mammoth = await import("mammoth");
      const { value: html } = await mammoth.convertToHtml({ buffer });
      if (!html.trim()) return badRequest("The DOCX file appears to be empty.");
      result = await runAi({
        systemPrompt: PARSE_SYSTEM_PROMPT,
        prompt: buildParsePrompt({ html }),
        schema: ParseResultSchema,
        signal: req.signal,
      });
    }

    return NextResponse.json({
      resume: ensureUniqueIds(result.resume),
      style: sanitizeStyle(result.style),
      source: !isPdf ? "docx" : provider === "groq" ? "pdf-text" : "pdf",
    });
  } catch (err) {
    return errorResponse(err, "read the CV");
  } finally {
    if (workDir) await rm(workDir, { recursive: true, force: true });
  }
}

/** Plain text of every page, pages separated, or "" if the PDF has no text layer. */
async function extractPdfText(buffer: Buffer): Promise<string> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: false });
  if (text.every((page) => !page.trim())) return "";
  return text.map((page, i) => `--- page ${i + 1} ---\n${page.trim()}`).join("\n\n");
}
