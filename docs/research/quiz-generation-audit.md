# Chapter and mock quiz generation audit

## Why the old attempts repeated

- Chapter practice did not receive the reader’s selected chapter. It used the same course title and Bloom level to retrieve the top four passages on every request. A timestamp made the returned IDs new even if the stems were identical. Nothing compared them with earlier questions.
- The mock did not call a model. It repeatedly shuffled finite past-paper banks without remembering exposures, dropped the remainder of each course quota (55 questions at most when 60 were requested), silently accepted missing courses, then shuffled away the required course blocks. The displayed programme could also be the first one in the catalogue instead of the selected one.
- No deployed API response cache was found: this application is a GitHub Pages static export. Disabling HTTP caching alone would not have fixed either bug. The client now uses `no-store` for provider traffic and a new session nonce; immutable syllabus assets remain cacheable.

## Source and interpretation

Source: [HEC, NSCT 2027 — Framework, Design and Specification](https://www.hec.gov.pk/english/HECAnnouncements/Documents/NSCT/NSCT%202027%20-%20%20Framework%2C%20Design%20and%20Specification.pdf). The project’s configured sibling content corpus contains the PDF. Verification used HEC’s public 76-page edition; its SHA-256 and page references are pinned in `content-src/exam-blueprint.json`. All 163 outcome codes, descriptions and appendix taxonomy entries for 40 courses were compared on their source pages, preserving unassigned taxonomies as `null`.

| Source | Rule implemented |
| --- | --- |
| pp. 4–8 | Workplace tasks, including review of AI work; 120 minutes, approximately 50–70 equal-mark MCQs, four options and no negative marking; no calculator; 64-bit assumptions and restricted snippet languages. Ordered blocks of 10 common courses (75%) followed by the selected programme’s three domain courses (25%). |
| pp. 9–11, tables 3.3–3.4A | Understand → GA2: 25%; Apply → GA2/GA5: 15% each; Analyze → GA3: 25%; Evaluate → GA4/GA5: 17%/3%. Each item gets one of the ten named industry competencies. |
| pp. 11–12 and appendices A–K, pp. 26–76 | One best answer, plausible distractors, content-based rationale, estimated difficulty; programme-specific courses and course-specific CLOs. An appendix CLO taxonomy describes an outcome and need not match the Part A level of every question that assesses it. |

The app default of 60 and its chosen frequency of artifact review are **practice defaults**, not extra HEC requirements. The framework gives no fixed percentages for individual competencies or artifact reviews and no Part A GA pass threshold. The app reports correct/assessed, or **Not assessed** when the denominator is zero. A learner-selected single-level chapter drill is not presented as a full exam. The separate untagged past-paper drill can be shorter and does not claim GA or competency coverage.

## Verification and limits

- In isolated Chrome, using real course passages, IndexedDB and an intercepted OpenAI-compatible provider, two same-chapter attempts returned **5 + 5** questions with **zero overlapping normalized stems** after reload. Two BS Computer Science mocks returned **60 + 60**, also with **zero overlap**. The fixture intentionally repeated prior material; missing slots alone were regenerated. After three malformed responses no partial form was displayed or reserved.
- Each default mock contained **45 Section I / 15 Section II**, 13 ordered course blocks, Bloom counts **15/18/15/12** and GA counts **24/15/10/11**. A–D each held 15 correct answers. Options remained stable on navigation and answer selection; flags, score and timer started fresh for the next attempt. A recorded 1/60 mock retained all 59 blanks as incorrect.
- Reproduce engine, schema, grading and apportionment tests with `npm run test:quiz` on Node 24. Run `node scripts/verify-nsct-pdf.ts` to compare the pinned public edition, or pass a PDF path. No paid endpoint or learner credential was used in verification.
- History is local to this browser (and its backups). Normalized keys rule out exact repeats and word-shingle matching catches near copies; neither can prove that arbitrary paraphrases are different ideas. Validation enforces structure and assignments, not the factual correctness of every model answer. These are practice items, not HEC-reviewed or psychometrically equated papers.
