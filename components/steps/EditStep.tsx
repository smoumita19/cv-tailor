"use client";

import { useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  ListChecks,
  Plus,
  PlusCircle,
  Trash2,
  X,
} from "lucide-react";
import type {
  Change,
  CertificationEntry,
  EducationEntry,
  ExperienceEntry,
  ExtraEntry,
  ExtraSection,
  JobKeyword,
  ResumeData,
  SkillGroup,
  Subsection,
} from "@/lib/types";
import { generateId } from "@/lib/resume";
import AtsScorePanel from "@/components/AtsScorePanel";

interface EditStepProps {
  resume: ResumeData;
  /** The CV as uploaded, for the "before" ATS score. */
  originalResume: ResumeData;
  keywords: JobKeyword[];
  changes: Change[];
  suggestions: string[];
  onComplete: (resume: ResumeData) => void;
  onBack: () => void;
}

/** Replace the item with matching id in a list. */
function patchById<T extends { id: string }>(list: T[], id: string, patch: Partial<T>) {
  return list.map((x) => (x.id === id ? { ...x, ...patch } : x));
}

export default function EditStep({
  resume,
  originalResume,
  keywords,
  changes,
  suggestions,
  onComplete,
  onBack,
}: EditStepProps) {
  const [data, setData] = useState<ResumeData>(resume);

  const set = <K extends keyof ResumeData>(key: K, value: ResumeData[K]) =>
    setData((d) => ({ ...d, [key]: value }));

  // Functional updates so rapid edits never read stale state.
  const update = <K extends "skillGroups" | "experience" | "education" | "certifications" | "extraSections">(
    key: K,
    fn: (list: ResumeData[K]) => ResumeData[K],
  ) => setData((d) => ({ ...d, [key]: fn(d[key]) }));

  const updateExp = (id: string, patch: Partial<ExperienceEntry>) =>
    update("experience", (l) => patchById(l, id, patch));
  const updateEdu = (id: string, patch: Partial<EducationEntry>) =>
    update("education", (l) => patchById(l, id, patch));
  const updateCert = (id: string, patch: Partial<CertificationEntry>) =>
    update("certifications", (l) => patchById(l, id, patch));
  const updateGroup = (id: string, patch: Partial<SkillGroup>) =>
    update("skillGroups", (l) => patchById(l, id, patch));
  const updateExtra = (id: string, patch: Partial<ExtraSection>) =>
    update("extraSections", (l) => patchById(l, id, patch));
  const updateExtraEntry = (sectionId: string, entryId: string, patch: Partial<ExtraEntry>) =>
    update("extraSections", (l) =>
      l.map((s) =>
        s.id === sectionId ? { ...s, entries: patchById(s.entries, entryId, patch) } : s,
      ),
    );

  return (
    <div className="max-w-3xl mx-auto w-full space-y-10">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-white mb-2">Review & Edit</h2>
        <p className="text-slate-400">
          Check what Claude changed, fine-tune anything, then preview.
        </p>
      </div>

      <AtsScorePanel original={originalResume} current={data} keywords={keywords} />

      {(changes.length > 0 || suggestions.length > 0) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {changes.length > 0 && (
            <InfoPanel icon={<ListChecks className="w-4 h-4" />} title="What changed" tone="violet">
              {changes.map((c, i) => (
                <li key={i}>
                  <span className="font-semibold text-slate-200">{c.section}:</span>{" "}
                  {c.description}
                </li>
              ))}
            </InfoPanel>
          )}
          {suggestions.length > 0 && (
            <InfoPanel
              icon={<Lightbulb className="w-4 h-4" />}
              title="Suggestions (add only if true)"
              tone="amber"
            >
              {suggestions.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </InfoPanel>
          )}
        </div>
      )}

      <Card title="Contact Information">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Full Name" value={data.name} onChange={(v) => set("name", v)} />
          <Field label="Headline" value={data.headline} onChange={(v) => set("headline", v)} placeholder="Backend Engineer" />
          <Field label="Email" value={data.email} onChange={(v) => set("email", v)} />
          <Field label="Phone" value={data.phone} onChange={(v) => set("phone", v)} />
          <Field label="Location" value={data.location} onChange={(v) => set("location", v)} />
          <Field label="LinkedIn" value={data.linkedin} onChange={(v) => set("linkedin", v)} />
          <Field label="Website / Portfolio" value={data.website} onChange={(v) => set("website", v)} />
        </div>
      </Card>

      <Card title="Summary">
        <Field label="Summary" value={data.summary} onChange={(v) => set("summary", v)} multiline rows={4} />
      </Card>

      <Card title="Skills">
        <p className="text-xs text-slate-500 -mt-2 mb-4">Comma-separated. Leave the label empty for an ungrouped list.</p>
        <div className="space-y-3">
          {data.skillGroups.map((g) => (
            <ItemBox key={g.id} onRemove={() => update("skillGroups", (l) => l.filter((x) => x.id !== g.id))}>
              <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-3">
                <Field label="Label" value={g.label} onChange={(v) => updateGroup(g.id, { label: v })} placeholder="Languages" />
                <Field
                  label="Skills"
                  value={g.items.join(", ")}
                  onChange={(v) => updateGroup(g.id, { items: v.split(",").map((s) => s.trimStart()) })}
                  placeholder="Java, Go, PostgreSQL"
                />
              </div>
            </ItemBox>
          ))}
        </div>
        <AddButton
          label="Add skill group"
          onClick={() => update("skillGroups", (l) => [...l, { id: generateId("sg"), label: "", items: [] }])}
        />
      </Card>

      <Card title="Experience">
        <div className="space-y-4">
          {data.experience.map((e) => (
            <ItemBox key={e.id} onRemove={() => update("experience", (l) => l.filter((x) => x.id !== e.id))}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <Field label="Job Title" value={e.title} onChange={(v) => updateExp(e.id, { title: v })} />
                <Field label="Company" value={e.company} onChange={(v) => updateExp(e.id, { company: v })} />
                <Field label="Location" value={e.location} onChange={(v) => updateExp(e.id, { location: v })} />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Start" value={e.startDate} onChange={(v) => updateExp(e.id, { startDate: v })} />
                  <Field label="End" value={e.endDate} onChange={(v) => updateExp(e.id, { endDate: v })} />
                </div>
              </div>
              <BulletsEditor
                label={e.subsections.length ? "Bullets under the role" : "Bullet Points"}
                bullets={e.bullets}
                onChange={(b) => updateExp(e.id, { bullets: b })}
              />
              <SubsectionsEditor
                subsections={e.subsections}
                onChange={(subs) => updateExp(e.id, { subsections: subs })}
              />
            </ItemBox>
          ))}
        </div>
        <AddButton
          label="Add experience"
          onClick={() =>
            update("experience", (l) => [
              ...l,
              { id: generateId("exp"), company: "", title: "", location: "", startDate: "", endDate: "", bullets: [""], subsections: [] },
            ])
          }
        />
      </Card>

      <Card title="Education">
        <div className="space-y-4">
          {data.education.map((e) => (
            <ItemBox key={e.id} onRemove={() => update("education", (l) => l.filter((x) => x.id !== e.id))}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <Field label="Institution" value={e.institution} onChange={(v) => updateEdu(e.id, { institution: v })} />
                <Field label="Degree" value={e.degree} onChange={(v) => updateEdu(e.id, { degree: v })} />
                <Field label="Field of Study" value={e.field} onChange={(v) => updateEdu(e.id, { field: v })} />
                <Field label="Location" value={e.location} onChange={(v) => updateEdu(e.id, { location: v })} />
                <Field label="Graduation" value={e.graduationDate} onChange={(v) => updateEdu(e.id, { graduationDate: v })} />
                <Field label="GPA (optional)" value={e.gpa} onChange={(v) => updateEdu(e.id, { gpa: v })} />
              </div>
              <BulletsEditor label="Details" bullets={e.details} onChange={(b) => updateEdu(e.id, { details: b })} />
            </ItemBox>
          ))}
        </div>
        <AddButton
          label="Add education"
          onClick={() =>
            update("education", (l) => [
              ...l,
              { id: generateId("edu"), institution: "", degree: "", field: "", location: "", graduationDate: "", gpa: "", details: [] },
            ])
          }
        />
      </Card>

      <Card title="Certifications">
        <div className="space-y-4">
          {data.certifications.map((c) => (
            <ItemBox key={c.id} onRemove={() => update("certifications", (l) => l.filter((x) => x.id !== c.id))}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="Name" value={c.name} onChange={(v) => updateCert(c.id, { name: v })} />
                <Field label="Issuer" value={c.issuer} onChange={(v) => updateCert(c.id, { issuer: v })} />
                <Field label="Date" value={c.date} onChange={(v) => updateCert(c.id, { date: v })} />
              </div>
            </ItemBox>
          ))}
        </div>
        <AddButton
          label="Add certification"
          onClick={() => update("certifications", (l) => [...l, { id: generateId("cert"), name: "", issuer: "", date: "" }])}
        />
      </Card>

      {data.extraSections.map((s) => (
        <Card
          key={s.id}
          title={s.title || "Untitled section"}
          onRemove={() => update("extraSections", (l) => l.filter((x) => x.id !== s.id))}
        >
          <div className="mb-4">
            <Field label="Section title" value={s.title} onChange={(v) => updateExtra(s.id, { title: v })} />
          </div>
          <div className="space-y-4">
            {s.entries.map((e) => (
              <ItemBox
                key={e.id}
                onRemove={() => updateExtra(s.id, { entries: s.entries.filter((x) => x.id !== e.id) })}
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                  <Field label="Heading" value={e.heading} onChange={(v) => updateExtraEntry(s.id, e.id, { heading: v })} />
                  <Field label="Subheading" value={e.subheading} onChange={(v) => updateExtraEntry(s.id, e.id, { subheading: v })} />
                  <Field label="Date" value={e.date} onChange={(v) => updateExtraEntry(s.id, e.id, { date: v })} />
                </div>
                <BulletsEditor bullets={e.bullets} onChange={(b) => updateExtraEntry(s.id, e.id, { bullets: b })} />
              </ItemBox>
            ))}
          </div>
          <AddButton
            label="Add entry"
            onClick={() =>
              updateExtra(s.id, {
                entries: [...s.entries, { id: generateId("xe"), heading: "", subheading: "", date: "", bullets: [] }],
              })
            }
          />
        </Card>
      ))}

      <AddButton
        label="Add section (projects, awards, languages…)"
        onClick={() =>
          update("extraSections", (l) => [
            ...l,
            { id: generateId("x"), title: "New section", entries: [{ id: generateId("xe"), heading: "", subheading: "", date: "", bullets: [] }] },
          ])
        }
      />

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 px-6 py-4 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold text-slate-300 hover:text-white transition-all duration-200 text-lg"
        >
          <ChevronLeft className="w-5 h-5" /> Back
        </button>
        <button
          type="button"
          onClick={() => onComplete(cleanResume(data))}
          className="flex-1 py-4 rounded-xl bg-violet-600 hover:bg-violet-500 font-semibold text-white flex items-center justify-center gap-2 transition-all duration-200 text-lg"
        >
          Preview Resume <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

/** Trim whitespace and drop empty skills/bullets before rendering. */
function cleanResume(r: ResumeData): ResumeData {
  const lines = (l: string[]) => l.map((s) => s.trim()).filter(Boolean);
  return {
    ...r,
    skillGroups: r.skillGroups.map((g) => ({ ...g, items: lines(g.items) })),
    experience: r.experience.map((e) => ({
      ...e,
      bullets: lines(e.bullets),
      subsections: e.subsections
        .map((sub) => ({ ...sub, title: sub.title.trim(), bullets: lines(sub.bullets) }))
        .filter((sub) => sub.title || sub.bullets.length),
    })),
    education: r.education.map((e) => ({ ...e, details: lines(e.details) })),
    extraSections: r.extraSections.map((s) => ({
      ...s,
      entries: s.entries.map((e) => ({ ...e, bullets: lines(e.bullets) })),
    })),
  };
}

// ── Small UI pieces ────────────────────────────────────────────────────────

const inputClass =
  "w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all";

function Field({
  label,
  value,
  onChange,
  multiline = false,
  rows = 3,
  placeholder = "",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
        {label}
      </span>
      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={rows}
          className={`${inputClass} resize-y`}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={inputClass}
        />
      )}
    </label>
  );
}

function BulletsEditor({
  bullets,
  onChange,
  label = "Bullet Points",
}: {
  bullets: string[];
  onChange: (b: string[]) => void;
  label?: string;
}) {
  return (
    <div className="space-y-2">
      <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
        {label}
      </span>
      {bullets.map((b, i) => (
        <div key={i} className="flex items-start gap-2 group/bullet">
          <span className="text-slate-500 mt-2 text-sm">•</span>
          <textarea
            value={b}
            onChange={(e) => onChange(bullets.map((x, j) => (j === i ? e.target.value : x)))}
            rows={2}
            className={`${inputClass} flex-1 resize-y`}
          />
          <button
            type="button"
            aria-label="Remove bullet"
            onClick={() => onChange(bullets.filter((_, j) => j !== i))}
            className="p-1.5 text-slate-600 hover:text-red-400 hover:bg-red-400/10 rounded-lg mt-1 transition-all opacity-0 group-hover/bullet:opacity-100 focus:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...bullets, ""])}
        className="flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300 mt-1 transition-colors"
      >
        <Plus className="w-3.5 h-3.5" /> Add
      </button>
    </div>
  );
}

/** Project/client groups inside one role: a title plus its own bullets. */
function SubsectionsEditor({
  subsections,
  onChange,
}: {
  subsections: Subsection[];
  onChange: (s: Subsection[]) => void;
}) {
  const patch = (id: string, p: Partial<Subsection>) =>
    onChange(subsections.map((s) => (s.id === id ? { ...s, ...p } : s)));
  return (
    <div className="mt-4 space-y-3">
      {subsections.map((sub) => (
        <div key={sub.id} className="border-l-2 border-violet-800/60 pl-4 space-y-3 relative">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Field
                label="Project / client"
                value={sub.title}
                onChange={(v) => patch(sub.id, { title: v })}
              />
            </div>
            <button
              type="button"
              aria-label="Remove project"
              onClick={() => onChange(subsections.filter((s) => s.id !== sub.id))}
              className="p-2 text-slate-600 hover:text-red-400 hover:bg-red-400/10 rounded-lg"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
          <BulletsEditor bullets={sub.bullets} onChange={(b) => patch(sub.id, { bullets: b })} />
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...subsections, { id: generateId("sub"), title: "", bullets: [""] }])}
        className="flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300 transition-colors"
      >
        <Plus className="w-3.5 h-3.5" /> Add project / client group
      </button>
    </div>
  );
}

function Card({
  title,
  children,
  onRemove,
}: {
  title: string;
  children: ReactNode;
  onRemove?: () => void;
}) {
  return (
    <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
      <div className="flex items-center gap-3 mb-5">
        <h3 className="text-lg font-bold text-white tracking-wide">{title}</h3>
        <div className="flex-1 h-px bg-slate-800" />
        {onRemove && (
          <button
            type="button"
            aria-label={`Remove ${title}`}
            onClick={onRemove}
            className="p-1.5 text-slate-600 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function ItemBox({ children, onRemove }: { children: ReactNode; onRemove: () => void }) {
  return (
    <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5 pr-12 relative group">
      <button
        type="button"
        aria-label="Remove"
        onClick={onRemove}
        className="absolute top-4 right-3 p-1.5 text-slate-600 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
      >
        <Trash2 className="w-4 h-4" />
      </button>
      {children}
    </div>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-4 flex items-center gap-2 text-sm text-violet-400 hover:text-violet-300 border border-dashed border-violet-800 hover:border-violet-600 rounded-xl px-4 py-3 w-full justify-center transition-all"
    >
      <PlusCircle className="w-4 h-4" /> {label}
    </button>
  );
}

function InfoPanel({
  icon,
  title,
  tone,
  children,
}: {
  icon: ReactNode;
  title: string;
  tone: "violet" | "amber";
  children: ReactNode;
}) {
  const colors =
    tone === "violet"
      ? "bg-violet-500/10 border-violet-500/30 text-violet-300"
      : "bg-amber-500/10 border-amber-500/30 text-amber-300";
  return (
    <div className={`border rounded-xl p-4 text-sm ${colors}`}>
      <p className="flex items-center gap-2 font-semibold mb-2">
        {icon} {title}
      </p>
      <ul className="space-y-1.5 text-slate-400 list-disc list-inside max-h-64 overflow-auto">
        {children}
      </ul>
    </div>
  );
}
