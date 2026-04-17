import { NextRequest, NextResponse } from "next/server";
import http from "http";
import https from "https";
import Groq from "groq-sdk";

// Allow up to 10 minutes for the LLM to generate
export const maxDuration = 600;

const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "llama3.2:1b";
const GROQ_API_KEY = process.env.GROQ_API_KEY || "";
const GROQ_MODEL = process.env.GROQ_MODEL || "llama-3.1-8b-instant";

/**
 * Fix merged / broken words in a string coming from the AI output.
 */
const WORD_BOUNDARY_RE = new RegExp(
  `([a-z])(university|college|institute|school|limited|technologies|technology|solutions|services|systems|consulting|consultancy|management|engineering|sciences|research|software|networks|analytics|digital|healthcare|international|national|global|foundation|capital|ventures|media)`,
  "gi",
);

function fixSpacing(s: unknown): string {
  if (typeof s !== "string" || s.trim() === "") return s as string;
  const t = s.trim();
  // Already has spaces — trust it
  if (t.includes(" ")) return t;
  // All-caps (any length): pass through as-is — guessing is worse than showing the original
  // The user can correct these in the Edit step
  if (t === t.toUpperCase()) return t;
  return t
    .replace(WORD_BOUNDARY_RE, (_, before, word) => `${before} ${word}`)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]{2,})([A-Z][a-z])/g, "$1 $2")
    .replace(/([a-zA-Z])(\d)/g, "$1 $2")
    .replace(/(\d)([a-zA-Z])/g, "$1 $2")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

/**
 * Extract likely company and institution names from the raw CV text.
 * All-caps-no-lowercase lines are skipped — they are PDF artifacts and would
 * confuse the AI if passed as protected names.
 */
function extractProperNouns(cvText: string): string[] {
  const seen = new Set<string>();
  const results: string[] = [];

  for (const rawLine of cvText.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    // Skip bullets, dates, email/URL lines, long sentences
    if (/^[•\-\*\d]/.test(line)) continue;
    if (/[.@:/]/.test(line)) continue;
    if (line.split(/\s+/).length > 8) continue;
    // Must start with uppercase
    if (!/^[A-Z]/.test(line)) continue;
    // Skip all-caps-no-lowercase (PDF merged artifact like "INDPROAB", "TATACONS")
    if (line === line.toUpperCase() && !line.includes(" ")) continue;

    const key = line.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      results.push(line);
    }
  }

  return results.slice(0, 40);
}

/**
 * If AI output matches a protected name (space-insensitive, case-insensitive),
 * restore the exact protected version — UNLESS that protected name is itself
 * an all-caps merged artifact (in which case let fixSpacing handle it).
 */
function restoreFromProtected(
  value: unknown,
  protectedNames: string[],
): string {
  const s = typeof value === "string" ? value.trim() : "";
  if (!s) return s;
  const key = s.replace(/\s+/g, "").toLowerCase();
  const match = protectedNames.find(
    (p) => p.replace(/\s+/g, "").toLowerCase() === key,
  );
  // Don't restore if the protected name is itself all-caps-merged (still broken)
  if (match && !(match === match.toUpperCase() && !match.includes(" "))) {
    return match;
  }
  return fixSpacing(s);
}

/**
 * Pre-pass: find every all-caps-no-space token that looks like a merged name
 * (length > 4, not a known abbreviation), ask Groq to reconstruct them using
 * surrounding context, then return a substitution map.
 */
async function cleanBrokenNames(
  cvText: string,
  groq: InstanceType<typeof Groq>,
  model: string,
): Promise<Map<string, string>> {
  // Collect unique ALL-CAPS-nospace tokens longer than 4 chars
  const SKIP = new Set([
    "SKILLS",
    "EDUCATION",
    "EXPERIENCE",
    "SUMMARY",
    "PROFILE",
    "WORK",
    "CAREER",
    "OBJECTIVE",
    "AWARDS",
    "LANGUAGES",
    "HOBBIES",
    "PROJECTS",
    "CERTIFICATIONS",
    "REFERENCES",
    "CONTACT",
    "EMAIL",
    "PHONE",
    "ADDRESS",
    "HTML",
    "JSON",
    "REST",
    "HTTP",
    "JDBC",
    "GRPC",
    "SOAP",
    "YAML",
    "SCRUM",
    "LINUX",
  ]);
  const tokens = [
    ...new Set(
      (cvText.match(/\b[A-Z]{5,}\b/g) || []).filter((t) => !SKIP.has(t)),
    ),
  ];
  if (tokens.length === 0) return new Map();

  // Snip ~200 chars around each token for context
  const contexts = tokens
    .map((tok) => {
      const idx = cvText.indexOf(tok);
      const snippet = cvText
        .slice(Math.max(0, idx - 80), idx + tok.length + 80)
        .replace(/\n+/g, " ");
      return `"${tok}" — context: ...${snippet}...`;
    })
    .join("\n");

  try {
    const resp = await groq.chat.completions.create({
      model,
      messages: [
        {
          role: "system",
          content: `You are fixing PDF text-extraction errors in a resume. All-caps merged strings are company or institution names where spaces and casing were lost. Use the surrounding context to reconstruct the correct name. Return ONLY a JSON object mapping each broken token to its corrected form. Example: {"INDPROAB": "IndPro Ab", "CALCUTTAUNIVERSITYB": "Calcutta University"}`,
        },
        {
          role: "user",
          content: `Fix these broken names from a resume:\n${contexts}\nReturn JSON only:`,
        },
      ],
      temperature: 0.1,
      max_tokens: 300,
      response_format: { type: "json_object" },
    });
    const raw = resp.choices[0]?.message?.content || "{}";
    const parsed = JSON.parse(raw) as Record<string, string>;
    const map = new Map<string, string>();
    for (const [broken, fixed] of Object.entries(parsed)) {
      if (typeof fixed === "string" && fixed.trim() && fixed !== broken) {
        map.set(broken, fixed.trim());
      }
    }
    return map;
  } catch {
    return new Map(); // silently skip if pre-pass fails
  }
}

function buildSystemPrompt(): string {
  return `You are a senior resume writer and ATS optimization specialist. Given a CV and job description, produce a tailored resume as a single JSON object — no markdown fences, no explanation, raw JSON only.

Rules (follow every one):
1. PROTECTED NAMES: The prompt includes a "PROTECTED NAMES" list. Copy every name from that list into the JSON exactly as written — same capitalisation, same spacing, same characters. Never merge, split or alter them.
2. MERGED NAMES: Some company and institution names may appear as merged strings (e.g. "INDPROAB", "Calcuttauniversity", "CALCUTTAUNIVERSITYB") due to PDF encoding errors. Use ALL context clues in the CV (job titles, dates, location, surrounding text) to reconstruct the correct name with proper capitalisation and word spacing. If you are not confident, output the name EXACTLY as it appears in the CV — never guess and produce a wrong split like "IN DPROAB".
2. SUMMARY: Write 2-3 sentences. Must include: years of experience, top 2-3 technologies, and a leadership/impact statement.
3. QUANTIFY ACHIEVEMENTS: Add realistic metrics to bullets wherever possible (e.g. "improved API response time by 35%", "led a team of 5 engineers").
4. ATS KEYWORDS: Include relevant terms from the JD; also weave in: CI/CD, Microservices, REST API, System Design, Distributed Systems, Unit Testing where applicable.
5. PRESERVE ALL SECTIONS: Include every experience entry, every education record, every certification.
6. SKILLS: Each skill as a separate array item.

JSON structure:
{"name":"","email":"","phone":"","location":"","linkedin":"","website":"","summary":"","skills":[],"experience":[{"id":"e1","company":"","title":"","startDate":"Mon YYYY","endDate":"Mon YYYY","bullets":[]}],"education":[{"id":"ed1","institution":"","degree":"","field":"","graduationDate":"Mon YYYY","gpa":""}],"certifications":[{"id":"c1","name":"","issuer":"","date":"Mon YYYY"}]}`;
}

function buildPrompt(
  cvText: string,
  jobDescription: string,
  properNouns: string[],
): string {
  const protectedNames =
    properNouns.length > 0
      ? `\nPROTECTED NAMES — copy these character-for-character into the JSON, do not alter spacing or capitalisation:\n${properNouns.map((n) => `  "${n}"`).join("\n")}\n`
      : "";
  return `CV:\n${cvText}\n\nJOB DESCRIPTION:\n${jobDescription}\n${protectedNames}\nReturn the tailored resume as JSON:`;
}

/**
 * Call Ollama with stream:true using Node's http module.
 * Ollama sends one JSON line per token — each keeps the socket alive,
 * so neither undici nor node:http idle-timeouts ever fire.
 */
function ollamaStreamRequest(
  url: string,
  body: string,
): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const lib = parsed.protocol === "https:" ? https : http;
    const bodyBuf = Buffer.from(body, "utf-8");

    const req = lib.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || (parsed.protocol === "https:" ? 443 : 80),
        path: parsed.pathname + parsed.search,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": bodyBuf.length,
        },
      },
      (res) => {
        if (res.statusCode !== 200) {
          const errChunks: Buffer[] = [];
          res.on("data", (c: Buffer) => errChunks.push(c));
          res.on("end", () =>
            resolve({
              status: res.statusCode ?? 500,
              text: Buffer.concat(errChunks).toString("utf-8"),
            }),
          );
          return;
        }

        let assembled = "";
        let leftover = "";

        res.on("data", (chunk: Buffer) => {
          const str = leftover + chunk.toString("utf-8");
          const lines = str.split("\n");
          leftover = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const obj = JSON.parse(line);
              if (obj.response) assembled += obj.response;
            } catch {
              /* skip malformed lines */
            }
          }
        });

        res.on("end", () => {
          if (leftover.trim()) {
            try {
              const obj = JSON.parse(leftover);
              if (obj.response) assembled += obj.response;
            } catch {
              /* ignore */
            }
          }
          resolve({ status: 200, text: assembled });
        });

        res.on("error", reject);
      },
    );

    // 5-min idle timeout per chunk — covers slow prefill on large models
    req.setTimeout(5 * 60 * 1000, () => {
      req.destroy(new Error("Ollama stopped responding for 5 minutes"));
    });
    req.on("error", reject);
    req.write(bodyBuf);
    req.end();
  });
}

export async function POST(req: NextRequest) {
  try {
    const { cvText, jobDescription } = await req.json();

    if (!cvText || !jobDescription) {
      return NextResponse.json(
        { error: "cvText and jobDescription are required" },
        { status: 400 },
      );
    }

    const properNouns = extractProperNouns(cvText);

    // ── Name-cleaning pre-pass (all-caps merged tokens) ───────────────────
    let cleanedCvText = cvText;
    let groqInstance: InstanceType<typeof Groq> | null = null;
    if (GROQ_API_KEY) {
      groqInstance = new Groq({ apiKey: GROQ_API_KEY });
      const fixMap = await cleanBrokenNames(cvText, groqInstance, GROQ_MODEL);
      for (const [broken, fixed] of fixMap) {
        cleanedCvText = cleanedCvText.split(broken).join(fixed);
        if (!properNouns.includes(fixed)) properNouns.push(fixed);
      }
    }

    const prompt = buildPrompt(
      cleanedCvText.slice(0, 5500),
      jobDescription.slice(0, 1200),
      properNouns,
    );

    let rawText = "";

    // ── Groq (fast, free, cloud) ──────────────────────────────────────────
    if (GROQ_API_KEY) {
      try {
        const groq = groqInstance ?? new Groq({ apiKey: GROQ_API_KEY });
        const completion = await groq.chat.completions.create({
          model: GROQ_MODEL,
          messages: [
            { role: "system", content: buildSystemPrompt() },
            { role: "user", content: prompt },
          ],
          temperature: 0.3,
          max_tokens: 3500,
          response_format: { type: "json_object" },
        });
        rawText = completion.choices[0]?.message?.content || "";
      } catch (groqErr) {
        const msg =
          groqErr instanceof Error ? groqErr.message : String(groqErr);
        console.error("Groq error:", msg);
        return NextResponse.json(
          { error: `Groq API error: ${msg}` },
          { status: 502 },
        );
      }
    }
    // ── Ollama fallback (local) ───────────────────────────────────────────
    else {
      const requestBody = JSON.stringify({
        model: OLLAMA_MODEL,
        prompt,
        stream: true,
        options: { temperature: 0.3, num_predict: 4096 },
      });

      let result: { status: number; text: string };
      try {
        result = await ollamaStreamRequest(
          `${OLLAMA_URL}/api/generate`,
          requestBody,
        );
      } catch (connErr) {
        const msg =
          connErr instanceof Error ? connErr.message : String(connErr);
        console.error("Ollama connection error:", msg);
        return NextResponse.json(
          {
            error: `Ollama timed out or failed: ${msg}. For reliable results set GROQ_API_KEY in .env.local`,
          },
          { status: 502 },
        );
      }

      if (result.status !== 200) {
        console.error("Ollama error:", result.text);
        return NextResponse.json(
          {
            error: `Ollama returned ${result.status}. Is Ollama running? Run: ollama serve`,
          },
          { status: 502 },
        );
      }

      rawText = result.text;
    }

    // Extract JSON from the response (strip any accidental markdown fences)
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json(
        {
          error:
            "AI did not return valid JSON. Try again or use a more capable model.",
          raw: rawText,
        },
        { status: 422 },
      );
    }

    const resumeData = JSON.parse(jsonMatch[0]);

    // Post-process: restore protected names exactly, fixSpacing everything else
    const experience = (resumeData.experience || []).map(
      (e: Record<string, unknown>, i: number) => ({
        ...e,
        id: e.id || `exp_${i}`,
        company: restoreFromProtected(e.company, properNouns),
        title: fixSpacing(e.title),
        bullets: ((e.bullets as string[]) || []).map(fixSpacing),
      }),
    );

    // Deduplicate experience entries — same company+title (case-insensitive) → keep first, merge bullets
    const expSeen = new Map<string, (typeof experience)[0]>();
    for (const entry of experience) {
      const key = `${String(entry.company).toLowerCase()}|${String(entry.title).toLowerCase()}`;
      if (expSeen.has(key)) {
        // Merge bullets from duplicate into the original, drop dupes
        const existing = expSeen.get(key)!;
        const merged = [
          ...(existing.bullets as string[]),
          ...(entry.bullets as string[]),
        ];
        existing.bullets = [...new Set(merged)];
      } else {
        expSeen.set(key, entry);
      }
    }

    const withIds = {
      ...resumeData,
      name: fixSpacing(resumeData.name),
      location: fixSpacing(resumeData.location),
      experience: [...expSeen.values()],
      education: (resumeData.education || []).map(
        (e: Record<string, unknown>, i: number) => ({
          ...e,
          id: e.id || `edu_${i}`,
          institution: restoreFromProtected(e.institution, properNouns),
          degree: fixSpacing(e.degree),
          field: fixSpacing(e.field),
        }),
      ),
      certifications: (resumeData.certifications || []).map(
        (e: Record<string, unknown>, i: number) => ({
          ...e,
          id: e.id || `cert_${i}`,
          name: fixSpacing(e.name),
          issuer: restoreFromProtected(e.issuer, properNouns),
        }),
      ),
      skills: (resumeData.skills || []).map(fixSpacing),
    };

    return NextResponse.json({ resume: withIds });
  } catch (err) {
    console.error("tailor-cv error:", err);
    return NextResponse.json(
      { error: "Internal server error while tailoring CV." },
      { status: 500 },
    );
  }
}
