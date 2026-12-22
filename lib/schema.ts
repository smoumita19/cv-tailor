import { z } from "zod";

/*
 * Single source of truth for the shapes exchanged with Claude and the UI.
 *
 * Everything is required (empty string / empty array when absent) because the
 * same schemas are sent to the Claude CLI as `--json-schema`, and structured
 * output works best with fully-required, closed objects.
 */

// ── Resume content ─────────────────────────────────────────────────────────

export const SkillGroupSchema = z.object({
  id: z.string(),
  /** e.g. "Languages". Empty string when the CV lists skills without groups. */
  label: z.string(),
  items: z.array(z.string()),
});

/** A titled group of bullets inside one role, e.g. a project or client. */
export const SubsectionSchema = z.object({
  id: z.string(),
  /** Title exactly as printed, e.g. "Attano — AI-Driven Wellbeing Platform (Norway)". */
  title: z.string(),
  bullets: z.array(z.string()),
});

export const ExperienceSchema = z.object({
  id: z.string(),
  company: z.string(),
  title: z.string(),
  location: z.string(),
  startDate: z.string(),
  endDate: z.string(),
  /** Bullets directly under the role (not inside a subsection). */
  bullets: z.array(z.string()),
  /** Project/client groups within the role, in order. Empty if none. */
  subsections: z.array(SubsectionSchema).default([]),
});

export const EducationSchema = z.object({
  id: z.string(),
  institution: z.string(),
  degree: z.string(),
  field: z.string(),
  location: z.string(),
  graduationDate: z.string(),
  gpa: z.string(),
  details: z.array(z.string()),
});

export const CertificationSchema = z.object({
  id: z.string(),
  name: z.string(),
  issuer: z.string(),
  date: z.string(),
});

/** Generic entry for sections that don't fit the fixed ones (projects, awards, languages...). */
export const ExtraEntrySchema = z.object({
  id: z.string(),
  heading: z.string(),
  subheading: z.string(),
  date: z.string(),
  bullets: z.array(z.string()),
});

export const ExtraSectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  entries: z.array(ExtraEntrySchema),
});

export const ResumeSchema = z.object({
  name: z.string(),
  /** Title line under the name, e.g. "Backend Engineer". */
  headline: z.string(),
  email: z.string(),
  phone: z.string(),
  location: z.string(),
  linkedin: z.string(),
  website: z.string(),
  summary: z.string(),
  skillGroups: z.array(SkillGroupSchema),
  experience: z.array(ExperienceSchema),
  education: z.array(EducationSchema),
  certifications: z.array(CertificationSchema),
  extraSections: z.array(ExtraSectionSchema),
});

// ── Visual style of the original CV ────────────────────────────────────────

export const FIXED_SECTION_KEYS = [
  "summary",
  "skills",
  "experience",
  "education",
  "certifications",
] as const;

export const SectionRefSchema = z.object({
  /** One of FIXED_SECTION_KEYS, or "extra:<extraSection id>". */
  key: z.string(),
  /** Heading text exactly as the original CV shows it, e.g. "WORK HISTORY". */
  heading: z.string(),
  /** Two-column layouts only: does this section sit in the sidebar? */
  inSidebar: z.boolean(),
});

export const StyleSchema = z.object({
  layout: z.enum(["single-column", "two-column"]),
  sidebarSide: z.enum(["left", "right"]),
  /** Sidebar width as a percentage of the page (two-column only). */
  sidebarWidthPercent: z.number(),
  sidebarBackground: z.string(),
  headerAlignment: z.enum(["left", "center", "split"]),
  headerBackground: z.enum(["none", "band"]),
  /** Fill colour of the header band ("" = light tint of the accent). */
  headerBandColor: z.string().default(""),
  nameUppercase: z.boolean(),
  nameWeight: z.enum(["light", "regular", "bold"]).default("bold"),
  headlineUppercase: z.boolean().default(false),
  headingFont: z.enum(["serif", "sans", "mono"]),
  bodyFont: z.enum(["serif", "sans", "mono"]),
  /** Body text size in points. */
  baseFontSizePt: z.number(),
  accentColor: z.string(),
  textColor: z.string(),
  headerTextColor: z.string(),
  /** Colour of the headline line under the name. */
  headlineColor: z.string(),
  /** Name size in points. */
  nameSizePt: z.number(),
  /** Section heading size in points. */
  sectionHeadingSizePt: z.number(),
  sectionHeadingStyle: z.enum([
    "underline",
    "rule-below",
    "band",
    "left-bar",
    "plain",
  ]),
  sectionHeadingUppercase: z.boolean(),
  dateAlignment: z.enum(["right", "inline"]),
  /** "inline": "Title — Company" on one line. "stacked": company on its own line. */
  entryLayout: z.enum(["inline", "stacked"]),
  /** Which comes first on an entry's main line: job title or company. */
  entryOrder: z.enum(["title-first", "company-first"]).default("title-first"),
  /** Separator between title and company on an inline entry line. */
  entrySeparator: z.enum(["—", "|", ","]).default("—"),
  /** Bullets that start with "Label:" show the label in bold. */
  boldBulletLabels: z.boolean().default(false),
  bulletChar: z.enum(["•", "–", "▪", "›", "none"]),
  /** inline: "Label: a, b". stacked: label on its own line, then "a, b". */
  skillsDisplay: z.enum(["inline", "stacked", "list", "chips"]),
  density: z.enum(["compact", "normal", "relaxed"]),
  /** Section order and original headings. */
  sections: z.array(SectionRefSchema),
});

// ── Claude responses ───────────────────────────────────────────────────────

export const ParseResultSchema = z.object({
  resume: ResumeSchema,
  style: StyleSchema,
});

export const ChangeSchema = z.object({
  section: z.string(),
  description: z.string(),
});

/**
 * A term an ATS would look for, taken from the job description. Used to score
 * keyword coverage of the original and tailored CV with the same yardstick.
 */
export const JobKeywordSchema = z.object({
  /** Canonical form as the job writes it, e.g. "Kubernetes". */
  term: z.string(),
  /** Other spellings that count as the same thing, e.g. ["k8s"]. */
  aliases: z.array(z.string()),
  importance: z.enum(["required", "preferred"]),
});

export const JobInfoSchema = z.object({
  title: z.string(),
  company: z.string(),
});

export const TailorResultSchema = z.object({
  job: JobInfoSchema,
  keywords: z.array(JobKeywordSchema),
  resume: ResumeSchema,
  /** Human-readable list of what was changed and why. */
  changes: z.array(ChangeSchema),
  /** Things the user could add themselves (e.g. a missing metric). Never auto-applied. */
  suggestions: z.array(z.string()),
});

export type Subsection = z.infer<typeof SubsectionSchema>;
export type SkillGroup = z.infer<typeof SkillGroupSchema>;
export type ExperienceEntry = z.infer<typeof ExperienceSchema>;
export type EducationEntry = z.infer<typeof EducationSchema>;
export type CertificationEntry = z.infer<typeof CertificationSchema>;
export type ExtraEntry = z.infer<typeof ExtraEntrySchema>;
export type ExtraSection = z.infer<typeof ExtraSectionSchema>;
export type ResumeData = z.infer<typeof ResumeSchema>;
export type SectionRef = z.infer<typeof SectionRefSchema>;
export type ResumeStyle = z.infer<typeof StyleSchema>;
export type ParseResult = z.infer<typeof ParseResultSchema>;
export type Change = z.infer<typeof ChangeSchema>;
export type JobKeyword = z.infer<typeof JobKeywordSchema>;
export type JobInfo = z.infer<typeof JobInfoSchema>;
export type TailorResult = z.infer<typeof TailorResultSchema>;
