import { db } from './database';
import { reserveQuestions } from '../quiz/history';
import { changeMockDraft, createMockDraft, missedQuestions, mockSubmission, scoreMock, type MockChange, type MockRun } from '../quiz/mock-draft';

export async function startMock(run: MockRun, displayedAccountId: string | null = null, signal?: AbortSignal) {
  const draft = createMockDraft(run, displayedAccountId);
  await reserveQuestions(draft.session, null, signal, draft);
}

export async function saveMockChange(nonce: string, change: MockChange) {
  await db.transaction('rw', db.mockDrafts, async () => {
    const draft = await db.mockDrafts.get('part-a');
    if (draft?.session.sessionNonce !== nonce) return;
    const next = changeMockDraft(draft, change, Date.now());
    if (next !== draft) await db.mockDrafts.put(next);
  });
}

export async function finishMock(nonce: string) {
  return db.transaction('rw', db.mockDrafts, db.quizAttempts, db.mockSubmissions, async () => {
    const draft = await db.mockDrafts.get('part-a');
    if (draft?.session.sessionNonce !== nonce || draft.finishedAt) return;
    const finishedAt = new Date(Math.min(Date.now(), draft.deadline)).toISOString();
    const score = scoreMock(draft, finishedAt);
    const submission = mockSubmission(draft, score);
    await db.quizAttempts.add(score);
    if (submission) await db.mockSubmissions.add(submission);
    await db.mockDrafts.update('part-a', { finishedAt });
    return { source: draft.source, queued: Boolean(submission) };
  });
}

export async function queueMockMisses(nonce: string) {
  await db.transaction('rw', db.mockDrafts, db.reviewDeck, async () => {
    const draft = await db.mockDrafts.get('part-a');
    if (draft?.session.sessionNonce !== nonce || !draft.finishedAt || draft.reviewQueued) return;
    const missed = missedQuestions(draft);
    const cards = await db.reviewDeck.bulkGet(missed.map(q => q.id));
    const now = new Date().toISOString();
    await db.reviewDeck.bulkPut(missed.map((q, i) => {
      const card = cards[i];
      return card ? { ...card, dueAt: card.dueAt < now ? card.dueAt : now } : {
        mcqId: q.id, courseId: q.courseId, ease: 2.5, intervalDays: 0, reps: 0, lapses: 0, lastReviewedAt: null, dueAt: now,
      };
    }));
    await db.mockDrafts.update('part-a', { reviewQueued: true });
  });
}

export async function dismissMockResult(nonce: string) {
  await db.transaction('rw', db.mockDrafts, async () => {
    const draft = await db.mockDrafts.get('part-a');
    if (draft?.session.sessionNonce === nonce && draft.finishedAt) await db.mockDrafts.delete('part-a');
  });
}
