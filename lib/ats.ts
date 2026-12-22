import type { JobKeyword, ResumeData } from "./schema";

/*
 * ATS keyword-match score.
 *
 * Claude extracts the job's keywords once (during tailoring); the matching
 * itself is plain, deterministic text search so the "before" and "after"
 * numbers use exactly the same yardstick and update live while editing.
 *
 * This approximates how keyword-based ATS filters rank CVs. It is not a
 * prediction of any specific vendor's score.
 */

const WEIGHT = { required: 2, preferred: 1 } as const;

export interface KeywordHit {
  keyword: JobKeyword;
  found: boolean;
  /** Appears in the headline or profile summary. */
  inTop: boolean;
  /** Appears in the most recent role (first experience entry). */
  inRecent: boolean;
}

export interface AtsScore {
  /** 0–100, weighted share of keywords found anywhere. */
  score: number;
  /**
   * 0–100, how prominently the keywords sit: half credit for the headline or
   * profile, half for the most recent role. A keyword found only in a skills
   * list or an older role scores 0 here. Recruiters and many ATS rankers weigh
   * these places more than a skills list.
   */
  placement: number;
  hits: KeywordHit[];
  requiredFound: number;
  requiredTotal: number;
}

/** All visible text of the CV, lower-cased, one string. */
export function resumeText(r: ResumeData): string {
  const parts: string[] = [
    r.headline,
    r.summary,
    ...r.skillGroups.flatMap((g) => [g.label, ...g.items]),
    ...r.experience.flatMap((e) => [
      e.title,
      e.company,
      ...e.bullets,
      ...e.subsections.flatMap((s) => [s.title, ...s.bullets]),
    ]),
    ...r.education.flatMap((e) => [e.degree, e.field, e.institution, ...e.details]),
    ...r.certifications.flatMap((c) => [c.name, c.issuer]),
    ...r.extraSections.flatMap((s) => [
      s.title,
      ...s.entries.flatMap((e) => [e.heading, e.subheading, ...e.bullets]),
    ]),
  ];
  return " " + parts.join(" \n ").toLowerCase() + " ";
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Whole-term match: "Go" must not match "good", but "C++", "C#", ".NET" and
 * "Node.js" must work. Whitespace, hyphens and slashes inside a term are
 * interchangeable ("CI/CD" ~ "CI CD", "front-end" ~ "front end").
 */
function termPattern(term: string): RegExp | null {
  const t = term.trim().toLowerCase();
  if (!t) return null;
  const body = t
    .split(/[\s\-/]+/)
    .filter(Boolean)
    .map(escapeRegExp)
    .join("[\\s\\-/]*");
  return new RegExp(`(?<![a-z0-9])${body}(?![a-z0-9+#])`, "i");
}

const patternCache = new Map<string, RegExp | null>();
function matches(text: string, term: string): boolean {
  let re = patternCache.get(term);
  if (re === undefined) {
    re = termPattern(term);
    patternCache.set(term, re);
  }
  return re !== null && re.test(text);
}

function zoneText(parts: string[]): string {
  return " " + parts.join(" \n ").toLowerCase() + " ";
}

export function scoreResume(resume: ResumeData, keywords: JobKeyword[]): AtsScore {
  const text = resumeText(resume);
  const top = zoneText([resume.headline, resume.summary]);
  const recentRole = resume.experience[0];
  const recent = recentRole
    ? zoneText([
        recentRole.title,
        ...recentRole.bullets,
        ...recentRole.subsections.flatMap((s) => [s.title, ...s.bullets]),
      ])
    : "";
  let total = 0;
  let got = 0;
  let placed = 0;
  let requiredFound = 0;
  let requiredTotal = 0;

  const hits = keywords
    .filter((k) => k.term.trim())
    .map((keyword) => {
      const terms = [keyword.term, ...keyword.aliases];
      const found = terms.some((t) => matches(text, t));
      const inTop = found && terms.some((t) => matches(top, t));
      const inRecent = found && recent !== "" && terms.some((t) => matches(recent, t));
      const w = WEIGHT[keyword.importance];
      total += w;
      if (found) got += w;
      placed += w * ((inTop ? 0.5 : 0) + (inRecent ? 0.5 : 0));
      if (keyword.importance === "required") {
        requiredTotal++;
        if (found) requiredFound++;
      }
      return { keyword, found, inTop, inRecent };
    });

  return {
    score: total ? Math.round((got / total) * 100) : 0,
    placement: total ? Math.round((placed / total) * 100) : 0,
    hits,
    requiredFound,
    requiredTotal,
  };
}

export function scoreTone(score: number): "good" | "ok" | "low" {
  return score >= 75 ? "good" : score >= 50 ? "ok" : "low";
}
