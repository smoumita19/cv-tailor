"use client";

import { useState } from "react";
import { Library as LibraryIcon, Sparkles } from "lucide-react";
import Library from "@/components/Library";
import ProviderLabel from "@/components/ProviderLabel";
import Stepper from "@/components/Stepper";
import UploadStep, { type ParsedCv } from "@/components/steps/UploadStep";
import TailorStep from "@/components/steps/TailorStep";
import EditStep from "@/components/steps/EditStep";
import PreviewStep from "@/components/steps/PreviewStep";
import type { ResumeData, TailorResult, WizardStep } from "@/lib/types";
import { saveEntry, useLibrary, type TailoredEntry } from "@/lib/library";

export default function Home() {
  const [step, setStep] = useState<WizardStep>(1);
  const [parsed, setParsed] = useState<ParsedCv | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [tailored, setTailored] = useState<TailorResult | null>(null);
  const [edited, setEdited] = useState<ResumeData | null>(null);
  const [templateId, setTemplateId] = useState("original");
  const [view, setView] = useState<"wizard" | "library">("wizard");
  /** Library id of the CV on screen, once saved; null = not saved yet. */
  const [savedId, setSavedId] = useState<string | null>(null);
  const [unsaved, setUnsaved] = useState(true);
  const libraryCount = useLibrary().length;

  const restart = () => {
    setStep(1);
    setParsed(null);
    setJobDescription("");
    setTailored(null);
    setEdited(null);
    setTemplateId("original");
    setSavedId(null);
    setUnsaved(true);
  };

  const saveTailored = () => {
    if (!parsed || !tailored || !edited) return;
    const id = saveEntry<TailoredEntry>({
      kind: "tailored",
      id: savedId ?? undefined,
      fileName: parsed.fileName,
      source: parsed.source,
      originalResume: parsed.resume,
      style: parsed.style,
      templateId,
      jobDescription,
      job: tailored.job,
      keywords: tailored.keywords,
      changes: tailored.changes,
      suggestions: tailored.suggestions,
      resume: edited,
    });
    setSavedId(id);
    setUnsaved(false);
  };

  const openTailored = (e: TailoredEntry) => {
    setParsed({ fileName: e.fileName, resume: e.originalResume, style: e.style, source: e.source });
    setJobDescription(e.jobDescription);
    setTailored({
      job: e.job,
      keywords: e.keywords,
      changes: e.changes,
      suggestions: e.suggestions,
      resume: e.resume,
    });
    setEdited(e.resume);
    setTemplateId(e.templateId);
    setSavedId(e.id);
    setUnsaved(false);
    setStep(4);
    setView("wizard");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800/60 bg-slate-950/80 backdrop-blur-sm sticky top-0 z-20 no-print">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-white text-lg tracking-tight">
              CV Tailor
            </span>
          </div>
          <div className="flex items-center gap-4">
            <ProviderLabel className="text-slate-500 text-xs hidden sm:block" />
            <button
              type="button"
              onClick={() => setView((v) => (v === "library" ? "wizard" : "library"))}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-sm text-slate-300 hover:text-white transition-colors"
            >
              <LibraryIcon className="w-4 h-4" /> My CVs
              {libraryCount > 0 && (
                <span className="text-xs bg-slate-800 rounded px-1.5 tabular-nums">{libraryCount}</span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        {view === "library" && (
          <Library
            onClose={() => setView("wizard")}
            onOpenTailored={openTailored}
            onUseOriginal={(e) => {
              restart();
              setParsed({ fileName: e.fileName, resume: e.resume, style: e.style, source: e.source });
              setView("wizard");
            }}
          />
        )}

        {view === "wizard" && (
        <>
        {step !== 4 && (
          <div className="mb-12 no-print">
            <Stepper currentStep={step} />
          </div>
        )}

        {step === 1 && (
          <UploadStep
            initialParsed={parsed}
            initialJobDescription={jobDescription}
            onComplete={(cv, jd) => {
              setParsed(cv);
              setJobDescription(jd);
              setStep(2);
            }}
          />
        )}

        {step === 2 && parsed && (
          <TailorStep
            resume={parsed.resume}
            jobDescription={jobDescription}
            onBack={() => setStep(1)}
            onComplete={(result) => {
              setTailored(result);
              setEdited(null); // drop stale edits when re-tailoring
              setSavedId(null); // a new tailoring is a new library entry
              setUnsaved(true);
              setStep(3);
            }}
          />
        )}

        {step === 3 && tailored && (
          <EditStep
            resume={edited ?? tailored.resume}
            originalResume={parsed?.resume ?? tailored.resume}
            keywords={tailored.keywords}
            changes={tailored.changes}
            suggestions={tailored.suggestions}
            onBack={() => setStep(1)}
            onComplete={(resume) => {
              setEdited(resume);
              setUnsaved(true);
              setStep(4);
            }}
          />
        )}

        {step === 4 && parsed && edited && tailored && (
          <PreviewStep
            resume={edited}
            originalResume={parsed.resume}
            keywords={tailored.keywords}
            originalStyle={parsed.style}
            source={parsed.source}
            templateId={templateId}
            onTemplateChange={(id) => {
              setTemplateId(id);
              setUnsaved(true);
            }}
            saved={savedId !== null && !unsaved}
            onSave={saveTailored}
            onBack={() => setStep(3)}
            onRestart={restart}
          />
        )}
        </>
        )}
      </main>
    </div>
  );
}
