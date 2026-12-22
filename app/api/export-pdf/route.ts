import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { chromium, type Browser } from "playwright-core";
import { badRequest } from "@/lib/server/http";

export const maxDuration = 60;

/*
 * Turns the rendered resume into a real, text-based PDF file using the
 * locally installed Chrome (or Edge) in headless mode. Chrome's PDF output
 * keeps every word as selectable text, so ATS parsers can read it, and the
 * result looks exactly like the on-screen preview.
 *
 * The page is rendered with JavaScript disabled and every network request
 * blocked: only the markup we were sent is printed.
 */

const RequestSchema = z.object({
  /** outerHTML of the rendered ResumeTemplate (inline styles only). */
  html: z.string().min(1).max(2_000_000),
  title: z.string().max(200).default("Resume"),
});

const PAGE_CSS = `
  @page { size: A4; margin: 12mm 0 10mm; }
  /* No top margin on page one so a coloured header band reaches the edge. */
  @page :first { margin-top: 0; }
  html, body { margin: 0; padding: 0; background: #fff; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  /* Fill page one (minus its bottom margin) so sidebars run to the bottom. */
  [data-resume-root] { width: 210mm !important; min-height: 287mm !important; }
`;

const g = globalThis as unknown as { __cvTailorBrowser?: Promise<Browser> };

async function launch(): Promise<Browser> {
  const executablePath = process.env.CHROME_PATH;
  if (executablePath) return chromium.launch({ executablePath, headless: true });
  try {
    return await chromium.launch({ channel: "chrome", headless: true });
  } catch {
    return chromium.launch({ channel: "msedge", headless: true });
  }
}

/** One shared headless browser, relaunched if it was closed. */
async function getBrowser(): Promise<Browser> {
  const existing = g.__cvTailorBrowser && (await g.__cvTailorBrowser.catch(() => null));
  if (existing?.isConnected()) return existing;
  g.__cvTailorBrowser = launch();
  try {
    return await g.__cvTailorBrowser;
  } catch (err) {
    g.__cvTailorBrowser = undefined;
    throw err;
  }
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

export async function POST(req: NextRequest) {
  const body = RequestSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return badRequest("Missing resume markup.");
  const { html, title } = body.data;

  let browser: Browser;
  try {
    browser = await getBrowser();
  } catch (err) {
    console.error("export-pdf: could not start Chrome:", err);
    return NextResponse.json(
      {
        error:
          "Could not start Google Chrome to create the PDF. Install Chrome, or set CHROME_PATH in .env.local. Meanwhile you can use Print → Save as PDF.",
      },
      { status: 500 },
    );
  }

  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.route("**/*", (route) => route.abort());
    await page.setContent(
      `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${PAGE_CSS}</style></head><body>${html}</body></html>`,
      { waitUntil: "load" },
    );
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      tagged: true,
    });
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("export-pdf:", err);
    return NextResponse.json({ error: "Could not create the PDF." }, { status: 500 });
  } finally {
    await context.close().catch(() => {});
  }
}
