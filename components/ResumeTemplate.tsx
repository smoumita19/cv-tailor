import type { CSSProperties, ReactNode } from "react";
import type { ResumeData, ResumeStyle, SectionRef } from "@/lib/types";
import { resolveSections } from "@/lib/style";

/*
 * One configurable template driven by a ResumeStyle (detected from the
 * original CV, or a built-in preset).
 *
 * ATS-safety rules this component keeps:
 * - every word is real, selectable text in reading order (no images, no
 *   canvas, no text hidden via colour/size/position);
 * - headings are actual heading text, contact details are plain text;
 * - two-column layouts are a simple grid, so text still extracts per column.
 */

const FONTS = {
  serif: "Georgia, 'Times New Roman', Times, serif",
  sans: "Helvetica, Arial, sans-serif",
  mono: "'Courier New', Courier, monospace",
} as const;

const DENSITY = { compact: 0.7, normal: 1, relaxed: 1.3 } as const;

/** A4 at 96 dpi. */
const PAGE_WIDTH = 794;

interface Props {
  resume: ResumeData;
  style: ResumeStyle;
  id?: string;
}

export default function ResumeTemplate({ resume, style, id }: Props) {
  const ctx = makeContext(style);
  const sections = resolveSections(resume, style);
  const twoCol = style.layout === "two-column";
  const main = twoCol ? sections.filter((s) => !s.inSidebar) : sections;
  const side = twoCol ? sections.filter((s) => s.inSidebar) : [];

  const narrowCtx = { ...ctx, narrow: true };
  const renderList = (list: SectionRef[], c: Ctx = ctx) =>
    list.map((ref) => (
      <Section key={ref.key} heading={ref.heading} ctx={c}>
        <SectionBody sectionKey={ref.key} resume={resume} ctx={c} />
      </Section>
    ));

  const sidebarCol = (
    <aside
      style={{
        background: style.sidebarBackground || "transparent",
        padding: `${ctx.gap(18)}px ${ctx.gap(20)}px`,
      }}
    >
      {renderList(side, narrowCtx)}
    </aside>
  );

  return (
    <div
      id={id}
      data-resume-root=""
      style={{
        width: PAGE_WIDTH,
        minHeight: 1123,
        background: "#ffffff",
        color: style.textColor,
        fontFamily: FONTS[style.bodyFont],
        fontSize: `${style.baseFontSizePt}pt`,
        lineHeight: 1.4,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Header resume={resume} ctx={ctx} />

      {twoCol && side.length > 0 ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              style.sidebarSide === "left"
                ? `${style.sidebarWidthPercent}% 1fr`
                : `1fr ${style.sidebarWidthPercent}%`,
            alignItems: "stretch",
            flex: 1,
          }}
        >
          {style.sidebarSide === "left" && sidebarCol}
          <main style={{ padding: `${ctx.gap(18)}px ${ctx.gap(28)}px` }}>
            {renderList(main)}
          </main>
          {style.sidebarSide === "right" && sidebarCol}
        </div>
      ) : (
        <main style={{ padding: `${ctx.gap(16)}px 48px ${ctx.gap(28)}px` }}>
          {renderList(sections)}
        </main>
      )}
    </div>
  );
}

// ── Context ────────────────────────────────────────────────────────────────

type Ctx = ReturnType<typeof makeContext>;

function makeContext(style: ResumeStyle) {
  const d = DENSITY[style.density];
  const pt = (scale: number) => `${(style.baseFontSizePt * scale).toFixed(2)}pt`;
  return {
    style,
    gap: (px: number) => Math.round(px * d),
    pt,
    headingFont: FONTS[style.headingFont],
    muted: { color: style.textColor, opacity: 0.72 } as CSSProperties,
    tint: `${style.accentColor}1a`,
    /** Rendering inside a narrow sidebar column. */
    narrow: false,
  };
}

/** Relative luminance of a #rrggbb colour (0 = black, 1 = white). */
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/**
 * Header band fill: the detected colour, else the accent if the name stays
 * readable on it, else a light tint. Guarantees the name never vanishes.
 */
function bandColor(style: ResumeStyle): string {
  const candidates = [style.headerBandColor, style.accentColor, "#f0f1f3"].filter(Boolean);
  return candidates.find((c) => contrast(c, style.headerTextColor) >= 3) ?? "#f0f1f3";
}

const NAME_WEIGHT = { light: 300, regular: 400, bold: 700 } as const;

// ── Header ─────────────────────────────────────────────────────────────────

function Header({ resume, ctx }: { resume: ResumeData; ctx: Ctx }) {
  const { style } = ctx;
  const band = style.headerBackground === "band";
  const contacts = [
    resume.email,
    resume.phone,
    resume.location,
    resume.linkedin,
    resume.website,
  ].filter(Boolean);

  const nameEl = (
    <h1
      style={{
        margin: 0,
        fontFamily: ctx.headingFont,
        fontSize: `${style.nameSizePt}pt`,
        lineHeight: 1.15,
        fontWeight: NAME_WEIGHT[style.nameWeight],
        letterSpacing: style.nameUppercase
          ? style.nameWeight === "light"
            ? "0.08em"
            : "0.04em"
          : undefined,
        textTransform: style.nameUppercase ? "uppercase" : undefined,
        color: style.headerTextColor,
      }}
    >
      {resume.name}
    </h1>
  );

  const headlineEl = resume.headline && (
    <div
      style={{
        marginTop: style.headlineUppercase ? 6 : 2,
        fontSize: ctx.pt(style.headlineUppercase ? 1.05 : 1.15),
        letterSpacing: style.headlineUppercase ? "0.08em" : undefined,
        textTransform: style.headlineUppercase ? "uppercase" : undefined,
        color: style.headlineColor,
      }}
    >
      {resume.headline}
    </div>
  );

  const contactColor: CSSProperties = band
    ? { color: style.headerTextColor, opacity: 0.85 }
    : ctx.muted;

  const split = style.headerAlignment === "split";
  const contactEl = contacts.length > 0 && (
    <div
      style={{
        fontSize: ctx.pt(0.9),
        ...contactColor,
        ...(split
          ? { textAlign: "right" as const, lineHeight: 1.5 }
          : { marginTop: ctx.gap(6) }),
      }}
    >
      {split
        ? contacts.map((c) => <div key={c}>{c}</div>)
        : contacts.join("  |  ")}
    </div>
  );

  return (
    <header
      style={{
        background: band ? bandColor(style) : undefined,
        padding: `${ctx.gap(band ? 24 : 32)}px 48px ${ctx.gap(band ? 18 : 8)}px`,
        textAlign: style.headerAlignment === "center" ? "center" : "left",
        ...(split
          ? {
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: 24,
            }
          : {}),
        ...(!band && split
          ? {
              borderBottom: `2px solid ${style.accentColor}`,
              paddingBottom: ctx.gap(10),
              margin: "0 48px",
              paddingLeft: 0,
              paddingRight: 0,
            }
          : {}),
      }}
    >
      <div>
        {nameEl}
        {headlineEl}
      </div>
      {contactEl}
    </header>
  );
}

// ── Section chrome ─────────────────────────────────────────────────────────

function Section({
  heading,
  ctx,
  children,
}: {
  heading: string;
  ctx: Ctx;
  children: ReactNode;
}) {
  const { style } = ctx;
  const base: CSSProperties = {
    margin: `0 0 ${ctx.gap(7)}px`,
    fontFamily: ctx.headingFont,
    fontSize: `${style.sectionHeadingSizePt}pt`,
    fontWeight: 700,
    letterSpacing: style.sectionHeadingUppercase ? "0.03em" : undefined,
    textTransform: style.sectionHeadingUppercase ? "uppercase" : undefined,
    color: style.accentColor,
  };

  const variants: Record<ResumeStyle["sectionHeadingStyle"], CSSProperties> = {
    underline: { textDecoration: "underline", textUnderlineOffset: 3 },
    "rule-below": {
      borderBottom: `1px solid ${style.accentColor}`,
      paddingBottom: 3,
    },
    band: {
      background: ctx.tint,
      padding: "3px 8px",
      borderLeft: `3px solid ${style.accentColor}`,
    },
    "left-bar": { borderLeft: `3px solid ${style.accentColor}`, paddingLeft: 8 },
    plain: {},
  };

  return (
    // Sidebar sections are short lists: keep each on one page. Elsewhere, at
    // least never leave a heading alone at the bottom of a page.
    <section style={{ marginBottom: ctx.gap(16), breakInside: ctx.narrow ? "avoid" : undefined }}>
      <h2 style={{ ...base, ...variants[style.sectionHeadingStyle], breakAfter: "avoid" }}>
        {heading}
      </h2>
      {children}
    </section>
  );
}

// ── Section bodies ─────────────────────────────────────────────────────────

function SectionBody({
  sectionKey,
  resume,
  ctx,
}: {
  sectionKey: string;
  resume: ResumeData;
  ctx: Ctx;
}) {
  switch (sectionKey) {
    case "summary":
      return <p style={{ margin: 0, lineHeight: 1.55 }}>{resume.summary}</p>;

    case "skills":
      return <Skills resume={resume} ctx={ctx} />;

    case "experience":
      return (
        <>
          {resume.experience.map((e) => {
            const companyFirst = ctx.style.entryOrder === "company-first";
            const company = [e.company, e.location].filter(Boolean).join(", ");
            return (
              <Entry
                key={e.id}
                ctx={ctx}
                title={companyFirst ? company : e.title}
                subtitle={companyFirst ? e.title : company}
                date={[e.startDate, e.endDate].filter(Boolean).join(" – ")}
                bullets={e.bullets}
                prominent={companyFirst}
              >
                {e.subsections.map((sub) => (
                  <div key={sub.id} style={{ marginTop: ctx.gap(6), breakInside: "avoid" }}>
                    {sub.title && (
                      <div
                        style={{
                          fontWeight: 700,
                          background: ctx.tint,
                          padding: "2px 6px",
                          marginBottom: ctx.gap(4),
                        }}
                      >
                        {sub.title}
                      </div>
                    )}
                    <Bullets items={sub.bullets} ctx={ctx} />
                  </div>
                ))}
              </Entry>
            );
          })}
        </>
      );

    case "education":
      return (
        <>
          {resume.education.map((e) => (
            <Entry
              key={e.id}
              ctx={ctx}
              title={[e.degree, e.field].filter(Boolean).join(", ")}
              subtitle={[e.institution, e.location].filter(Boolean).join(", ")}
              date={e.graduationDate}
              bullets={[...(e.gpa ? [`GPA: ${e.gpa}`] : []), ...e.details]}
            />
          ))}
        </>
      );

    case "certifications":
      return (
        <>
          {resume.certifications.map((c) => (
            <Entry
              key={c.id}
              ctx={ctx}
              title={c.name}
              subtitle={c.issuer}
              date={c.date}
              bullets={[]}
            />
          ))}
        </>
      );

    default: {
      const section = resume.extraSections.find(
        (s) => `extra:${s.id}` === sectionKey,
      );
      if (!section) return null;
      return (
        <>
          {section.entries.map((e) => (
            <Entry
              key={e.id}
              ctx={ctx}
              title={e.heading}
              subtitle={e.subheading}
              date={e.date}
              bullets={e.bullets}
            />
          ))}
        </>
      );
    }
  }
}

function Skills({ resume, ctx }: { resume: ResumeData; ctx: Ctx }) {
  const groups = resume.skillGroups
    .map((g) => ({ ...g, items: g.items.filter(Boolean) }))
    .filter((g) => g.items.length > 0);
  // One skill per line in a narrow sidebar runs to several pages for a
  // typical skills list; show each labelled group as a comma list instead.
  const display =
    ctx.narrow && ctx.style.skillsDisplay === "list" && groups.some((g) => g.label)
      ? "stacked"
      : ctx.style.skillsDisplay;

  return (
    <div style={{ display: "grid", gap: ctx.gap(5) }}>
      {groups.map((g) => {
        const label = g.label && (
          <span style={{ fontWeight: 700 }}>
            {g.label}
            {display === "inline" ? ": " : ""}
          </span>
        );

        if (display === "chips") {
          return (
            <div key={g.id}>
              {label && <div style={{ marginBottom: 3 }}>{label}</div>}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                {g.items.map((s, i) => (
                  <span
                    key={i}
                    style={{
                      background: ctx.tint,
                      color: ctx.style.accentColor,
                      borderRadius: 3,
                      padding: "1px 7px",
                      fontSize: ctx.pt(0.92),
                      fontWeight: 600,
                    }}
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          );
        }

        if (display === "list") {
          return (
            <div key={g.id}>
              {label && <div style={{ marginBottom: 2 }}>{label}</div>}
              <Bullets items={g.items} ctx={ctx} />
            </div>
          );
        }

        if (display === "stacked") {
          return (
            <div key={g.id} style={{ lineHeight: 1.45 }}>
              {label && <div>{label}</div>}
              <div>{g.items.join(", ")}</div>
            </div>
          );
        }

        return (
          <div key={g.id} style={{ lineHeight: 1.5 }}>
            {label}
            {g.items.join(", ")}
          </div>
        );
      })}
    </div>
  );
}

function Entry({
  ctx,
  title,
  subtitle,
  date,
  bullets,
  prominent = false,
  children,
}: {
  ctx: Ctx;
  title: string;
  subtitle: string;
  date: string;
  bullets: string[];
  /** Larger main line, e.g. a company name shown before the job title. */
  prominent?: boolean;
  children?: ReactNode;
}) {
  const { style } = ctx;
  const items = bullets.filter(Boolean);

  // A bare line such as "English, Hindi, Tamil" reads as plain text, not a heading.
  if (!subtitle && !date && items.length === 0 && !children) {
    return <div style={{ marginBottom: ctx.gap(4) }}>{title}</div>;
  }

  // Narrow sidebar: put everything on its own line, dates muted underneath.
  if (ctx.narrow) {
    return (
      <div style={{ marginBottom: ctx.gap(8), breakInside: "avoid" }}>
        <div style={{ fontWeight: 700 }}>{title}</div>
        {subtitle && <div style={ctx.muted}>{subtitle}</div>}
        {date && <div style={ctx.muted}>{date}</div>}
        {items.length > 0 && (
          <div style={{ marginTop: ctx.gap(3) }}>
            <Bullets items={items} ctx={ctx} />
          </div>
        )}
        {children}
      </div>
    );
  }

  const inlineDate = style.dateAlignment === "inline";
  const inlineEntry = style.entryLayout === "inline";
  const sep = style.entrySeparator === "," ? ", " : ` ${style.entrySeparator} `;
  // Long entries (with project groups) may break across pages; short ones stay together.
  const avoidBreak = !children || (Array.isArray(children) && children.length === 0);

  return (
    <div style={{ marginBottom: ctx.gap(10), breakInside: avoidBreak ? "avoid" : "auto" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          gap: 12,
        }}
      >
        <span>
          <span style={{ fontWeight: 700, fontSize: prominent ? ctx.pt(1.2) : undefined }}>
            {title}
          </span>
          {inlineEntry && subtitle && (
            <span style={prominent ? ctx.muted : undefined}>
              {title ? sep : ""}
              {subtitle}
            </span>
          )}
          {inlineDate && date && <span style={ctx.muted}> ({date})</span>}
        </span>
        {!inlineDate && date && (
          <span style={{ whiteSpace: "nowrap", fontSize: ctx.pt(0.95) }}>
            {date}
          </span>
        )}
      </div>
      {!inlineEntry && subtitle && (
        <div style={{ color: style.accentColor, fontWeight: 600 }}>{subtitle}</div>
      )}
      {items.length > 0 && (
        <div style={{ marginTop: ctx.gap(4) }}>
          <Bullets items={items} ctx={ctx} />
        </div>
      )}
      {children}
    </div>
  );
}

/** "API Design: Built ..." → bold "API Design:" when the style asks for it. */
function BulletText({ text, ctx }: { text: string; ctx: Ctx }) {
  const m = ctx.style.boldBulletLabels ? /^([^:]{2,80}):\s+([\s\S]+)$/.exec(text) : null;
  if (!m) return <>{text}</>;
  return (
    <>
      <strong>{m[1]}:</strong> {m[2]}
    </>
  );
}

function Bullets({ items, ctx }: { items: string[]; ctx: Ctx }) {
  const list = items.filter(Boolean);
  if (list.length === 0) return null;
  // Sidebars list items plainly (skills, competencies), as most designs do.
  const char = ctx.narrow ? "none" : ctx.style.bulletChar;
  return (
    <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {list.map((b, i) => (
        <li
          key={i}
          style={{
            display: "flex",
            gap: 6,
            marginBottom: ctx.gap(2),
            lineHeight: 1.45,
          }}
        >
          {char !== "none" && (
            <span style={{ color: ctx.style.accentColor, flexShrink: 0 }}>
              {char}
            </span>
          )}
          <span>
            <BulletText text={b} ctx={ctx} />
          </span>
        </li>
      ))}
    </ul>
  );
}
