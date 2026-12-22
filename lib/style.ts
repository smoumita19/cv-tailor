import type { ResumeData, ResumeStyle, SectionRef } from "./schema";

/*
 * Helpers that turn a (possibly imperfect) style description into something
 * safe to render, plus the built-in alternative templates.
 */

const HEX = /^#[0-9a-f]{6}$/i;

function hex(value: string, fallback: string): string {
  return HEX.test(value.trim()) ? value.trim() : fallback;
}

function clamp(n: number, min: number, max: number, fallback: number) {
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

const DEFAULT_HEADINGS: Record<string, string> = {
  summary: "Professional Summary",
  skills: "Skills",
  experience: "Experience",
  education: "Education",
  certifications: "Certifications",
};

/** True if the resume has content for this section key. */
function hasContent(resume: ResumeData, key: string): boolean {
  switch (key) {
    case "summary":
      return resume.summary.trim() !== "";
    case "skills":
      return resume.skillGroups.some((g) => g.items.some(Boolean));
    case "experience":
      return resume.experience.length > 0;
    case "education":
      return resume.education.length > 0;
    case "certifications":
      return resume.certifications.length > 0;
    default:
      if (key.startsWith("extra:")) {
        const id = key.slice("extra:".length);
        return resume.extraSections.some(
          (s) => s.id === id && s.entries.length > 0,
        );
      }
      return false;
  }
}

/**
 * The sections to render, in order: the style's order first (dropping
 * references to sections that no longer exist), then any section with content
 * that the style didn't mention (e.g. one added in the Edit step).
 */
export function resolveSections(
  resume: ResumeData,
  style: ResumeStyle,
): SectionRef[] {
  const seen = new Set<string>();
  const result: SectionRef[] = [];

  for (const ref of style.sections) {
    if (seen.has(ref.key) || !hasContent(resume, ref.key)) continue;
    seen.add(ref.key);
    result.push(ref);
  }

  const allKeys = [
    "summary",
    "skills",
    "experience",
    "education",
    "certifications",
    ...resume.extraSections.map((s) => `extra:${s.id}`),
  ];
  for (const key of allKeys) {
    if (seen.has(key) || !hasContent(resume, key)) continue;
    seen.add(key);
    const extra = key.startsWith("extra:")
      ? resume.extraSections.find((s) => `extra:${s.id}` === key)
      : undefined;
    result.push({
      key,
      heading: extra?.title || DEFAULT_HEADINGS[key] || key,
      inSidebar: false,
    });
  }
  return result;
}

/** Clamp numbers and validate colours so a bad parse can't break the page. */
export function sanitizeStyle(style: ResumeStyle): ResumeStyle {
  return {
    ...style,
    sidebarWidthPercent: clamp(style.sidebarWidthPercent, 22, 42, 32),
    sidebarBackground: style.sidebarBackground.trim()
      ? hex(style.sidebarBackground, "")
      : "",
    baseFontSizePt: clamp(style.baseFontSizePt, 8.5, 12, 10),
    accentColor: hex(style.accentColor, "#1b3a6b"),
    headerBandColor: style.headerBandColor?.trim() ? hex(style.headerBandColor, "") : "",
    textColor: hex(style.textColor, "#1a1a1a"),
    headerTextColor: hex(style.headerTextColor, "#1a1a1a"),
    headlineColor: hex(style.headlineColor, hex(style.accentColor, "#1b3a6b")),
    nameSizePt: clamp(style.nameSizePt, 14, 40, 24),
    sectionHeadingSizePt: clamp(style.sectionHeadingSizePt, 9, 18, 12),
  };
}

// ── Built-in templates ─────────────────────────────────────────────────────

type Preset = Omit<ResumeStyle, "sections">;

export const PRESETS: Record<string, { label: string; style: Preset }> = {
  classic: {
    label: "Classic",
    style: {
      layout: "single-column",
      sidebarSide: "left",
      sidebarWidthPercent: 32,
      sidebarBackground: "",
      headerAlignment: "center",
      headerBackground: "none",
      nameUppercase: true,
      headingFont: "serif",
      bodyFont: "serif",
      baseFontSizePt: 10.5,
      accentColor: "#1a1a1a",
      textColor: "#1a1a1a",
      headerTextColor: "#1a1a1a",
      headlineColor: "#1a1a1a",
      nameSizePt: 24,
      sectionHeadingSizePt: 12,
      sectionHeadingStyle: "rule-below",
      sectionHeadingUppercase: true,
      dateAlignment: "right",
      entryLayout: "inline",
      bulletChar: "•",
      skillsDisplay: "inline",
      density: "normal",
      headerBandColor: "",
      nameWeight: "bold",
      headlineUppercase: false,
      entryOrder: "title-first",
      entrySeparator: "—",
      boldBulletLabels: false,
    },
  },
  navy: {
    label: "Navy band",
    style: {
      layout: "single-column",
      sidebarSide: "left",
      sidebarWidthPercent: 32,
      sidebarBackground: "",
      headerAlignment: "left",
      headerBackground: "band",
      nameUppercase: true,
      headingFont: "sans",
      bodyFont: "serif",
      baseFontSizePt: 10,
      accentColor: "#1b3a6b",
      textColor: "#1a1a1a",
      headerTextColor: "#ffffff",
      headlineColor: "#ffffff",
      nameSizePt: 24,
      sectionHeadingSizePt: 12,
      sectionHeadingStyle: "band",
      sectionHeadingUppercase: true,
      dateAlignment: "right",
      entryLayout: "stacked",
      bulletChar: "•",
      skillsDisplay: "chips",
      density: "normal",
      headerBandColor: "#1b3a6b",
      nameWeight: "bold",
      headlineUppercase: false,
      entryOrder: "title-first",
      entrySeparator: "—",
      boldBulletLabels: false,
    },
  },
  modern: {
    label: "Modern sidebar",
    style: {
      layout: "two-column",
      sidebarSide: "left",
      sidebarWidthPercent: 32,
      sidebarBackground: "#f1f5f9",
      headerAlignment: "left",
      headerBackground: "none",
      nameUppercase: false,
      headingFont: "sans",
      bodyFont: "sans",
      baseFontSizePt: 9.5,
      accentColor: "#0f766e",
      textColor: "#1f2937",
      headerTextColor: "#0f766e",
      headlineColor: "#0f766e",
      nameSizePt: 24,
      sectionHeadingSizePt: 12,
      sectionHeadingStyle: "left-bar",
      sectionHeadingUppercase: true,
      dateAlignment: "right",
      entryLayout: "stacked",
      bulletChar: "▪",
      skillsDisplay: "stacked",
      density: "normal",
      headerBandColor: "",
      nameWeight: "bold",
      headlineUppercase: false,
      entryOrder: "title-first",
      entrySeparator: "—",
      boldBulletLabels: false,
    },
  },
  compact: {
    label: "Compact",
    style: {
      layout: "single-column",
      sidebarSide: "left",
      sidebarWidthPercent: 32,
      sidebarBackground: "",
      headerAlignment: "split",
      headerBackground: "none",
      nameUppercase: false,
      headingFont: "sans",
      bodyFont: "sans",
      baseFontSizePt: 9.5,
      accentColor: "#374151",
      textColor: "#111827",
      headerTextColor: "#111827",
      headlineColor: "#374151",
      nameSizePt: 20,
      sectionHeadingSizePt: 11,
      sectionHeadingStyle: "underline",
      sectionHeadingUppercase: true,
      dateAlignment: "right",
      entryLayout: "inline",
      bulletChar: "–",
      skillsDisplay: "inline",
      density: "compact",
      headerBandColor: "",
      nameWeight: "bold",
      headlineUppercase: false,
      entryOrder: "title-first",
      entrySeparator: "—",
      boldBulletLabels: false,
    },
  },
};

const SIDEBAR_KEYS = new Set(["skills", "education", "certifications"]);

/**
 * Apply a preset while keeping the original CV's section order and headings.
 * For two-column presets, short sections move to the sidebar.
 */
export function applyPreset(original: ResumeStyle, presetId: string): ResumeStyle {
  const preset = PRESETS[presetId];
  if (!preset) return original;
  const twoCol = preset.style.layout === "two-column";
  return {
    ...preset.style,
    // A property of the content, not the template: keep it.
    boldBulletLabels: original.boldBulletLabels,
    sections: original.sections.map((s) => ({
      ...s,
      inSidebar: twoCol && (SIDEBAR_KEYS.has(s.key) || isShortExtra(s.heading)),
    })),
  };
}

function isShortExtra(heading: string) {
  return /language|interest|hobb|award|tool/i.test(heading);
}
