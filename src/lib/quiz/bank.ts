import { fetchMcqs, isReviewedMcq, type ReviewedMcq } from '../content/client.ts';
import { courseCatalogue, type BlueprintCourse } from './appendix.ts';
import type { QuizQuestion } from './types';

export function toQuestion(course: BlueprintCourse, item: ReviewedMcq): QuizQuestion {
  return {
    id: item.id,
    courseId: course.courseId,
    courseName: course.courseName,
    section: course.section,
    stem: item.stem,
    options: item.options,
    answerIndex: item.answerIndex,
    term: item.term,
    tags: item.tags,
    explanation: item.explanation,
  };
}

export async function resolveReviewQuestions(
  due: { mcqId: string; courseId: string }[],
  stored: QuizQuestion[],
  loadBank = fetchMcqs,
): Promise<QuizQuestion[]> {
  // Stored bank snapshots contain shuffled, potentially superseded keys. AI and starter items have no bank record.
  const byId = new Map(stored.filter(q => !q.term && !q.id.startsWith(q.courseId + ':')).map(q => [q.id, q]));
  const needed = new Set(due.filter(card => !byId.has(card.mcqId)).map(card => card.courseId));
  await Promise.all(courseCatalogue.filter(course => needed.has(course.courseId)).map(async course => {
    const items = await loadBank(course.courseId);
    for (const item of items) {
      if (isReviewedMcq(item)) byId.set(item.id, toQuestion(course, item));
    }
  }));
  return due.flatMap(card => byId.get(card.mcqId) ?? []);
}
