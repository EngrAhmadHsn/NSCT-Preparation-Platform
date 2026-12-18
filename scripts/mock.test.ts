import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changeMockDraft, createMockDraft, mockSubmission, normalizeMockDraft, secondsRemaining, scoreMock, missedQuestions } from '../src/lib/quiz/mock-draft.ts';
import { drawBankPaper, modeMockPlan } from '../src/lib/quiz/plan.ts';
import { programmeCourses } from '../src/lib/quiz/appendix.ts';
import { partA } from '../src/lib/quiz/nsct-blueprint.ts';
import type { QuizQuestion } from '../src/lib/quiz/types';
import { applyRating, nextIntervalDays } from '../src/lib/quiz/schedule.ts';

const startedAt = '2026-01-14T12:00:00.000Z';
const question: QuizQuestion = { id: 'q1', courseId: 'CORE01', courseName: 'Programming', section: 'I', stem: 'First question', options: ['First', 'Second', 'Third', 'Fourth'], answerIndex: 0 };
const questions = [question, { ...question, id: 'q2', answerIndex: 1 }, { ...question, id: 'q3', answerIndex: 2 }];
const run = { session: { sessionNonce: 'one-sitting', startedAt, questions }, source: 'bank' as const, programme: 'BS Computer Science' };

test('a restored sitting retains its paper, answers, flags, position and absolute deadline', () => {
  const draft = createMockDraft(run);
  const now = Date.parse(startedAt);
  const answered = changeMockDraft(draft, { kind: 'answer', id: 'q1', option: 0 }, now);
  const flagged = changeMockDraft(answered, { kind: 'flag', id: 'q1' }, now);
  const restored = structuredClone(changeMockDraft(flagged, { kind: 'move', index: 1 }, now));
  assert.equal(changeMockDraft(restored, { kind: 'answer', id: 'q2', option: 1 }, draft.deadline), restored);
  const submitted = { ...restored, finishedAt: startedAt };
  assert.equal(changeMockDraft(submitted, { kind: 'flag', id: 'q1' }, now), submitted);
  assert.deepEqual(restored.session, run.session);
  assert.deepEqual(restored.answers, { q1: 0 });
  assert.deepEqual(restored.flags, ['q1']);
  assert.equal(restored.index, 1);
  assert.equal(draft.deadline, Date.parse(startedAt) + partA.minutes * 60_000);
  assert.equal(secondsRemaining(restored.deadline, draft.deadline - 1), 1);
  assert.equal(secondsRemaining(restored.deadline, draft.deadline), 0);
  assert.equal(secondsRemaining(restored.deadline, draft.deadline + 86400000), 0);
});

test('only wrong and blank answers enter revision, without changing the scored paper', () => {
  const draft = { ...createMockDraft(run), answers: { q1: 0, q2: 3 }, flags: ['q1', 'q3'] };
  const before = structuredClone(draft);
  const attempt = scoreMock(draft, new Date(draft.deadline).toISOString());
  assert.equal(attempt.correct, 1);
  assert.equal(attempt.total, 3);
  assert.equal(attempt.mode, 'mock');
  assert.equal(attempt.source, 'bank');
  assert.deepEqual(attempt.items.map(i => i.chosen), [0, 3, null]);
  assert.deepEqual(missedQuestions(draft).map(q => q.id), ['q2', 'q3']);
  assert.deepEqual(draft, before);
  assert.equal(scoreMock({ ...draft, source: 'ai' }, startedAt).mode, 'mock');
  assert.deepEqual(missedQuestions({ ...draft, answers: { q1: 0, q2: 1, q3: 2 } }), []);
});

test('mode selection captures time and first response and strips legacy publication fields', () => {
  const draft = createMockDraft({ ...run, mode: 'mini_20' });
  const start = Date.parse(startedAt);
  assert.equal(draft.deadline, start + 1200000);
  const answered = changeMockDraft(draft, { kind: 'answer', id: 'q1', option: 0 }, start + 4000);
  const changed = changeMockDraft(answered, { kind: 'answer', id: 'q1', option: 1 }, start + 9000);
  const score = scoreMock(changed, new Date(draft.deadline).toISOString());
  assert.deepEqual(score.items.map(q => q.ms), [4000, null, null]);
  assert.equal(score.mockMode, 'mini_20');
  const legacy = normalizeMockDraft({ ...run, ownerId: 'student', publishScore: true, publishedBy: 'student', slot: 'part-a', deadline: start + 7200000, answers: { q1: 1 }, index: 1, flags: ['q2'], finishedAt: null, reviewQueued: false });
  assert.equal(legacy.mode, 'full');
  assert.equal('ownerId' in legacy, false);
  assert.equal('publishScore' in legacy, false);
  assert.equal('publishedBy' in legacy, false);
  assert.equal(legacy.deadline, start + 7200000);
  assert.deepEqual(legacy.answers, { q1: 1 });
  assert.equal(scoreMock(legacy, startedAt).items[0].ms, null);
});

test('only a new notified account can queue a score; legacy timing remains unknown after revisiting', () => {
  const start = Date.parse(startedAt);
  const finished = new Date(start + 30_000).toISOString();
  const signed = createMockDraft({ ...run, mode: 'mini_20' }, 'original');
  const early = scoreMock(signed, new Date(start + 29_999).toISOString());
  assert.equal(mockSubmission(signed, early), null);
  const guest = createMockDraft({ ...run, ...{ ownerId: 'not-consent', publishScore: true, publicationV1: { accountId: 'stale' } } });
  assert.equal(mockSubmission(guest, scoreMock(guest, finished)), null);
  const legacy = normalizeMockDraft({ ...signed, durationSeconds: undefined, answers: { q2: 0 }, ownerId: 'old', publishScore: true });
  assert.equal(legacy.durationSeconds, 1200);
  assert.equal(mockSubmission(legacy, scoreMock(legacy, finished)), null);
  const moved = changeMockDraft(legacy, { kind: 'move', index: 1 }, start + 5000);
  const changed = changeMockDraft(moved, { kind: 'answer', id: 'q2', option: 1 }, start + 9000);
  assert.equal(scoreMock(changed, finished).items[1].ms, null);
});

test('the queue contains only rounded aggregate fields and the starting account, never private question data', () => {
  const paper = Array.from({ length: 60 }, (_, i): QuizQuestion => ({
    ...question, id: `private-id-${i}`, courseId: i < 46 ? 'CORE01' : 'CS01', section: i < 46 ? 'I' : 'II',
    stem: `Private stem ${i}`, explanation: 'Private reasoning',
    tags: { bloomLevel: 'Apply', gaTag: 'GA2', competencyTag: 'Private competency', cloCode: 'CLO-1', expectedDifficulty: 'hard', isAiArtifactReview: true },
  }));
  const draft = createMockDraft({ ...run, session: { ...run.session, questions: paper }, composition: {
    coreQuestions: 46, domainQuestions: 14, targetCoreQuestions: 45, targetDomainQuestions: 15,
    fallbackQuestions: 1, fallbackReason: 'Private reason', fallbackIds: ['private-id-45'],
  } }, 'original');
  const finishedAt = new Date(Date.parse(startedAt) + 30_000).toISOString();
  const answered = changeMockDraft(draft, { kind: 'answer', id: paper[0].id, option: 0 }, Date.parse(startedAt) + 200);
  const score = scoreMock(answered, finishedAt);
  assert.equal(score.items[0].dimensions.difficulty, 'hard');
  assert.equal(score.items[0].ms, 200);
  assert.equal(score.items[1].ms, null);
  const queued = mockSubmission(answered, score)!;
  assert.deepEqual(queued, { clientAttemptId: 'one-sitting', ownerId: 'original', attempt: {
    client_attempt_id: 'one-sitting', mode: 'full', source: 'bank', programme: run.programme,
    score: 1, total: 60, percentage: 1.67, core_questions: 46, domain_questions: 14, fallback_questions: 1,
    fallback_reason: 'Insufficient unseen Domain Core bank questions', strongest_course: 'CORE01', weakest_course: 'CS01',
    started_at: startedAt, finished_at: finishedAt, schema_version: 1,
  } });
  assert.doesNotMatch(JSON.stringify(queued.attempt), /private|original|answers|chosen|apiKey|options|stem|explanation/i);
  assert.equal(mockSubmission(answered, { ...score, clientAttemptId: 'another-sitting' }), null);
});

test('first positive review rating matches the interval offered in the quiz', () => {
  const card = { mcqId: 'q1', courseId: 'CORE01', ease: 2.5, intervalDays: 0, reps: 0, lapses: 0, dueAt: startedAt, lastReviewedAt: null };
  const reviewed = applyRating(card, card.courseId, card.mcqId, 2);
  assert.equal(nextIntervalDays(card, 2), 3);
  assert.equal(reviewed.intervalDays, 3);
  assert.equal(reviewed.reps, 1);
});

test('both modes respect section totals and only cross-section replacements count as fallback', () => {
  const { core, domain } = programmeCourses(run.programme);
  function pool(course: typeof core[number], count: number) {
    return Array.from({ length: count }, (_, i) => ({ ...question, courseId: course.courseId, section: course.section, id: `${course.courseId}-${i}`, stem: `Example ${course.courseId} ${i}` }));
  }
  for (const [mode, total, coreCount] of [['mini_20', 20, 15], ['full', 60, 45]] as const) {
    const { slots } = modeMockPlan(run.programme, mode);
    assert.equal(slots.length, total);
    assert.equal(slots.filter(s => s.course.section === 'I').length, coreCount);
    const domainQuestions = pool(domain[1], total - coreCount);
    const pools = new Map([[core[2].courseId, pool(core[2], total)], [domain[1].courseId, domainQuestions]]);
    const complete = drawBankPaper(run.programme, mode, pools, []);
    assert.equal(complete.composition.fallbackQuestions, 0);
    const prior = [
      { id: domainQuestions[0].id, stem: 'The bank subsequently rewrote this question' },
      { id: 'different-id', stem: `Question 2: ${domainQuestions[1].stem.toUpperCase()}!` },
    ];
    const revised = drawBankPaper(run.programme, mode, pools, prior);
    assert.equal(revised.composition.fallbackQuestions, 2);
    assert.ok(revised.questions.every(q => q.id !== domainQuestions[0].id && q.id !== domainQuestions[1].id));
    const sparse = drawBankPaper(run.programme, mode, pools, domainQuestions.slice(1).map(q => q.stem));
    assert.equal(sparse.questions.length, total);
    assert.equal(sparse.composition.domainQuestions, 1);
    assert.equal(sparse.composition.fallbackQuestions, total - coreCount - 1);
    assert.equal(sparse.composition.fallbackIds.length, sparse.composition.fallbackQuestions);
    assert.ok(sparse.composition.fallbackIds.every(id => sparse.questions.some(q => q.section === 'I' && q.id === id)));
    pools.delete(domain[1].courseId);
    assert.equal(drawBankPaper(run.programme, mode, pools, []).composition.fallbackQuestions, total - coreCount);
    assert.throws(() => drawBankPaper(run.programme, mode, new Map(), []), /No questions were reserved/);
  }
});
