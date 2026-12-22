import type { ResumeData } from "./schema";

export function generateId(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Make every id non-empty and unique. React keys and the Edit step rely on
 * this, and model output can't be trusted to guarantee it.
 */
export function ensureUniqueIds(resume: ResumeData): ResumeData {
  const used = new Set<string>();
  const fix = (id: string, prefix: string) => {
    let next = id.trim() || generateId(prefix);
    while (used.has(next)) next = generateId(prefix);
    used.add(next);
    return next;
  };

  return {
    ...resume,
    skillGroups: resume.skillGroups.map((g) => ({ ...g, id: fix(g.id, "sg") })),
    experience: resume.experience.map((e) => ({
      ...e,
      id: fix(e.id, "exp"),
      subsections: (e.subsections ?? []).map((s) => ({ ...s, id: fix(s.id, "sub") })),
    })),
    education: resume.education.map((e) => ({ ...e, id: fix(e.id, "edu") })),
    certifications: resume.certifications.map((c) => ({
      ...c,
      id: fix(c.id, "cert"),
    })),
    extraSections: resume.extraSections.map((s) => ({
      ...s,
      id: fix(s.id, "x"),
      entries: s.entries.map((e) => ({ ...e, id: fix(e.id, "xe") })),
    })),
  };
}

/** Safe filename stem from the candidate's name. */
export function fileStem(resume: ResumeData): string {
  return (
    (resume.name || "resume")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "") || "resume"
  );
}
