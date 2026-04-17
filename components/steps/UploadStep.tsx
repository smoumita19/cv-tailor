"use client";

import { useState, useRef, DragEvent, ChangeEvent } from "react";
import { Upload, FileText, X, ChevronRight, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface UploadStepProps {
  onComplete: (cvText: string, jobDescription: string) => void;
  initialJobDescription?: string;
}

export default function UploadStep({ onComplete, initialJobDescription = "" }: UploadStepProps) {
  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState(initialJobDescription);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => {
    const allowed = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    if (
      !allowed.includes(f.type) &&
      !f.name.endsWith(".pdf") &&
      !f.name.endsWith(".docx")
    ) {
      setError("Please upload a PDF or DOCX file.");
      return;
    }
    setError("");
    setFile(f);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
  };

  const handleSubmit = async () => {
    if (!file) {
      setError("Please upload your CV.");
      return;
    }
    if (!jobDescription.trim()) {
      setError("Please paste the job description.");
      return;
    }

    setIsParsing(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/parse-cv", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to parse CV.");
      onComplete(data.text, jobDescription.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto w-full space-y-8">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-white mb-2">Upload Your CV</h2>
        <p className="text-slate-400">
          Upload your existing CV and paste the job description you&apos;re
          targeting.
        </p>
      </div>

      {/* File Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
        className={cn(
          "relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-300",
          isDragging
            ? "border-violet-500 bg-violet-500/10"
            : file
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
        {file ? (
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 flex items-center justify-center">
              <FileText className="w-7 h-7 text-emerald-400" />
            </div>
            <div>
              <p className="text-white font-semibold">{file.name}</p>
              <p className="text-slate-400 text-sm mt-1">
                {(file.size / 1024).toFixed(1)} KB
              </p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setFile(null);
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
              <p className="text-white font-semibold">
                Drag & drop your CV here
              </p>
              <p className="text-slate-400 text-sm mt-1">
                or click to browse &mdash; PDF or DOCX supported
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Job Description */}
      <div className="space-y-2">
        <label className="block text-sm font-semibold text-slate-300 uppercase tracking-wider">
          Job Description
        </label>
        <textarea
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="Paste the full job description here — the more detail, the better the tailoring..."
          rows={8}
          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-slate-100 placeholder-slate-500 resize-none focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-all text-sm leading-relaxed"
        />
        <p className="text-slate-600 text-xs">
          {jobDescription.length} characters
        </p>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* CTA */}
      <button
        onClick={handleSubmit}
        disabled={isParsing}
        className="w-full py-4 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-white flex items-center justify-center gap-2 transition-all duration-200 text-lg"
      >
        {isParsing ? (
          <>
            <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Parsing CV...
          </>
        ) : (
          <>
            Continue <ChevronRight className="w-5 h-5" />
          </>
        )}
      </button>
    </div>
  );
}
