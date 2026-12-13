# NSCT 2027 Prep — Implementation Plan

BYOK (bring-your-own-key) exam-preparation web app for the **National Skill Competency Test (NSCT) 2027**, Pakistan.
Zero server-side AI cost, zero database, zero accounts. All AI runs on the student's own API key; all study data lives in their browser.

---

## 0. Locked decisions

| Area | Decision | Why |
|---|---|---|
| Repo | `D:\nsct-prep` (new git repo, separate from the 3 GB content repo) | Keeps content repo clean; app deploys independently |
| Framework | Next.js 16.5 App Router, React 19.3, TypeScript, Tailwind CSS 4.3, shadcn/ui | Static-first, RSC for content, route handlers only as AI proxy |
| Content source | `EngrAhmadHsn/NSCT-Course-Content` (public) | Already published; raw URLs work |
| PDF delivery | Client-side **pdf.js** rendering, fetched from `raw.githubusercontent.com` | Raw sends `X-Frame-Options: deny` + `application/octet-stream`, so iframes cannot embed it. CORS is `*` and `Accept-Ranges: bytes` (206 verified), so pdf.js can stream even the 55 MB handouts |
| Generated content | Build script emits JSON into `public/content/**`, **committed** | Static hosting needs no runtime content fetch; content updates = rerun script + commit |
| BYOK storage | `localStorage` for keys/settings (sync, inspectable, `useSyncExternalStore`) | Simple, no server, user can clear it |
| Study data | **Dexie 4.4** (IndexedDB) + `dexie-react-hooks` `useLiveQuery` | Progress, quiz history, review deck, chat threads |
| AI proxy | 3 stateless route handlers; key passed per request in a custom header | Avoids browser→provider CORS; server never stores or logs keys |
| Search | **MiniSearch 7** per course, built in a Web Worker, lazily loaded | No vector DB; ~1 MB of chunks per course is too heavy to index up front |
| Static MCQs | Parsed from existing quiz PDFs, each item carries an `answerConfidence` | Only 72 of 353 quiz PDFs expose a machine-readable answer (measured) |
| AI MCQs | `generateObject` with a Zod schema on the user's key | Fresh, blueprint-tagged questions on demand |

### Verified content facts (measured 13 Dec 2026)

- 40 course folders; **997** chapter PDFs; **24** `full_handout.pdf`; **1896** PDFs total; **217** Markdown notes; 34 `.docx`, 33 `.doc`.
- 21 courses have chapter splits; 3 slide-format handouts stay unsplit; 16 courses have no VU handout.
- Extractable text across all PDFs ≈ **36 M characters** (~9 M tokens) — far too much to send to a model, which is exactly why retrieval must be local.
- Of **353** `quizzes-mcqs` PDFs: **48** are scanned images with no text layer; **72** expose a detectable answer (54 via trailing-dot markers, 19 via answer keys); **105** expose a/b/c/d options.
- Framework PDF parses to 40 NSCT course entries with CLOs, outlines, credit hours, prerequisites and programme (already parsed in `.qoder-state/manifest.json`).

### Exam blueprint (from the framework PDF — drives the mock exam)

- One sitting, **2 h 30 min**. **Part A** = 2 h, ~50–70 MCQs, four options, single best answer, no negative marking, CBT.
- **Section I** — 10 Computing Core courses, 10 % each of Section I; Section I = **75 %** of Part A.
- **Section II** — the candidate's 3 Domain Core courses, 8.33 % of Part A each (**25 %** total).
- Cognitive levels: Understand 25 %, Apply 30 %, Analyze 25 %, Evaluate 20 %.
- Graduate Attributes: GA2 40 %, GA3 25 %, GA4 17 %, GA5 18 %.
- 10 industry competencies (code reading/debugging, performance & capacity estimation, software & system design, data management & SQL, secure engineering, AI/ML practice, networking & operations, process/testing/tooling, concurrency & synchronisation, algorithmic problem solving).
- **Part B** — 30 min prompt-writing task, 300–600 words, 100 marks, five criteria (C1 20, C2 25, C3 25, C4 20, C5 10) scored 0–4, bands: 80–100 Distinguished, 65–79 Proficient, 50–64 Competent, 0–49 Not yet competent. The framework ships a **judge prompt and JSON output schema** — we can run it on the student's own key.

---

## 1. Phase 1 — research synthesis → design rules

Sources: Khanmigo, ChatGPT Study Mode, NotebookLM, Quizlet, Duolingo, Anki (full report with links kept in `docs/research/ux-patterns.md`).

**Mechanics worth stealing**

- *Khanmigo* — answer-withholding Socratic tutor; a hint ladder that ends in a worked answer.
- *ChatGPT Study Mode* — goal-first opener, small steps, probes reasoning, in-session knowledge checks.
- *NotebookLM* — answers only from the selected sources; inline citations that jump to the passage; explicit source scope.
- *Quizlet* — adaptive difficulty inside a session, distractors that teach, session ends on mastery not on a timer.
- *Duolingo* — instant feedback, missed items replayed at lesson end, review of decaying skills.
- *Anki* — retrieval before reveal, self-grading with the next interval printed on the button, keyboard-only flow.

**Design rules the app must obey**

1. The tutor never states the answer first: one guiding question, reveal only after the learner commits.
2. Each wrong attempt earns one smaller sub-question; the third failure reveals the worked answer.
3. Every session opens with goal + level, then a short visible plan.
4. Answers come only from the syllabus/notes/chapters in scope; if it is not there, say "not in your sources".
5. A scope chip names the active documents; every claim carries a citation chip that opens the source passage.
6. One question per screen — no feeds, badges, leaderboards or notifications inside a session.
7. Mix MCQ early and typed answers later; difficulty ramps; the session ends on mastery.
8. Immediate feedback after each answer: the correct answer plus one line of reasoning.
9. Missed items enter a review deck, are re-asked at lesson end, then scheduled at increasing intervals.
10. Rating buttons show the next interval and are fully keyboard-driven.
11. The only progress number is today's due count. Streaks are optional, with a free automatic grace day — no hearts, no XP grinding, no guilt notifications.
12. Nothing in the core loop is paywalled or gated behind an account.

**Explicitly not copying**: audio overviews, creative report formats, hearts/XP loss-aversion loops, district-scale teacher tooling, chat-history summarisation (BYOK privacy).

---

## 2. Data schema

### Generated content (`public/content/`)

```
public/content/
  manifest.json                 # build meta + course list + counts
  framework.json                # NSCT blueprint: sections, weights, cognitive levels, GAs, competencies, Part B rubric
  courses/<COURSE_KEY>/
    index.json                  # course detail: NSCT metadata, chapters, notes, supplements, inventory
    chunks.json                 # [{ id, text, sourceType, sourceRef, page?, heading? }]
    mcqs.json                   # [{ id, stem, options[4], answerIndex|null, explanation?, source, answerConfidence }]
    notes/<slug>.md             # verbatim Markdown notes (missing_topics / updated_content / legacy_idioms / playlists)
```

`COURSE_KEY` = the NSCT course id (`CORE01`, `AI02`, …) so the app is keyed by the exam blueprint, not by VU folder names.

```ts
type CourseIndex = {
  courseId: string;            // 'CORE01'
  nsctTitle: string;
  programme: string;           // 'Computing Core' | 'BS Artificial Intelligence' | …
  section: 'I' | 'II';
  appendix: string;            // 'A'..'K'
  creditHours: string;
  prerequisites: string;
  clos: { id: string; text: string; bloom?: string }[];
  outline: string;
  outlineTopics: string[];
  vuCode: string;              // 'CS201'
  vuTitle: string;
  folder: string;              // 'CS201_Programming_Fundamentals'
  handout: null | { kind: 'chapters' | 'full'; pages?: number; url: string; bytes: number };
  chapters: { n: number; lecture: number; title?: string; file: string; url: string; bytes: number; pages?: number }[];
  notes: { slug: string; kind: 'missing_topics' | 'updated_content' | 'legacy_idioms' | 'playlists'; title: string; path: string; priority: 'high' | 'normal'; bytes: number }[];
  supplements: { term: 'midterm' | 'final-term'; category: 'quizzes-mcqs' | 'short-notes' | 'past-papers'; file: string; url: string; bytes: number }[];
  counts: { chapters: number; notes: number; mcqs: number; chunks: number };
  rawBaseUrl: string;          // GitHub raw prefix for this course folder
};

type Chunk = {
  id: string;                  // 'CORE01:ch12:p3:c2'
  text: string;
  sourceType: 'chapter' | 'note' | 'supplement' | 'syllabus';
  sourceRef: string;           // file path relative to the course folder
  page?: number;               // 1-based page inside the PDF
  heading?: string;            // nearest Markdown/section heading
};

type Mcq = {
  id: string;
  stem: string;
  options: [string, string, string, string];
  answerIndex: number | null;  // null = unverified, not usable for graded practice
  explanation?: string;
  source: string;              // source PDF path
  answerConfidence: 'marker' | 'answer-key' | 'unknown';
  term: 'midterm' | 'final-term';
};
```

### Client database (Dexie)

```ts
db.version(1).stores({
  progress: 'courseId, updatedAt',           // { courseId, chaptersDone: string[], notesRead: string[], lastOpened }
  quizAttempts: '++id, courseId, mode, startedAt',   // per-session summary + per-question results
  reviewDeck: 'mcqId, dueAt, courseId',       // { mcqId, ease, intervalDays, reps, lapses, dueAt }
  chatThreads: '++id, courseId, updatedAt',   // { id, courseId, scope, messages: UIMessage[] }
  bookmarks: '++id, kind, ref, createdAt',
  usageLog: '++id, startedAt'                 // { provider, model, inputTokens, outputTokens, estCostUsd, feature }
});
```

### Settings (`localStorage`, via `useSyncExternalStore`)

```ts
type Settings = {
  provider: 'openai' | 'anthropic' | 'google' | 'openrouter' | 'groq';
  model: string;
  keys: Partial<Record<ProviderId, string>>;   // never sent anywhere but the provider, via our proxy header
  examProfile: { programme: string; courseIds: string[] };  // which Section II paper
  ui: { theme: 'system' | 'light' | 'dark'; reduceMotion: boolean };
};
```

---

## 3. Workstreams

Each workstream is independently verifiable. Implement in order; later ones depend on earlier ones.

### WS0 — Bootstrap & guardrails
**Deliver**: Next 16 + TS + Tailwind 4 + shadcn scaffold, ESLint/Prettier, path aliases, base theme tokens, `docs/` (this plan + research notes), `.gitignore`, README with run instructions, and the React guardrails encoded as an ESLint rule set (`react-hooks/exhaustive-deps` on, plus a custom check that fails on `useEffect` used for fetch/state-sync).
**Accept**: `npm run build` and `npm run lint` pass on an empty app.

### WS1 — Content index pipeline
**Deliver**: `scripts/build-content.mjs` (+ TS types) that
1. reads the framework snapshot (committed from `.qoder-state`: course map, CLOs, outlines, status) — re-parsing the PDF is out of scope;
2. walks `courses/<folder>/` handling every variation (chapters vs full handout vs none; supplements; notes);
3. extracts PDF text (prefers `pdftotext -layout`, falls back to `unpdf`), with an incremental cache keyed by path+size+mtime;
4. chunks text (~900 chars, 120 overlap, page-aware) into `chunks.json`;
5. parses quiz PDFs into `mcqs.json` with `answerConfidence`;
6. emits `manifest.json` + `framework.json`, and copies Markdown notes verbatim.
**Accept**: `npm run content:build` produces all 40 course bundles; a report lists counts per course and flags unparsed PDFs; re-running with no source changes is a no-op.

### WS2 — Client data layer
**Deliver**: Dexie schema + typed helpers, `useLiveQuery` hooks, settings store on `localStorage` with `useSyncExternalStore`, export/import of all local data as JSON, "erase everything" control.
**Accept**: progress survives reload; clearing site data erases it; no `useEffect` state sync anywhere.

### WS3 — BYOK engine
**Deliver**: provider registry (OpenAI, Anthropic, Gemini, OpenRouter, Groq via `@ai-sdk/openai-compatible`), settings modal (paste key, pick model, **test connection**), and three route handlers:
- `POST /api/ai/chat` — streaming (`streamText` → `createUIMessageStreamResponse`)
- `POST /api/ai/object` — structured output (`generateObject` + Zod)
- `POST /api/ai/test` — minimal ping returning model + latency
Keys arrive in `x-nsct-key`, provider/model in the body. Handlers are stateless, `dynamic = 'force-dynamic'`, `Cache-Control: no-store`, same-origin check, and **never log or persist** the key. Token usage is returned to the client for the cost tracker.
**Accept**: a real key works end to end for all five providers; an invalid key shows a clear error; no key material appears in server logs or responses.

### WS4 — Course & syllabus explorer
**Deliver**: course grid grouped by Section I / Section II programme, syllabus page (CLOs, outline, weights, GA/cognitive-level context), course page with chapter list + note list + supplements, split view of rendered Markdown beside the pdf.js viewer, chapter completion tracking, high-priority badges on `missing_topics` / `updated_content`.
**Accept**: all 40 courses render; a course with no handout degrades to notes + supplements; chapter completion persists; PDF opens at the right page.

### WS5 — Local context retrieval
**Deliver**: MiniSearch index per course built in a Web Worker from `chunks.json`, query → top-k chunks with a token budget, citation objects that resolve to (file, page), and a "context preview" so the student can see exactly what will be sent.
**Accept**: retrieval returns relevant chunks for sample queries across several courses; the injected context stays under a configurable token budget; the preview shows the real payload.

### WS6 — AI study tutor
**Deliver**: split-screen chat grounded in the active chapter/note, scope chip, citation chips, one-click actions ("Summarize key formulas/concepts", "Explain legacy vs. updated syllabus", "Quiz me on this lecture"), Socratic rules enforced in product logic (hint ladder, reveal-after-commit), token/cost counter per session, threads persisted to Dexie.
**Accept**: answers cite sources; "not in your sources" appears when retrieval finds nothing; the tutor withholds answers per the rules; usage counter increments accurately.

### WS7 — Quiz & spaced repetition
**Deliver**: offline practice from `mcqs.json` (only `answerConfidence != 'unknown'` items are graded), AI-generated MCQs (blueprint-tagged: cognitive level, GA, competency) with explanations, immediate feedback, end-of-session replay of misses, review deck with interval scheduling and keyboard-driven rating buttons showing the next interval.
**Accept**: a session works with no API key (static mode); AI mode produces schema-valid questions; missed items resurface; review deck survives reload.

### WS8 — Mock exam simulator + Part B
**Deliver**: timed Part A assembled to the blueprint (Section I 10 courses weighted 10 % each, Section II from the student's chosen programme, cognitive-level mix 25/30/25/20, GA mix 40/25/17/18), score breakdown by course / cognitive level / GA / competency, weak-area recommendations, and a **Part B prompt-writing simulator** that runs the framework's own judge prompt + JSON schema against the student's draft using their key, then re-computes marks, band and GA attainment locally (never trusting model arithmetic).
**Accept**: a full mock runs in 2 h with a timer, question palette and review flags; results persist; Part B returns per-criterion levels, evidence quotes and a band, with client-side recomputation.

### WS9 — Onboarding, polish, verification
**Deliver**: first-run onboarding (key setup, programme selection, tour), empty/loading/error states, keyboard shortcuts, dark mode, reduced motion, accessibility pass (focus order, contrast, ARIA), performance pass (lazy workers, no layout shift), README + deployment notes, end-to-end smoke test script.
**Accept**: a new user can go from zero to a grounded tutor answer in under two minutes; a11y checks pass; the app works with JS-heavy routes on a mid-range laptop.

---

## 4. React & Next.js guardrails (apply to every workstream)

- **No `useEffect` for state sync or data fetching.** Derive values during render (`useMemo` only when genuinely expensive). Trigger side effects in event handlers.
- **External stores**: `useSyncExternalStore` for `localStorage` settings; Dexie `useLiveQuery` for IndexedDB. Never `useEffect` + `useState` mirroring.
- **Reset state with `key`**: switching course/chapter/question remounts via a unique `key` instead of an effect that resets state.
- **Effects only for real external synchronisation** (keyboard shortcuts, PDF scroll listeners, worker lifecycle), always with cleanups; use `useEffectEvent` (React 19.2) where the effect must not re-subscribe.
- **Server Components by default**; `"use client"` only where interactivity requires it. Content pages are statically generated with `generateStaticParams`.
- **Route handlers** are thin proxies: no database, no logging of request headers, no caching.

---

## 5. Risks & open questions

| Risk | Mitigation |
|---|---|
| Static MCQ parsing is noisy (only 72/353 files have answers) | Confidence field + review queue; unverified items feed AI mode instead of graded practice |
| 48 scanned quiz PDFs have no text layer | Out of scope for OCR; excluded from the bank and listed in the build report |
| 55 MB handouts | pdf.js with HTTP range requests; viewer loads pages progressively |
| Client-side index size | Per-course lazy loading in a Web Worker; never a single global index |
| Key leakage | Keys only in `localStorage`; proxy handlers never log headers; same-origin check; no analytics |
| Framework data lives in gitignored `.qoder-state` | Snapshot the parsed framework JSON into this repo as a committed input |
| Model IDs drift | Provider model lists are user-editable, with curated defaults refreshed per release |

**Open questions to confirm later**: whether to include past papers in the chunk index (large, but exam-realistic); whether to re-parse CLO Bloom levels from the framework PDF; hosting target (Vercel static vs self-hosted).

---

## 6. Verification strategy

- `npm run lint` + `npm run typecheck` + `npm run build` after every workstream.
- Content pipeline: deterministic report (counts, unparsed files, MCQ confidence split) committed alongside the output.
- BYOK: manual smoke test per provider with a real key; invalid-key path; confirm no key in server logs.
- UI: drive the running app in a browser for each golden path (browse → read → ask → quiz → mock exam).
