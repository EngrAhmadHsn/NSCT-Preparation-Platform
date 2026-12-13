# UX & learning-mechanics research

Synthesis for the NSCT 2027 BYOK study app. Researched 13 December 2026 from vendor documentation and official blogs; anything unverified is flagged at the bottom.

## 1. Khanmigo (Khan Academy)

**Mechanics**
- Answer-withholding tutor: nudges with questions instead of handing over the answer (vendor-stated).
- Teacher layer around the chat: lesson plans, exit tickets, MCQ and rubric generators, text levelling, class snapshots, chat-history summaries.
- Per-learner settings: reading level, language, interests, chat-history visibility.

**Copy**
- A hint ladder that only ends in a worked answer.
- A coach view with transcripts plus auto-generated exit tickets.

**Avoid**
- The district-scale tool list — pick three actions and do them well.
- Summarising learner chats by default (BYOK privacy).

## 2. ChatGPT Study Mode

**Mechanics**
- Asks the learner's level and goal, then scaffolds in small steps instead of dumping an answer.
- Probes reasoning ("why do you think that?") to force metacognition.
- Runs knowledge checks and quizzes with feedback inside the session.

**Copy**
- Goal-first opener, then a visible plan.
- One question at a time, short replies.

**Avoid**
- A chat box where "just tell me" silently disables the pedagogy — enforce the rule in product logic, not only in a prompt.
- Long unstructured answers.

## 3. NotebookLM

**Mechanics**
- Answers are built only from the selected sources; if the answer is not there, it does not invent one.
- Scope is explicit: all sources, or the subset you select.
- Inline citations plus an "Explain" affordance that expands with citations back to the source.
- Quizzes and flashcards grounded entirely in the sources, with topic and difficulty controls; a learning-guide mode asks probing, step-by-step questions.

**Copy**
- Per-session source-scope chip; citation chips that jump to the passage; quiz difficulty selector.

**Avoid**
- Assuming citations are always precise — short sources get whole-document references rather than passage citations.
- Audio overviews and creative report formats (bloat for exam prep).

## 4. Quizlet

**Mechanics**
- Learn mode builds an adaptive plan from familiarity; difficulty ramps within the session; mixed question types including typed answers.
- MCQ distractors are chosen so wrong options still teach.
- Test = mixed-format self-check; Match = speed drill; spaced repetition is a separate flashcards option.

**Copy**
- Session ends on mastery, not on a timer.
- Mix MCQ and typed answers; short timed drill as a warm-up.

**Avoid**
- Paywalling the core loop.
- Speed scoring over accuracy.

## 5. Duolingo

**Mechanics**
- Spaced review from a forgetting-curve model: tracks time since last exposure and mixes review into practice.
- End-of-lesson review of the learner's own errors.
- Streak, streak freeze, XP and hearts as the motivation loop.

**Copy**
- Short lessons, instant right/wrong feedback, then replay missed items at the end.
- A practice slot for skills about to decay.

**Avoid**
- Loss-aversion loops: hearts, paid streak repair, guilt notifications.
- XP that rewards grinding easy items.

## 6. Anki

**Mechanics**
- FSRS scheduling (legacy SM-2): models each card's memory state and targets desired retention; intervals grow on success, shrink on lapse.
- Four self-graded buttons with defined meanings; each shows the next interval before you commit.
- Retrieval first: question only, then reveal; fuzz stops same-day cards clumping.

**Copy**
- Keyboard-only flow (Space reveals and rates Good, 1–4 rate), intervals printed on buttons, ~10-second abandon rule.
- Deck overview with New / Learning / Due counts; bury, flag and suspend without leaving the card.

**Avoid**
- Ease inflation from clicking "Easy" to clear the queue.
- Backlog debt — cap daily new cards.

---

## Translation to a distraction-free study app

1. The tutor never states the answer first; it asks one guiding question and reveals only after the learner commits.
2. Each wrong attempt earns one smaller sub-question; the third failure reveals the worked answer.
3. Every session opens with "what is your goal and level?", then shows a short plan.
4. Answers come only from the syllabus, notes and chapters in scope; if it is not there, say "not in your sources".
5. A scope chip names the active documents; every claim carries a citation chip that opens the source passage.
6. One question per screen — no feeds, sidebars, badges or notifications inside a session.
7. Mix MCQ early and typed answers later; difficulty ramps and the session ends on mastery, not a timer.
8. Immediate feedback after each answer: the correct answer plus one line of reasoning.
9. Missed items go to a review deck, are re-asked at lesson end, then scheduled by increasing intervals.
10. Rating buttons show the next interval and are fully keyboard-driven; no mouse needed.
11. The only progress number is today's due count — no XP, leaderboards or streak penalties; an optional streak gets a free automatic grace day.
12. Nothing in the core loop is paywalled.

---

## Could not verify

- Quizlet's official pages returned 403, so Test/Match details and whether a distinct explanation step exists after a wrong answer come from search snippets and one third-party article.
- Duolingo's streak page renders as JavaScript only; hearts/XP specifics were not confirmed on an official page.
- Khanmigo's "refuses direct answers" is vendor-stated; mastery tracking and any 2026 redesign come from a third-party blog.
- ChatGPT Study Mode behaviour is from OpenAI's own pages, not hands-on testing.

## Sources

- [Khanmigo](https://www.khanmigo.ai/)
- [Khanmigo features (Khan Academy blog)](https://blog.khanacademy.org/khanmigo-features/)
- [ChatGPT Study Mode (OpenAI)](https://openai.com/index/chatgpt-study-mode/)
- [ChatGPT Study Mode feature page](https://chatgpt.com/features/study-mode/)
- [NotebookLM student features (Google blog)](https://blog.google/innovation-and-ai/models-and-research/google-labs/notebooklm-student-features/)
- [Gemini Notebook FAQ — citations, source scoping](https://support.google.com/gemininotebook/answer/16269187)
- [Quizlet Study Modes](https://quizlet.com/features/study-modes)
- [How Quizlet Works](https://quizlet.com/features/how-quizlet-works)
- [Quizlet Learn mode breakdown (third-party)](https://imprimo.app/blog/quizlet-learn-mode-alternative)
- [Duolingo: spaced repetition for learning](https://blog.duolingo.com/spaced-repetition-for-learning/)
- [Duolingo Help: what is a streak?](https://www.duolingo.com/help/what-is-a-streak)
- [Anki manual: Studying](https://docs.ankiweb.net/manual/studying)
- [Anki FAQ: what spaced repetition algorithm does Anki use?](https://docs.ankiweb.net/faqs/what-spaced-repetition-algorithm)
