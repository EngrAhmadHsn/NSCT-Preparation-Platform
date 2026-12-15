import { db } from './database';
import { changeMockDraft, createMockDraft, missedQuestions, scoreMock, type MockChange, type MockRun } from '../quiz/mock-draft';

export async function startMock(run: MockRun) {
  await db.transaction('rw', db.mockDrafts, async () => {
    if (await db.mockDrafts.get('part-a')) throw new Error('A Part A sitting is already open on this device. Return to it before starting another.');
    await db.mockDrafts.add(createMockDraft(run));
  });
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
  await db.transaction('rw', db.mockDrafts, db.quizAttempts, async () => {
    const draft = await db.mockDrafts.get('part-a');
    if (draft?.session.sessionNonce !== nonce || draft.finishedAt) return;
    const finishedAt = new Date(Math.min(Date.now(), draft.deadline)).toISOString();
    await db.quizAttempts.add(scoreMock(draft, finishedAt));
    await db.mockDrafts.update('part-a', { finishedAt });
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
