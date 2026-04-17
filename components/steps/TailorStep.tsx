"use client";

import { useEffect, useState, useRef } from "react";
import { Sparkles, AlertCircle, Clock } from "lucide-react";
import { ResumeData } from "@/lib/types";

const MESSAGES = [
  "Reading your CV...",
  "Analysing the job description...",
  "Matching skills and keywords...",
  "Rewriting bullet points with action verbs...",
  "Tailoring your professional summary...",
  "Optimising for ATS parsers...",
  "Finalising your tailored resume...",
];

interface TailorStepProps {
  cvText: string;
  jobDescription: string;
  onComplete: (resume: ResumeData) => void;
  onBack: () => void;
}

export default function TailorStep({
  cvText,
  jobDescription,
  onComplete,
  onBack,
}: TailorStepProps) {
  const [messageIndex, setMessageIndex] = useState(0);
  const [error, setError] = useState("");
  const [retrying, setRetrying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startTimer = () => {
    setElapsed(0);
    timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
  };
  const stopTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const runTailor = async () => {
    setError("");
    setRetrying(false);
    startTimer();
    try {
      const res = await fetch("/api/tailor-cv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvText, jobDescription }),
        // No AbortSignal — let the server finish however long it takes
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to tailor CV.");
      onComplete(data.resume);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      stopTimer();
    }
  };

  useEffect(() => {
    runTailor();
    return () => stopTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cycle loading messages
  useEffect(() => {
    if (error) return;
    const interval = setInterval(() => {
      setMessageIndex((i) => (i + 1) % MESSAGES.length);
    }, 2200);
    return () => clearInterval(interval);
  }, [error]);

  const formatElapsed = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
  };

  if (error) {
    return (
      <div className="max-w-xl mx-auto text-center space-y-6">
        <div className="w-16 h-16 mx-auto rounded-full bg-red-500/20 flex items-center justify-center">
          <AlertCircle className="w-8 h-8 text-red-400" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">
            Tailoring Failed
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed">{error}</p>
        </div>

        {/* Recommended fix: Groq */}
        <div className="p-4 bg-violet-500/10 border border-violet-500/40 rounded-xl text-left text-sm space-y-3">
          <p className="font-semibold text-violet-300 text-base">
            ⚡ Recommended fix — use Groq (free, 2-5 seconds)
          </p>
          <ol className="space-y-2 text-slate-300 list-decimal list-inside">
            <li>
              Go to{" "}
              <a
                href="https://console.groq.com"
                target="_blank"
                className="text-violet-400 underline"
              >
                console.groq.com
              </a>{" "}
              and sign up free
            </li>
            <li>Create an API key (takes 30 seconds)</li>
            <li>
              Run in your terminal:
              <pre className="mt-1 bg-slate-900 rounded p-2 text-xs text-violet-300 overflow-auto">
                {
                  "echo 'GROQ_API_KEY=paste_key_here' > /Users/moumitasen/Resume/cv-tailor/.env.local"
                }
              </pre>
            </li>
            <li>
              Restart the dev server:{" "}
              <code className="bg-slate-900 px-1 rounded text-violet-300">
                npm run dev
              </code>
            </li>
          </ol>
        </div>

        {/* Ollama fallback info */}
        <div className="p-4 bg-slate-900 rounded-xl text-left text-sm text-slate-500 border border-slate-800">
          <p className="font-semibold text-slate-400 mb-2">
            Or keep using Ollama (slow on MacBook Air):
          </p>
          <ul className="space-y-1 list-disc list-inside">
            <li>
              Run{" "}
              <code className="text-violet-300 bg-slate-800 px-1 rounded">
                ollama serve
              </code>
            </li>
            <li>
              Use{" "}
              <code className="text-violet-300 bg-slate-800 px-1 rounded">
                ollama pull llama3.2:1b
              </code>{" "}
              (smallest/fastest)
            </li>
          </ul>
        </div>
        <div className="flex gap-3 justify-center">
          <button
            onClick={onBack}
            className="px-6 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl font-semibold text-slate-300 hover:text-white transition-colors"
          >
            ← Back
          </button>
          <button
            onClick={() => {
              setRetrying(true);
              runTailor();
            }}
            disabled={retrying}
            className="px-6 py-3 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 rounded-xl font-semibold text-white transition-colors"
          >
            {retrying ? "Retrying..." : "Try Again"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-10">
      {/* Animated rings */}
      <div className="relative w-28 h-28 flex items-center justify-center">
        <div
          className="absolute inset-0 rounded-full border-2 border-violet-500/20 animate-ping"
          style={{ animationDuration: "2s" }}
        />
        <div
          className="absolute inset-2 rounded-full border-2 border-violet-500/30 animate-ping"
          style={{ animationDuration: "2.5s" }}
        />
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
          <Sparkles className="w-9 h-9 text-white" />
        </div>
      </div>

      {/* Message */}
      <div className="text-center space-y-3">
        <h2 className="text-2xl font-bold text-white">Tailoring Your Resume</h2>
        <p
          key={messageIndex}
          className="text-slate-400 text-base transition-all duration-500 animate-pulse"
        >
          {MESSAGES[messageIndex]}
        </p>
      </div>

      {/* Progress dots */}
      <div className="flex gap-2">
        {MESSAGES.map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all duration-500 ${
              i === messageIndex
                ? "w-6 bg-violet-500"
                : i < messageIndex
                  ? "w-1.5 bg-violet-800"
                  : "w-1.5 bg-slate-700"
            }`}
          />
        ))}
      </div>

      {/* Elapsed time + patience note */}
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-1.5 text-slate-500 text-sm">
          <Clock className="w-3.5 h-3.5" />
          <span>{formatElapsed(elapsed)}</span>
        </div>
        {elapsed > 15 && (
          <p className="text-slate-600 text-xs text-center max-w-xs">
            This typically takes 30–60 seconds. Please keep this tab open.
          </p>
        )}
      </div>

      <button
        onClick={onBack}
        className="text-slate-600 hover:text-slate-400 text-sm transition-colors"
      >
        ← Back to Upload
      </button>
    </div>
  );
}
