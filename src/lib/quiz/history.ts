import { db } from '../db/database';
import { stemKey } from './novelty.ts';
import { shuffleAnswers } from './shuffle';
import type { QuizQuestion, QuizSession } from './types';

export async function presentQuestions(questions: QuizQuestion[], nonce: string, sourceRef: string | null, signal?: AbortSignal): Promise<QuizSession> {
  signal?.throwIfAborted();
  const shuffled = shuffleAnswers(questions);
  await reserveQuestions(shuffled, sourceRef, nonce);
  return { sessionNonce: nonce, startedAt: new Date().toISOString(), questions: shuffled };
}

export async function loadExposures(courseIds: string[]) {
  const rows = await db.exposures.where('courseId').anyOf(courseIds).toArray();
  return rows.map(r => ({ id: r.question.id, stem: r.question.stem, courseId: r.courseId, sourceRef: r.sourceRef }));
}

export async function reserveQuestions(questions: QuizQuestion[], sourceRef: string | null, sessionNonce: string) {
  const rows = questions.map(question => ({ key: stemKey(question.stem), courseId: question.courseId, sourceRef, sessionNonce, question }));
  try {
    // A unique stem key and one transaction make delivery all-or-nothing, including simultaneous tabs.
    await db.transaction('rw', db.exposures, () => db.exposures.bulkAdd(rows));
  } catch (cause) {
    throw new Error('Could not reserve this unseen set on this device. Another tab may have served it, or browser storage may be unavailable. Please retry.', { cause });
  }
}
