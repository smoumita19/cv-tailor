import type { ResumeData, ResumeStyle } from "./schema";
import { resolveSections } from "./style";

/** Plain-text version of the CV, in the same section order and headings. */
export function resumeToText(resume: ResumeData, style: ResumeStyle): string {
  const out: string[] = [];
  const push = (...lines: string[]) => out.push(...lines);
  const join = (parts: string[], sep: string) => parts.filter(Boolean).join(sep);

  push(resume.name.toUpperCase());
  if (resume.headline) push(resume.headline);
  push(
    join(
      [resume.email, resume.phone, resume.location, resume.linkedin, resume.website],
      " | ",
    ),
    "",
  );

  for (const ref of resolveSections(resume, style)) {
    push(ref.heading.toUpperCase(), "-".repeat(Math.max(ref.heading.length, 10)));

    switch (ref.key) {
      case "summary":
        push(resume.summary);
        break;
      case "skills":
        for (const g of resume.skillGroups) {
          const items = g.items.filter(Boolean).join(", ");
          if (items) push(g.label ? `${g.label}: ${items}` : items);
        }
        break;
      case "experience":
        for (const e of resume.experience) {
          push(
            join([e.title, join([e.company, e.location], ", "), join([e.startDate, e.endDate], " – ")], " | "),
          );
          e.bullets.filter(Boolean).forEach((b) => push(`• ${b}`));
          for (const sub of e.subsections) {
            push(sub.title);
            sub.bullets.filter(Boolean).forEach((b) => push(`• ${b}`));
          }
          push("");
        }
        break;
      case "education":
        for (const e of resume.education) {
          push(
            join([join([e.degree, e.field], ", "), join([e.institution, e.location], ", "), e.graduationDate], " | "),
          );
          if (e.gpa) push(`GPA: ${e.gpa}`);
          e.details.filter(Boolean).forEach((d) => push(`• ${d}`));
          push("");
        }
        break;
      case "certifications":
        for (const c of resume.certifications) push(join([c.name, c.issuer, c.date], " | "));
        break;
      default: {
        const section = resume.extraSections.find((s) => `extra:${s.id}` === ref.key);
        for (const e of section?.entries ?? []) {
          push(join([e.heading, e.subheading, e.date], " | "));
          e.bullets.filter(Boolean).forEach((b) => push(`• ${b}`));
        }
      }
    }
    push("");
  }

  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}
