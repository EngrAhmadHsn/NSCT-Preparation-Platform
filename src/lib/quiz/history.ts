import { db } from '../db/database';
import { stemKey } from './novelty.ts';
import type { QuizQuestion } from './types';

export async function loadExposures(courseIds: string[]) {
  const rows = await db.exposures.where('courseId').anyOf(courseIds).toArray();
  return rows.map(r => ({ stem: r.question.stem, courseId: r.courseId, sourceRef: r.sourceRef }));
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
