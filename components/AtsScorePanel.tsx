"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Check, ChevronDown, Gauge, X } from "lucide-react";
import type { JobKeyword, ResumeData } from "@/lib/types";
import { scoreResume, scoreTone, type KeywordHit } from "@/lib/ats";
import { cn } from "@/lib/utils";

interface Props {
  original: ResumeData;
  current: ResumeData;
  keywords: JobKeyword[];
  /** Start with the keyword list open. */
  defaultOpen?: boolean;
}

const TONE = {
  good: "text-emerald-400",
  ok: "text-amber-400",
  low: "text-red-400",
} as const;

/**
 * Before/after ATS keyword-match score. "Before" is the uploaded CV, "after"
 * is the CV as it stands now, so it updates live while editing.
 */
export default function AtsScorePanel({ original, current, keywords, defaultOpen = false }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const before = useMemo(() => scoreResume(original, keywords), [original, keywords]);
  const after = useMemo(() => scoreResume(current, keywords), [current, keywords]);

  if (keywords.length === 0) return null;

  const missing = after.hits.filter((h) => !h.found);
  const found = after.hits.filter((h) => h.found);

  return (
    <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
      <div className="flex items-center gap-2 text-white font-bold text-lg">
        <Gauge className="w-5 h-5 text-violet-400" /> ATS keyword match
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <ScoreRow
          title="Keyword match"
          hint="Job keywords that appear anywhere in your CV."
          before={before.score}
          after={after.score}
        />
        <ScoreRow
          title="Placement"
          hint="How many of them appear in your headline or profile, and in your most recent role."
          before={before.placement}
          after={after.placement}
        />
      </div>

      <p className="text-xs text-slate-500 mt-3">
        {`${after.requiredFound} of ${after.requiredTotal} must-have terms and ${found.length} of ${after.hits.length} terms overall appear in your CV. `}
        Required terms count double. A term found only in a skills list or an older role adds to the match but not to
        placement. These estimate how keyword-based ATS filters and recruiters scan a CV, not any specific vendor&apos;s score.
      </p>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="mt-3 flex items-center gap-1 text-sm text-violet-400 hover:text-violet-300"
        aria-expanded={open}
      >
        <ChevronDown className={cn("w-4 h-4 transition-transform", open && "rotate-180")} />
        {open ? "Hide" : "Show"} keywords
      </button>

      {open && (
        <div className="mt-4 space-y-4">
          {missing.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Missing: add only if you really have it
              </p>
              <div className="flex flex-wrap gap-2">
                {missing.map((h) => (
                  <Chip key={h.keyword.term} hit={h} />
                ))}
              </div>
            </div>
          )}
          {found.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Found</p>
              <div className="flex flex-wrap gap-2">
                {found.map((h) => (
                  <Chip key={h.keyword.term} hit={h} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function ScoreRow({
  title,
  hint,
  before,
  after,
}: {
  title: string;
  hint: string;
  before: number;
  after: number;
}) {
  const delta = after - before;
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
      <div className="text-sm font-semibold text-slate-200">{title}</div>
      <div className="text-xs text-slate-500 mb-3">{hint}</div>
      <div className="flex items-center gap-4">
        <ScoreNumber label="Original" value={before} />
        <ArrowRight className="w-5 h-5 text-slate-600" />
        <ScoreNumber label="Tailored" value={after} />
        {delta !== 0 && (
          <span
            className={cn(
              "text-sm font-semibold px-2 py-0.5 rounded-md",
              delta > 0 ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400",
            )}
          >
            {delta > 0 ? "+" : ""}
            {delta}
          </span>
        )}
      </div>
    </div>
  );
}

function ScoreNumber({ label, value }: { label: string; value: number }) {
  return (
    <div className="text-center">
      <div className={cn("text-3xl font-bold tabular-nums", TONE[scoreTone(value)])}>{value}</div>
      <div className="text-[11px] text-slate-500 uppercase tracking-wider">{label}</div>
    </div>
  );
}

function chipTitle({ keyword, found, inTop, inRecent }: KeywordHit): string | undefined {
  const lines: string[] = [];
  if (found) {
    const where = [inTop && "headline/profile", inRecent && "most recent role"].filter(Boolean);
    lines.push(where.length ? `Found in ${where.join(" and ")}` : "Found only in skills or older roles");
  }
  if (keyword.aliases.length) lines.push(`Also matches: ${keyword.aliases.join(", ")}`);
  return lines.length ? lines.join("\n") : undefined;
}

function Chip({ hit }: { hit: KeywordHit }) {
  const { keyword, found, inTop, inRecent } = hit;
  return (
    <span
      title={chipTitle(hit)}
      className={cn(
        "inline-flex items-center gap-1 text-xs px-2 py-1 rounded-md border",
        found
          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
          : "bg-slate-800 border-slate-700 text-slate-300",
      )}
    >
      {found ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-slate-500" />}
      {keyword.term}
      {found && !inTop && !inRecent && <span className="text-[10px] text-slate-500">skills only</span>}
      {keyword.importance === "required" && (
        <span className={cn("text-[10px] font-semibold", found ? "text-emerald-500" : "text-amber-400")}>
          required
        </span>
      )}
    </span>
  );
}
