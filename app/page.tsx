"use client";

import { useState } from "react";
import Stepper from "@/components/Stepper";
import UploadStep from "@/components/steps/UploadStep";
import TailorStep from "@/components/steps/TailorStep";
import EditStep from "@/components/steps/EditStep";
import PreviewStep from "@/components/steps/PreviewStep";
import { ResumeData, WizardStep } from "@/lib/types";
import { Sparkles } from "lucide-react";

export default function Home() {
  const [step, setStep] = useState<WizardStep>(1);
  const [cvText, setCvText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [tailoredResume, setTailoredResume] = useState<ResumeData | null>(null);
  const [editedResume, setEditedResume] = useState<ResumeData | null>(null);

  const handleUploadComplete = (cv: string, jd: string) => {
    setCvText(cv);
    setJobDescription(jd);
    setStep(2);
  };

  const handleTailorComplete = (resume: ResumeData) => {
    setTailoredResume(resume);
    setEditedResume(null); // clear any stale edit when re-tailoring
    setStep(3);
  };

  const handleEditComplete = (resume: ResumeData) => {
    setEditedResume(resume);
    setStep(4);
  };

  const handleRestart = () => {
    setStep(1);
    setCvText("");
    setJobDescription("");
    setTailoredResume(null);
    setEditedResume(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Hero header */}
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
          <span className="text-slate-500 text-xs hidden sm:block">
            Powered by Ollama • Runs locally
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        {/* Stepper — hidden on step 4 preview */}
        {step !== 4 && (
          <div className="mb-12">
            <Stepper currentStep={step} />
          </div>
        )}

        {/* Step panels */}
        {step === 1 && (
          <UploadStep
            onComplete={handleUploadComplete}
            initialJobDescription={jobDescription}
          />
        )}

        {step === 2 && cvText && (
          <TailorStep
            cvText={cvText}
            jobDescription={jobDescription}
            onComplete={handleTailorComplete}
            onBack={() => setStep(1)}
          />
        )}

        {step === 3 && tailoredResume && (
          <EditStep
            resume={editedResume ?? tailoredResume}
            onComplete={handleEditComplete}
            onBack={() => setStep(2)}
          />
        )}

        {step === 4 && editedResume && (
          <PreviewStep
            resume={editedResume}
            onRestart={handleRestart}
            onBack={() => setStep(3)}
          />
        )}
      </main>
    </div>
  );
}
