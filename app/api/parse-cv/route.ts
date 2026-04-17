import { NextRequest, NextResponse } from "next/server";

/**
 * Fix common PDF text-extraction artifacts where spaces between words are lost.
 */
function normalizePdfText(raw: string): string {
  // Only multi-character institutional/company words — NO short prepositions ("in","at","of")
  // Short words cause false splits inside all-caps names like INDPROAB → "IN DPROAB"
  const WORD_STARTS = [
    "university",
    "college",
    "institute",
    "school",
    "academy",
    "foundation",
    "limited",
    "private",
    "group",
    "global",
    "international",
    "national",
    "technologies",
    "technology",
    "solutions",
    "services",
    "systems",
    "consulting",
    "consultancy",
    "management",
    "engineering",
    "sciences",
    "research",
    "laboratory",
    "finance",
    "capital",
    "ventures",
    "software",
    "networks",
    "analytics",
    "digital",
    "media",
    "healthcare",
  ];
  const wordPattern = new RegExp(`([a-z])(${WORD_STARTS.join("|")})`, "gi");

  return (
    raw
      // Insert space between lowercase→UpperCase ("AcmeCorp" → "Acme Corp")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      // Insert space between ALLCAPS→TitleCase ("BBCNews" → "BBC News")
      .replace(/([A-Z]{2,})([A-Z][a-z])/g, "$1 $2")
      // Insert space between digit and letter joins
      .replace(/(\d)([A-Za-z])/g, "$1 $2")
      .replace(/([A-Za-z])(\d)/g, "$1 $2")
      // Split on known word boundaries ONLY after a lowercase letter
      // This prevents "university" from firing inside all-caps strings
      .replace(wordPattern, (match, before, word) => `${before} ${word}`)
      // Collapse runs of spaces/tabs
      .replace(/[ \t]{2,}/g, " ")
      // Trim each line
      .split("\n")
      .map((l) => l.trim())
      .join("\n")
  );
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const mime = file.type;
    let text = "";

    if (mime === "application/pdf" || file.name.endsWith(".pdf")) {
      // Use require to handle CJS module correctly
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const pdfParse = require("pdf-parse");
      const data = await pdfParse(buffer);
      text = data.text;
    } else if (
      mime ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      file.name.endsWith(".docx")
    ) {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer });
      text = result.value;
    } else {
      return NextResponse.json(
        { error: "Unsupported file type. Please upload a PDF or DOCX." },
        { status: 400 },
      );
    }

    return NextResponse.json({ text: normalizePdfText(text.trim()) });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("parse-cv error:", message);
    return NextResponse.json(
      { error: `Failed to parse the file: ${message}` },
      { status: 500 },
    );
  }
}
