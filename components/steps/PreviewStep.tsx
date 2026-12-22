"use client";

import { useMemo, useState } from "react";
import {
  BookmarkCheck,
  BookmarkPlus,
  Download,
  FileText,
  Info,
  Loader2,
  Pencil,
  Printer,
  RotateCcw,
} from "lucide-react";
import ResumeTemplate from "@/components/ResumeTemplate";
import AtsScorePanel from "@/components/AtsScorePanel";
import type { JobKeyword, ResumeData, ResumeStyle } from "@/lib/types";
import { applyPreset, PRESETS } from "@/lib/style";
import { resumeToText } from "@/lib/export";
import { fileStem } from "@/lib/resume";
import { cn } from "@/lib/utils";

interface PreviewStepProps {
  resume: ResumeData;
  originalResume: ResumeData;
  keywords: JobKeyword[];
  originalStyle: ResumeStyle;
  source: "pdf" | "docx" | "pdf-text";
  templateId: string;
  onTemplateChange: (id: string) => void;
  /** True when this exact version is already in the library. */
  saved: boolean;
  /** Throws if storage is full. */
  onSave: () => void;
  onBack: () => void;
  onRestart: () => void;
}

const ORIGINAL = "original";
/** The full-size, unscaled copy that is sent to the PDF renderer. */
const EXPORT_ID = "resume-export";

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoking immediately can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export default function PreviewStep({
  resume,
  originalResume,
  keywords,
  originalStyle,
  source,
  templateId,
  onTemplateChange: setTemplateId,
  saved,
  onSave,
  onBack,
  onRestart,
}: PreviewStepProps) {
  const [saveError, setSaveError] = useState("");
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState("");

  const save = () => {
    try {
      onSave();
      setSaveError("");
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not save.");
    }
  };

  const style = useMemo(
    () =>
      templateId === ORIGINAL ? originalStyle : applyPreset(originalStyle, templateId),
    [templateId, originalStyle],
  );

  const options = [
    { id: ORIGINAL, label: "Your original layout" },
    ...Object.entries(PRESETS).map(([id, p]) => ({ id, label: p.label })),
  ];

  const downloadText = () => {
    const blob = new Blob([resumeToText(resume, style)], {
      type: "text/plain;charset=utf-8",
    });
    saveBlob(blob, `${fileStem(resume)}_tailored_resume.txt`);
  };

  /** Server renders the exact preview markup to a text-based PDF via headless Chrome. */
  const downloadPdf = async () => {
    const node = document.getElementById(EXPORT_ID);
    if (!node) return;
    setPdfBusy(true);
    setPdfError("");
    try {
      const res = await fetch("/api/export-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ html: node.outerHTML, title: `${resume.name || "Resume"} – CV` }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not create the PDF.");
      }
      saveBlob(await res.blob(), `${fileStem(resume)}_tailored_resume.pdf`);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : "Could not create the PDF.");
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <div className="w-full space-y-8">
      <div className="text-center no-print">
        <h2 className="text-3xl font-bold text-white mb-2">Your Tailored Resume</h2>
        <p className="text-slate-400">
          Pick a layout, then download. Every word is real, selectable text.
          Nothing is hidden.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2 no-print" role="radiogroup" aria-label="Template">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={templateId === o.id}
            onClick={() => setTemplateId(o.id)}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium border transition-all",
              templateId === o.id
                ? "bg-violet-600 border-violet-500 text-white"
                : "bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>

      {templateId === ORIGINAL && source !== "pdf" && (
        <div className="flex gap-2 items-start bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-sm text-amber-300 no-print">
          <Info className="w-4 h-4 mt-0.5 shrink-0" />
          {source === "docx"
            ? "Your CV was a DOCX, so only its structure and section order could be detected, not its exact fonts and colours. Upload a PDF export for a closer match."
            : "With Groq only the PDF's text could be read, not its look, so fonts, colours and layout use defaults. Pick a template, or use Claude Code for a closer match."}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3 no-print">
        <button
          type="button"
          onClick={downloadPdf}
          disabled={pdfBusy}
          className="flex items-center gap-2 px-6 py-3 bg-violet-600 hover:bg-violet-500 disabled:opacity-70 disabled:cursor-wait rounded-xl font-semibold text-white transition-all"
        >
          {pdfBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          {pdfBusy ? "Creating PDF…" : "Download PDF"}
        </button>
        <button
          type="button"
          onClick={downloadText}
          className="flex items-center gap-2 px-6 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl font-semibold text-white transition-all"
        >
          <FileText className="w-4 h-4" /> Plain Text
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          title="Open the browser's print dialog"
          className="flex items-center gap-2 px-4 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl font-semibold text-slate-300 hover:text-white transition-all"
        >
          <Printer className="w-4 h-4" /> Print
        </button>
        <button
          type="button"
          onClick={save}
          disabled={saved}
          className="flex items-center gap-2 px-6 py-3 bg-slate-700 hover:bg-slate-600 disabled:bg-emerald-600/20 disabled:text-emerald-300 disabled:cursor-default rounded-xl font-semibold text-white transition-all"
        >
          {saved ? (
            <>
              <BookmarkCheck className="w-4 h-4" /> Saved to My CVs
            </>
          ) : (
            <>
              <BookmarkPlus className="w-4 h-4" /> Save to My CVs
            </>
          )}
        </button>
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 px-6 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl font-semibold text-slate-300 hover:text-white transition-all"
        >
          <Pencil className="w-4 h-4" /> Back to Edit
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="flex items-center gap-2 px-6 py-3 border border-slate-700 hover:border-slate-500 rounded-xl font-semibold text-slate-300 hover:text-white transition-all"
        >
          <RotateCcw className="w-4 h-4" /> Start Over
        </button>
      </div>

      {(saveError || pdfError) && (
        <p className="text-center text-sm text-red-400 no-print">{saveError || pdfError}</p>
      )}

      <div className="max-w-3xl mx-auto no-print">
        <AtsScorePanel original={originalResume} current={resume} keywords={keywords} />
      </div>

      <p className="text-center text-xs text-slate-500 no-print">
        The PDF keeps every word as real, selectable text, so ATS systems can read it.
      </p>

      {/* Full-size copy used only when printing */}
      <div className="print-only">
        <ResumeTemplate resume={resume} style={style} id={EXPORT_ID} />
      </div>

      {/* Scaled on-screen preview */}
      <div className="flex justify-center no-print overflow-x-auto">
        <div
          className="shadow-2xl shadow-black/60 rounded-lg overflow-hidden origin-top"
          style={{ transform: "scale(0.85)", marginBottom: "-15%" }}
        >
          <ResumeTemplate resume={resume} style={style} />
        </div>
      </div>
    </div>
  );
}
