"use client";

import { useState } from "react";
import {
  ChevronRight,
  ChevronLeft,
  PlusCircle,
  Trash2,
  GripVertical,
  Plus,
  X,
} from "lucide-react";
import {
  ResumeData,
  ExperienceEntry,
  EducationEntry,
  CertificationEntry,
} from "@/lib/types";
import { generateId } from "@/lib/utils";

interface EditStepProps {
  resume: ResumeData;
  onComplete: (resume: ResumeData) => void;
  onBack?: () => void;
}

function SectionHeader({ title, icon }: { title: string; icon: string }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <span className="text-xl">{icon}</span>
      <h3 className="text-lg font-bold text-white tracking-wide">{title}</h3>
      <div className="flex-1 h-px bg-slate-800" />
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  multiline = false,
  placeholder = "",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
        {label}
      </label>
      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={3}
          className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-600 resize-none focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
        />
      )}
    </div>
  );
}

export default function EditStep({
  resume,
  onComplete,
  onBack,
}: EditStepProps) {
  const [data, setData] = useState<ResumeData>({ ...resume });

  const setField = <K extends keyof ResumeData>(key: K, value: ResumeData[K]) =>
    setData((d) => ({ ...d, [key]: value }));

  // ── Experience helpers ──────────────────────────────────────────
  const updateExp = (id: string, patch: Partial<ExperienceEntry>) =>
    setField(
      "experience",
      data.experience.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    );

  const addExpBullet = (id: string) =>
    updateExp(id, {
      bullets: [
        ...(data.experience.find((e) => e.id === id)?.bullets ?? []),
        "",
      ],
    });

  const updateBullet = (expId: string, idx: number, val: string) =>
    updateExp(expId, {
      bullets: data.experience
        .find((e) => e.id === expId)!
        .bullets.map((b, i) => (i === idx ? val : b)),
    });

  const removeBullet = (expId: string, idx: number) =>
    updateExp(expId, {
      bullets: data.experience
        .find((e) => e.id === expId)!
        .bullets.filter((_, i) => i !== idx),
    });

  const addExperience = () =>
    setField("experience", [
      ...data.experience,
      {
        id: generateId(),
        company: "",
        title: "",
        startDate: "",
        endDate: "",
        bullets: [""],
      },
    ]);

  const removeExperience = (id: string) =>
    setField(
      "experience",
      data.experience.filter((e) => e.id !== id),
    );

  // ── Education helpers ──────────────────────────────────────────
  const updateEdu = (id: string, patch: Partial<EducationEntry>) =>
    setField(
      "education",
      data.education.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    );

  const addEducation = () =>
    setField("education", [
      ...data.education,
      {
        id: generateId(),
        institution: "",
        degree: "",
        field: "",
        graduationDate: "",
        gpa: "",
      },
    ]);

  const removeEducation = (id: string) =>
    setField(
      "education",
      data.education.filter((e) => e.id !== id),
    );

  // ── Certification helpers ──────────────────────────────────────
  const updateCert = (id: string, patch: Partial<CertificationEntry>) =>
    setField(
      "certifications",
      data.certifications.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    );

  const addCert = () =>
    setField("certifications", [
      ...data.certifications,
      { id: generateId(), name: "", issuer: "", date: "" },
    ]);

  const removeCert = (id: string) =>
    setField(
      "certifications",
      data.certifications.filter((c) => c.id !== id),
    );

  // ── Skills helpers ─────────────────────────────────────────────
  const updateSkill = (idx: number, val: string) =>
    setField(
      "skills",
      data.skills.map((s, i) => (i === idx ? val : s)),
    );

  const addSkill = () => setField("skills", [...data.skills, ""]);
  const removeSkill = (idx: number) =>
    setField(
      "skills",
      data.skills.filter((_, i) => i !== idx),
    );

  return (
    <div className="max-w-3xl mx-auto w-full space-y-10">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-white mb-2">Review & Edit</h2>
        <p className="text-slate-400">
          Your AI-tailored resume is ready. Fine-tune any section before
          generating the PDF.
        </p>
      </div>

      {/* ── Contact Info ── */}
      <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
        <SectionHeader title="Contact Information" icon="👤" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field
            label="Full Name"
            value={data.name}
            onChange={(v) => setField("name", v)}
            placeholder="Jane Doe"
          />
          <Field
            label="Email"
            value={data.email}
            onChange={(v) => setField("email", v)}
            placeholder="jane@example.com"
          />
          <Field
            label="Phone"
            value={data.phone}
            onChange={(v) => setField("phone", v)}
            placeholder="+1 555 000 0000"
          />
          <Field
            label="Location"
            value={data.location}
            onChange={(v) => setField("location", v)}
            placeholder="New York, NY"
          />
          <Field
            label="LinkedIn URL"
            value={data.linkedin}
            onChange={(v) => setField("linkedin", v)}
            placeholder="linkedin.com/in/janedoe"
          />
          <Field
            label="Website / Portfolio"
            value={data.website}
            onChange={(v) => setField("website", v)}
            placeholder="janedoe.dev"
          />
        </div>
      </section>

      {/* ── Summary ── */}
      <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
        <SectionHeader title="Professional Summary" icon="📝" />
        <Field
          label="Summary"
          value={data.summary}
          onChange={(v) => setField("summary", v)}
          multiline
          placeholder="A concise 2–3 sentence summary tailored to the role..."
        />
      </section>

      {/* ── Skills ── */}
      <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
        <SectionHeader title="Skills" icon="⚡" />
        <div className="flex flex-wrap gap-2 mb-4">
          {data.skills.map((skill, idx) => (
            <div
              key={idx}
              className="flex items-center gap-1 bg-slate-800 rounded-lg pr-1 pl-3 py-1.5 group"
            >
              <input
                type="text"
                value={skill}
                onChange={(e) => updateSkill(idx, e.target.value)}
                className="bg-transparent text-sm text-slate-200 outline-none w-28 placeholder-slate-500"
                placeholder="Skill"
              />
              <button
                onClick={() => removeSkill(idx)}
                className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-500 hover:text-red-400 transition-all"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
        <button
          onClick={addSkill}
          className="flex items-center gap-1.5 text-sm text-violet-400 hover:text-violet-300 transition-colors"
        >
          <Plus className="w-4 h-4" /> Add skill
        </button>
      </section>

      {/* ── Experience ── */}
      <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
        <SectionHeader title="Work Experience" icon="💼" />
        <div className="space-y-6">
          {data.experience.map((exp) => (
            <div
              key={exp.id}
              className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5 relative group"
            >
              <button
                onClick={() => removeExperience(exp.id)}
                className="absolute top-4 right-4 p-1.5 text-slate-600 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <Field
                  label="Job Title"
                  value={exp.title}
                  onChange={(v) => updateExp(exp.id, { title: v })}
                  placeholder="Senior Software Engineer"
                />
                <Field
                  label="Company"
                  value={exp.company}
                  onChange={(v) => updateExp(exp.id, { company: v })}
                  placeholder="Acme Corp"
                />
                <Field
                  label="Start Date"
                  value={exp.startDate}
                  onChange={(v) => updateExp(exp.id, { startDate: v })}
                  placeholder="Jan 2022"
                />
                <Field
                  label="End Date"
                  value={exp.endDate}
                  onChange={(v) => updateExp(exp.id, { endDate: v })}
                  placeholder="Present"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Bullet Points
                </label>
                {exp.bullets.map((bullet, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 group/bullet"
                  >
                    <GripVertical className="w-4 h-4 text-slate-700 mt-2.5 shrink-0" />
                    <span className="text-slate-500 mt-2 text-sm">•</span>
                    <textarea
                      value={bullet}
                      onChange={(e) =>
                        updateBullet(exp.id, idx, e.target.value)
                      }
                      rows={2}
                      className="flex-1 bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-slate-100 resize-none focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
                      placeholder="Developed X which resulted in Y% improvement..."
                    />
                    <button
                      onClick={() => removeBullet(exp.id, idx)}
                      className="p-1.5 text-slate-700 hover:text-red-400 hover:bg-red-400/10 rounded-lg mt-1 transition-all opacity-0 group-hover/bullet:opacity-100"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => addExpBullet(exp.id)}
                  className="flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300 mt-2 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Add bullet
                </button>
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={addExperience}
          className="mt-4 flex items-center gap-2 text-sm text-violet-400 hover:text-violet-300 border border-dashed border-violet-800 hover:border-violet-600 rounded-xl px-4 py-3 w-full justify-center transition-all"
        >
          <PlusCircle className="w-4 h-4" /> Add Experience
        </button>
      </section>

      {/* ── Education ── */}
      <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
        <SectionHeader title="Education" icon="🎓" />
        <div className="space-y-4">
          {data.education.map((edu) => (
            <div
              key={edu.id}
              className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5 relative group"
            >
              <button
                onClick={() => removeEducation(edu.id)}
                className="absolute top-4 right-4 p-1.5 text-slate-600 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label="Institution"
                  value={edu.institution}
                  onChange={(v) => updateEdu(edu.id, { institution: v })}
                  placeholder="MIT"
                />
                <Field
                  label="Degree"
                  value={edu.degree}
                  onChange={(v) => updateEdu(edu.id, { degree: v })}
                  placeholder="Bachelor of Science"
                />
                <Field
                  label="Field of Study"
                  value={edu.field}
                  onChange={(v) => updateEdu(edu.id, { field: v })}
                  placeholder="Computer Science"
                />
                <Field
                  label="Graduation Date"
                  value={edu.graduationDate}
                  onChange={(v) => updateEdu(edu.id, { graduationDate: v })}
                  placeholder="May 2020"
                />
                <Field
                  label="GPA (optional)"
                  value={edu.gpa || ""}
                  onChange={(v) => updateEdu(edu.id, { gpa: v })}
                  placeholder="3.8/4.0"
                />
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={addEducation}
          className="mt-4 flex items-center gap-2 text-sm text-violet-400 hover:text-violet-300 border border-dashed border-violet-800 hover:border-violet-600 rounded-xl px-4 py-3 w-full justify-center transition-all"
        >
          <PlusCircle className="w-4 h-4" /> Add Education
        </button>
      </section>

      {/* ── Certifications ── */}
      <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
        <SectionHeader title="Certifications" icon="🏆" />
        <div className="space-y-4">
          {data.certifications.map((cert) => (
            <div
              key={cert.id}
              className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5 relative group"
            >
              <button
                onClick={() => removeCert(cert.id)}
                className="absolute top-4 right-4 p-1.5 text-slate-600 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field
                  label="Certificate Name"
                  value={cert.name}
                  onChange={(v) => updateCert(cert.id, { name: v })}
                  placeholder="AWS Solutions Architect"
                />
                <Field
                  label="Issuer"
                  value={cert.issuer}
                  onChange={(v) => updateCert(cert.id, { issuer: v })}
                  placeholder="Amazon Web Services"
                />
                <Field
                  label="Date"
                  value={cert.date}
                  onChange={(v) => updateCert(cert.id, { date: v })}
                  placeholder="Mar 2024"
                />
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={addCert}
          className="mt-4 flex items-center gap-2 text-sm text-violet-400 hover:text-violet-300 border border-dashed border-violet-800 hover:border-violet-600 rounded-xl px-4 py-3 w-full justify-center transition-all"
        >
          <PlusCircle className="w-4 h-4" /> Add Certification
        </button>
      </section>

      {/* CTA */}
      <div className="flex gap-3">
        {onBack && (
          <button
            onClick={onBack}
            className="flex items-center gap-2 px-6 py-4 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold text-slate-300 hover:text-white transition-all duration-200 text-lg"
          >
            <ChevronLeft className="w-5 h-5" /> Back
          </button>
        )}
        <button
          onClick={() => onComplete(data)}
          className="flex-1 py-4 rounded-xl bg-violet-600 hover:bg-violet-500 font-semibold text-white flex items-center justify-center gap-2 transition-all duration-200 text-lg"
        >
          Preview Resume <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
