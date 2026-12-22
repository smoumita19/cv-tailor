<div align="center">

# 🎯 CV TAILOR

### Same you. Better fit.

You have one CV and forty job ads.<br>
Each one wants to hear it in its own words.

**CV Tailor rewrites your CV for one job description at a time. It keeps your layout and your facts, and shows you how well it now matches.**

</div>

- 🪞 **Looks like your CV.** It reads your PDF's layout, colours, fonts and section order, then renders the tailored version the same way
- ✍️ **Speaks the job's language.** It rewrites your profile and rephrases bullets in the job's terms, and moves the most relevant ones to the top
- 🙅 **Never makes things up.** No invented metrics, skills, titles or dates. Gaps become suggestions, for you to add only if they're true
- 📊 **Shows the score.** Keyword match and placement, before and after, updating as you edit
- 🧾 **Real text, no tricks.** No hidden keywords or white text. The PDF has selectable text that ATS parsers can read
- 🗂️ **Remembers your CVs.** Every upload and tailored version is saved in your browser, ready to reuse

> **Early days (v0.1).** Runs on your own machine with your own Claude login or a free Groq key. Not hosted anywhere.

## Get it

You need [Git](https://git-scm.com), [Node.js 20+](https://nodejs.org), Google Chrome or Microsoft Edge (for PDF export), and one of these to do the AI part:

- 🟣 **[Claude Code](https://docs.claude.com/en/docs/claude-code)**, signed in (run `claude` once). Best results: it looks at your PDF, so it can copy your layout
- ⚡ **A [Groq](https://console.groq.com/keys) API key.** Free to start and fast. It reads your PDF as text only, so the tailored CV uses a built-in template's look instead of yours

```sh
git clone https://github.com/smoumita19/cv-tailor.git
cd cv-tailor
npm install
cp .env.example .env.local   # Groq users: add GROQ_API_KEY here
npm run dev
```

Open http://localhost:3000, then:

1. **Upload** your CV as PDF (best) or DOCX.
2. **Paste** the job description.
3. **Review** what changed, edit anything, and watch the score.
4. **Download** a PDF or plain text, in your original layout or a built-in template.

## How the score works

While tailoring, Claude lists the job's keywords: skills, tools, certifications and domain terms. It marks each one as required or preferred and adds exact synonyms (Kubernetes / k8s). The scoring itself runs in your browser with plain whole-word matching, so the original and tailored CV are measured with exactly the same yardstick.

| Score | What it measures |
|---|---|
| 🔎 **Keyword match** | How many of the job's keywords appear anywhere in your CV. Required ones count double |
| 📍 **Placement** | How many appear in your headline or profile, and in your most recent role, where recruiters and ATS rankers look first. A keyword that only sits in your skills list scores 0 here |

Tailoring mostly moves and rewords what you already have, so **placement** is the number that usually goes up. **Keyword match** only rises when you add a term you really have. CV Tailor won't add it for you.

### Honest limits

- 🧮 These scores estimate keyword-based screening. They don't predict any specific ATS vendor's score
- 📄 DOCX files carry structure but not looks, so colours and fonts fall back to plain defaults
- ⚡ With Groq, only your PDF's text is read, not its design, so "Original layout" falls back to plain defaults. Smaller models also follow the "don't invent anything" rules less reliably, so read the changes before you send it
- 🔑 The Claude option uses your own login through the CLI, so it's for running locally. A hosted version would need the Anthropic API instead
- 💾 Saved CVs live in your browser's localStorage. Clearing site data clears them

## Settings

All optional, in `.env.local`:

| Variable | Default | What it does |
|---|---|---|
| `LLM_PROVIDER` | see below | `claude` or `groq`. If unset: Groq when `GROQ_API_KEY` is set, otherwise Claude |
| `GROQ_API_KEY` | none | Your Groq key. Setting it switches to Groq unless `LLM_PROVIDER=claude` |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | Any Groq chat model. Ones without JSON-schema support fall back to plain JSON mode |
| `GROQ_TIMEOUT_MS` | `180000` | Gives up on a Groq call after this long |
| `CLAUDE_BIN` | `claude` | Path to the Claude Code CLI |
| `CLAUDE_MODEL` | `sonnet` | Model passed to `claude --model` |
| `CLAUDE_TIMEOUT_MS` | `480000` | Gives up on a Claude call after this long |
| `CHROME_PATH` | auto-detect | Chrome or Chromium used for PDF export |

## Join in

Did a CV come out looking nothing like the original, or did the tailoring stretch the truth? [Open an issue](https://github.com/smoumita19/cv-tailor/issues) with what happened. Those are the most useful bug reports there are.

Want to poke around? Here's the map:

| Path | What it does |
|---|---|
| `lib/server/prompts.ts` | Parse and tailor prompts, including the truthfulness rules |
| `lib/server/ai.ts` | Picks Claude or Groq |
| `lib/server/claude.ts` | Runs the Claude CLI headless and validates its structured output |
| `lib/server/groq.ts` | Calls Groq's API, validates the JSON and gives the model one chance to fix it |
| `lib/schema.ts` | Zod schemas for CV content, style and Claude's answers |
| `app/api/parse-cv` | Reads a PDF (Claude looks at it; for Groq its text is extracted with unpdf) or DOCX (via mammoth) |
| `app/api/tailor-cv` | Tailors the CV to a job description |
| `app/api/export-pdf` | Prints the preview to PDF with headless Chrome (JS off, network blocked) |
| `lib/ats.ts` | Keyword match and placement scoring |
| `lib/style.ts`, `components/ResumeTemplate.tsx` | Style handling and the one template that renders every layout |
| `lib/library.ts`, `components/Library.tsx` | The saved-CVs library |

```sh
npm run dev
npm run lint
npx tsc --noEmit
```

<div align="center">
<br>

**Made for people who have rewritten the same CV forty times.**

<sub>[MIT License](LICENSE)</sub>

</div>
