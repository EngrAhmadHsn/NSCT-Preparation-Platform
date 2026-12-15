import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changeMockDraft, createMockDraft, secondsRemaining, scoreMock, missedQuestions } from '../src/lib/quiz/mock-draft.ts';
import { partA } from '../src/lib/quiz/nsct-blueprint.ts';
import type { QuizQuestion } from '../src/lib/quiz/types';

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
  assert.equal(attempt.mode, 'practice');
  assert.deepEqual(attempt.items.map(i => i.chosen), [0, 3, null]);
  assert.deepEqual(missedQuestions(draft).map(q => q.id), ['q2', 'q3']);
  assert.deepEqual(draft, before);
  assert.equal(scoreMock({ ...draft, source: 'ai' }, startedAt).mode, 'mock');
  assert.deepEqual(missedQuestions({ ...draft, answers: { q1: 0, q2: 1, q3: 2 } }), []);
});
