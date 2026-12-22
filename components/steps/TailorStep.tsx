"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Clock, Sparkles } from "lucide-react";
import type { ResumeData, TailorResult } from "@/lib/types";

const MESSAGES = [
  "Analysing the job description...",
  "Matching your experience to the requirements...",
  "Rewording bullets in the job's language...",
  "Reordering for relevance...",
  "Tailoring your summary...",
  "Double-checking nothing was invented...",
];

interface TailorStepProps {
  resume: ResumeData;
  jobDescription: string;
  onComplete: (result: TailorResult) => void;
  onBack: () => void;
}

export default function TailorStep({
  resume,
  jobDescription,
  onComplete,
  onBack,
}: TailorStepProps) {
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  // Keep the latest callback without re-triggering the request effect.
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const run = useCallback(
    async (signal: AbortSignal) => {
      try {
        const res = await fetch("/api/tailor-cv", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resume, jobDescription }),
          signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to tailor CV.");
        onCompleteRef.current(data as TailorResult);
      } catch (err) {
        if (signal.aborted) return;
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    },
    [resume, jobDescription],
  );

  // Aborting on cleanup also stops the server-side Claude process, and makes
  // React StrictMode's double-invoke in dev harmless (no duplicate requests).
  useEffect(() => {
    const controller = new AbortController();
    const timer = setInterval(() => setElapsed((s) => s + 1), 1000);
    run(controller.signal);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [run, attempt]);

  const retry = () => {
    setError("");
    setElapsed(0);
    setAttempt((a) => a + 1);
  };

  if (error) {
    return (
      <div className="max-w-xl mx-auto text-center space-y-6">
        <div className="w-16 h-16 mx-auto rounded-full bg-red-500/20 flex items-center justify-center">
          <AlertCircle className="w-8 h-8 text-red-400" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Tailoring Failed</h2>
          <p className="text-slate-400 text-sm leading-relaxed">{error}</p>
        </div>
        <div className="flex gap-3 justify-center">
          <button
            type="button"
            onClick={onBack}
            className="px-6 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl font-semibold text-slate-300 hover:text-white transition-colors"
          >
            ← Back
          </button>
          <button
            type="button"
            onClick={retry}
            className="px-6 py-3 bg-violet-600 hover:bg-violet-500 rounded-xl font-semibold text-white transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const messageIndex = Math.floor(elapsed / 6) % MESSAGES.length;

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-10">
      <div className="relative w-28 h-28 flex items-center justify-center">
        <div
          className="absolute inset-0 rounded-full border-2 border-violet-500/20 animate-ping"
          style={{ animationDuration: "2s" }}
        />
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
          <Sparkles className="w-9 h-9 text-white" />
        </div>
      </div>

      <div className="text-center space-y-3">
        <h2 className="text-2xl font-bold text-white">Tailoring Your Resume</h2>
        <p className="text-slate-400 text-base">{MESSAGES[messageIndex]}</p>
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-1.5 text-slate-500 text-sm">
          <Clock className="w-3.5 h-3.5" />
          <span>
            {Math.floor(elapsed / 60) > 0 && `${Math.floor(elapsed / 60)}m `}
            {elapsed % 60}s
          </span>
        </div>
        {elapsed > 20 && (
          <p className="text-slate-600 text-xs text-center max-w-xs">
            This usually takes 30–90 seconds. Please keep this tab open.
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={onBack}
        className="text-slate-600 hover:text-slate-400 text-sm transition-colors"
      >
        ← Cancel
      </button>
    </div>
  );
}
