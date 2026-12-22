"use client";

import { useMemo, type ReactNode } from "react";
import { ChevronLeft, FileText, FolderOpen, Sparkles, Trash2 } from "lucide-react";
import {
  deleteEntry,
  jobLabel,
  useLibrary,
  type OriginalEntry,
  type TailoredEntry,
} from "@/lib/library";
import { scoreResume, scoreTone } from "@/lib/ats";
import { cn } from "@/lib/utils";

interface Props {
  onOpenTailored: (entry: TailoredEntry) => void;
  onUseOriginal: (entry: OriginalEntry) => void;
  onClose: () => void;
}

const dateFmt = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function Library({ onOpenTailored, onUseOriginal, onClose }: Props) {
  const entries = useLibrary();
  const tailored = entries.filter((e): e is TailoredEntry => e.kind === "tailored");
  const originals = entries.filter((e): e is OriginalEntry => e.kind === "original");

  const confirmDelete = (id: string, what: string) => {
    if (window.confirm(`Delete ${what} from this browser?`)) deleteEntry(id);
  };

  return (
    <div className="max-w-3xl mx-auto w-full space-y-10">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1 text-sm text-slate-400 hover:text-white"
        >
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
        <div className="flex-1 text-center">
          <h2 className="text-3xl font-bold text-white">My CVs</h2>
          <p className="text-slate-400 text-sm mt-1">
            Saved in this browser only. Nothing is uploaded anywhere.
          </p>
        </div>
        <span className="w-12" />
      </div>

      <Group title="Tailored CVs" empty="Tailored CVs you save from the Preview step show up here.">
        {tailored.map((e) => (
          <TailoredRow
            key={e.id}
            entry={e}
            onOpen={() => onOpenTailored(e)}
            onDelete={() => confirmDelete(e.id, `the CV for "${jobLabel(e.job)}"`)}
          />
        ))}
      </Group>

      <Group title="Uploaded CVs" empty="Every CV you upload is kept here so you can tailor it again without re-uploading.">
        {originals.map((e) => (
          <Row
            key={e.id}
            icon={<FileText className="w-5 h-5 text-slate-400" />}
            title={e.resume.name || e.fileName}
            subtitle={`${e.fileName} · ${e.resume.experience.length} roles · saved ${dateFmt.format(e.savedAt)}`}
            onDelete={() => confirmDelete(e.id, `"${e.fileName}"`)}
          >
            <button
              type="button"
              onClick={() => onUseOriginal(e)}
              className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white"
            >
              Tailor for a new job
            </button>
          </Row>
        ))}
      </Group>
    </div>
  );
}

function TailoredRow({
  entry,
  onOpen,
  onDelete,
}: {
  entry: TailoredEntry;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const score = useMemo(() => scoreResume(entry.resume, entry.keywords).score, [entry]);
  const tone = scoreTone(score);
  return (
    <Row
      icon={<Sparkles className="w-5 h-5 text-violet-400" />}
      title={jobLabel(entry.job)}
      subtitle={`${entry.resume.name || entry.fileName} · saved ${dateFmt.format(entry.savedAt)}`}
      onDelete={onDelete}
    >
      {entry.keywords.length > 0 && (
        <span
          title="ATS keyword match"
          className={cn(
            "text-sm font-bold tabular-nums",
            tone === "good" ? "text-emerald-400" : tone === "ok" ? "text-amber-400" : "text-red-400",
          )}
        >
          {score}
        </span>
      )}
      <button
        type="button"
        onClick={onOpen}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm font-semibold text-white"
      >
        <FolderOpen className="w-4 h-4" /> Open
      </button>
    </Row>
  );
}

function Group({ title, empty, children }: { title: string; empty: string; children: ReactNode[] }) {
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">{title}</h3>
      {children.length === 0 ? (
        <p className="text-sm text-slate-500 border border-dashed border-slate-800 rounded-xl p-6 text-center">
          {empty}
        </p>
      ) : (
        <ul className="space-y-2">{children}</ul>
      )}
    </section>
  );
}

function Row({
  icon,
  title,
  subtitle,
  onDelete,
  children,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  onDelete: () => void;
  children: ReactNode;
}) {
  return (
    <li className="flex items-center gap-4 bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-3">
      {icon}
      <div className="flex-1 min-w-0">
        <p className="text-white font-semibold truncate">{title}</p>
        <p className="text-xs text-slate-500 truncate">{subtitle}</p>
      </div>
      {children}
      <button
        type="button"
        aria-label="Delete"
        onClick={onDelete}
        className="p-1.5 text-slate-600 hover:text-red-400 hover:bg-red-400/10 rounded-lg"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </li>
  );
}
