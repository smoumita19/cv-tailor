"use client";

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  FileText,
  Upload,
  X,
} from "lucide-react";
import type { ResumeData, ResumeStyle } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PARSE_VERSION, saveEntry, useLibrary, type OriginalEntry } from "@/lib/library";

export interface ParsedCv {
  fileName: string;
  resume: ResumeData;
  style: ResumeStyle;
  source: "pdf" | "docx" | "pdf-text";
}

interface UploadStepProps {
  initialParsed: ParsedCv | null;
  initialJobDescription: string;
  onComplete: (cv: ParsedCv, jobDescription: string) => void;
}

const ACCEPTED = /\.(pdf|docx)$/i;

/**
 * Parsing starts as soon as a file is chosen, so the model can read the CV while
 * the user pastes the job description.
 */
export default function UploadStep({
  initialParsed,
  initialJobDescription,
  onComplete,
}: UploadStepProps) {
  const [parsed, setParsed] = useState<ParsedCv | null>(initialParsed);
  const [parsingName, setParsingName] = useState<string | null>(null);
  const [jobDescription, setJobDescription] = useState(initialJobDescription);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const savedCvs = useLibrary().filter((e): e is OriginalEntry => e.kind === "original");

  useEffect(() => () => abortRef.current?.abort(), []);

  const parseFile = async (file: File) => {
    if (!ACCEPTED.test(file.name)) {
      setError("Please upload a PDF or DOCX file.");
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError("");
    setParsed(null);
    setParsingName(file.name);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/parse-cv", {
        method: "POST",
        body: fd,
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to read the CV.");
      const cv: ParsedCv = { fileName: file.name, ...data };
      setParsed(cv);
      // Keep it in the library so it can be tailored again without re-parsing.
      try {
        saveEntry<OriginalEntry>({ kind: "original", parseVersion: PARSE_VERSION, ...cv });
      } catch {
        // Storage full: not fatal, the user can still continue.
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      if (abortRef.current === controller) setParsingName(null);
    }
  };

  const clearFile = () => {
    abortRef.current?.abort();
    setParsed(null);
    setParsingName(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) parseFile(f);
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) parseFile(f);
  };

  const canContinue = parsed !== null && jobDescription.trim() !== "";

  return (
    <div className="max-w-3xl mx-auto w-full space-y-8">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-white mb-2">Upload Your CV</h2>
        <p className="text-slate-400">
          Upload your CV and paste the job description you&apos;re targeting.
          Your layout and styling are detected so the tailored CV looks like
          yours.
        </p>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        onClick={() => !parsingName && fileInputRef.current?.click()}
        className={cn(
          "relative border-2 border-dashed rounded-2xl p-10 text-center transition-all duration-300",
          parsingName ? "cursor-wait" : "cursor-pointer",
          isDragging
            ? "border-violet-500 bg-violet-500/10"
            : parsed
              ? "border-emerald-500/50 bg-emerald-500/5"
              : "border-slate-700 bg-slate-900/50 hover:border-slate-500 hover:bg-slate-900",
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx"
          className="hidden"
          onChange={onFileChange}
        />

        {parsingName ? (
          <div className="flex flex-col items-center gap-3">
            <span className="w-10 h-10 border-2 border-violet-500/30 border-t-violet-400 rounded-full animate-spin" />
            <p className="text-white font-semibold">Reading {parsingName}…</p>
            <p className="text-slate-400 text-sm">
              Reading the content and layout. This usually takes
              under a minute, so you can paste the job description meanwhile.
            </p>
          </div>
        ) : parsed ? (
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7 text-emerald-400" />
            </div>
            <div>
              <p className="text-white font-semibold">{parsed.fileName}</p>
              <p className="text-slate-400 text-sm mt-1">
                {parsed.resume.name || "Unnamed"} ·{" "}
                {parsed.resume.experience.length} roles ·{" "}
                {parsed.style.layout.replace("-", " ")} layout
              </p>
            </div>
            <button
              type="button"
              aria-label="Remove file"
              onClick={(e) => {
                e.stopPropagation();
                clearFile();
              }}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-violet-500/20 flex items-center justify-center">
              <Upload className="w-7 h-7 text-violet-400" />
            </div>
            <div>
              <p className="text-white font-semibold">Drag & drop your CV here</p>
              <p className="text-slate-400 text-sm mt-1">
                or click to browse &mdash; PDF (best layout match) or DOCX
              </p>
            </div>
          </div>
        )}
      </div>

      {!parsed && !parsingName && savedCvs.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
            Or use a saved CV
          </p>
          <div className="flex flex-wrap gap-2">
            {savedCvs.slice(0, 6).map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => {
                  setError("");
                  setParsed({ fileName: e.fileName, resume: e.resume, style: e.style, source: e.source });
                }}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-violet-500 text-sm text-slate-300 hover:text-white transition-colors"
              >
                <FileText className="w-4 h-4 text-slate-500" />
                <span className="truncate max-w-56">{e.resume.name || e.fileName}</span>
                <span className="text-xs text-slate-500 truncate max-w-40">{e.fileName}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <label
          htmlFor="jd"
          className="block text-sm font-semibold text-slate-300 uppercase tracking-wider"
        >
          Job Description
        </label>
        <textarea
          id="jd"
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="Paste the full job description here — the more detail, the better the tailoring..."
          rows={10}
          maxLength={30000}
          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-slate-100 placeholder-slate-500 resize-y focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-all text-sm leading-relaxed"
        />
        <p className="text-slate-600 text-xs">
          {jobDescription.length.toLocaleString()} / 30,000 characters
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={() => parsed && onComplete(parsed, jobDescription.trim())}
        disabled={!canContinue}
        className="w-full py-4 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-white flex items-center justify-center gap-2 transition-all duration-200 text-lg"
      >
        {parsingName ? (
          <>
            <FileText className="w-5 h-5" /> Waiting for CV…
          </>
        ) : (
          <>
            Tailor my CV <ChevronRight className="w-5 h-5" />
          </>
        )}
      </button>
    </div>
  );
}
