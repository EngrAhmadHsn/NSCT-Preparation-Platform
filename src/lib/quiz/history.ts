import { db } from '../db/database';
import type { MockDraft } from './mock-draft';
import { SeenStems, stemKey } from './novelty.ts';
import { shuffleAnswers } from './shuffle';
import type { MockComposition, MockMode, QuizQuestion, QuizSession } from './types';

export async function presentQuestions(
  questions: QuizQuestion[],
  nonce: string,
  sourceRef: string | null,
  signal?: AbortSignal,
  context: { mockMode?: MockMode; composition?: MockComposition } = {},
): Promise<QuizSession> {
  signal?.throwIfAborted();
  const session = { sessionNonce: nonce, startedAt: new Date().toISOString(), questions: shuffleAnswers(questions), ...context };
  // Mock papers are only reserved when startMock commits the matching draft.
  if (!context.mockMode) await reserveQuestions(session, sourceRef, signal);
  return session;
}

export async function loadExposures(courseIds: string[]) {
  const [rows, attempts] = await Promise.all([
    db.exposures.where('courseId').anyOf(courseIds).toArray(), db.quizAttempts.toArray(),
  ]);
  const history = rows.map(r => ({ id: r.question.id, stem: r.question.stem }));
  // Legacy backups can contain answered IDs but no corresponding exposure rows.
  const ids = new Set(history.map(row => row.id));
  for (const attempt of attempts) for (const item of attempt.items) {
    if (!ids.has(item.mcqId)) {
      history.push({ id: item.mcqId, stem: '' });
      ids.add(item.mcqId);
    }
  }
  return history;
}

export async function reserveQuestions(session: QuizSession, sourceRef: string | null, signal?: AbortSignal, draft?: MockDraft) {
  const { questions, sessionNonce } = session;
  let cancel: (() => void) | undefined;
  try {
    await db.transaction('rw', db.exposures, db.quizAttempts, db.mockDrafts, async tx => {
      signal?.throwIfAborted();
      cancel = () => tx.abort();
      signal?.addEventListener('abort', cancel, { once: true });
      if (draft && await db.mockDrafts.get('part-a')) {
        throw new Error('Finish the saved sitting first. Resume your existing mock before starting another mode.');
      }
      const history = await loadExposures([...new Set(questions.map(q => q.courseId))]);
      const seen = new SeenStems(history.map(row => row.stem));
      const ids = new Set(history.map(row => row.id));
      const rows = questions.map(question => {
        if (seen.has(question.stem) || ids.has(question.id)) throw new Error('Another session has used this question. Please retry with a fresh set.');
        seen.add(question.stem);
        ids.add(question.id);
        return { key: stemKey(question.stem), courseId: question.courseId, sourceRef, sessionNonce,
          purpose: draft ? 'mock' as const : 'practice' as const, question };
      });
      await db.exposures.bulkAdd(rows);
      if (draft) await db.mockDrafts.add(draft);
      signal?.throwIfAborted();
    });
  } finally {
    if (cancel) signal?.removeEventListener('abort', cancel);
  }
}
