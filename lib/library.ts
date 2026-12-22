"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";
import {
  ChangeSchema,
  JobInfoSchema,
  JobKeywordSchema,
  ResumeSchema,
  StyleSchema,
} from "./schema";
import { generateId } from "./resume";

/*
 * Saved CV library, kept in this browser's localStorage (nothing leaves the
 * machine). Two kinds of entries:
 *  - "original": an uploaded CV after Claude read it, so it can be reused
 *    for another job without uploading and parsing again;
 *  - "tailored": a finished, tailored CV together with the job it targets.
 */

const STORAGE_KEY = "cv-tailor.library.v1";

/**
 * Bump when the CV reader (parse prompt/schema) learns to capture more, e.g.
 * project groups or layout details. Saved uploads read by an older version
 * are dropped so the CV is read again instead of silently reusing a poorer
 * reading. Tailored CVs are kept: they are finished documents.
 */
export const PARSE_VERSION = 2;

const OriginalEntrySchema = z.object({
  kind: z.literal("original"),
  id: z.string(),
  savedAt: z.number(),
  parseVersion: z.number().default(1),
  fileName: z.string(),
  source: z.enum(["pdf", "docx", "pdf-text"]),
  resume: ResumeSchema,
  style: StyleSchema,
});

const TailoredEntrySchema = z.object({
  kind: z.literal("tailored"),
  id: z.string(),
  savedAt: z.number(),
  fileName: z.string(),
  source: z.enum(["pdf", "docx", "pdf-text"]),
  /** The CV as uploaded, for the "before" score and re-tailoring. */
  originalResume: ResumeSchema,
  style: StyleSchema,
  templateId: z.string(),
  jobDescription: z.string(),
  job: JobInfoSchema,
  keywords: z.array(JobKeywordSchema),
  changes: z.array(ChangeSchema),
  suggestions: z.array(z.string()),
  /** The final, edited CV. */
  resume: ResumeSchema,
});

const EntrySchema = z.discriminatedUnion("kind", [OriginalEntrySchema, TailoredEntrySchema]);

export type OriginalEntry = z.infer<typeof OriginalEntrySchema>;
export type TailoredEntry = z.infer<typeof TailoredEntrySchema>;
export type LibraryEntry = z.infer<typeof EntrySchema>;

// ── Store (module-level cache + listeners for useSyncExternalStore) ────────

const EMPTY: LibraryEntry[] = [];
let cache: LibraryEntry[] | null = null;
const listeners = new Set<() => void>();

function read(): LibraryEntry[] {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    // Drop anything that no longer matches the schema instead of crashing.
    cache = Array.isArray(raw)
      ? raw.flatMap((e) => {
          const r = EntrySchema.safeParse(e);
          if (!r.success) return [];
          if (r.data.kind === "original" && r.data.parseVersion < PARSE_VERSION) return [];
          return [r.data];
        })
      : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(entries: LibraryEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    throw new Error(
      "Could not save: browser storage is full. Delete some saved CVs and try again.",
    );
  }
  cache = entries;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keep several open tabs in sync.
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** All saved entries, newest first. Empty during server rendering. */
export function useLibrary(): LibraryEntry[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

// ── Mutations ──────────────────────────────────────────────────────────────

type NewEntry<T extends LibraryEntry> = Omit<T, "id" | "savedAt"> & { id?: string };

/**
 * Insert or update (when `id` matches an existing entry). Returns the id.
 * Originals are de-duplicated by file name + candidate name, so re-uploading
 * the same CV replaces the old copy instead of piling up.
 */
export function saveEntry<T extends LibraryEntry>(entry: NewEntry<T>): string {
  const entries = read();
  let id = entry.id;
  if (!id && entry.kind === "original") {
    const o = entry as unknown as NewEntry<OriginalEntry>;
    id = entries.find(
      (e) => e.kind === "original" && e.fileName === o.fileName && e.resume.name === o.resume.name,
    )?.id;
  }
  id ??= generateId(entry.kind === "original" ? "cv" : "tcv");
  const full = { ...entry, id, savedAt: Date.now() } as unknown as LibraryEntry;
  write([full, ...entries.filter((e) => e.id !== id)]);
  return id;
}

export function deleteEntry(id: string) {
  write(read().filter((e) => e.id !== id));
}

/** Short label for a tailored entry, e.g. "Backend Engineer · Acme". */
export function jobLabel(job: { title: string; company: string }): string {
  return [job.title, job.company].filter(Boolean).join(" · ") || "Untitled job";
}
