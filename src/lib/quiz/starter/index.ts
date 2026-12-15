import { shuffle } from '../../content/client.ts';
import { SeenStems } from '../novelty.ts';
import type { QuizQuestion } from '../types';

export interface StarterItem<CourseId extends string = string> {
  id: `starter-${CourseId}-${string}`;
  stem: string;
  answer: string;
  distractors: [string, string, string];
  explanation: string;
  starterNote: NonNullable<QuizQuestion['starterNote']>;
}

const sets = {
  AI01: () => import('./ai01.ts'),
  AI02: () => import('./ai02.ts'),
  AI03: () => import('./ai03.ts'),
};

export function hasStarterPractice(courseId: string): courseId is keyof typeof sets {
  return Object.hasOwn(sets, courseId);
}

export async function loadStarterItems(courseId: string): Promise<StarterItem[]> {
  return hasStarterPractice(courseId) ? (await sets[courseId]()).default : [];
}

export async function startStarterPractice(course: Pick<QuizQuestion, 'courseId' | 'courseName' | 'section'>, signal?: AbortSignal) {
  const { loadExposures, presentQuestions } = await import('../history');
  const [items, history] = await Promise.all([loadStarterItems(course.courseId), loadExposures([course.courseId])]);
  return presentQuestions(unseenStarterQuestions(course, items, history), crypto.randomUUID(), null, signal);
}

export function unseenStarterQuestions(
  { courseId, courseName, section }: Pick<QuizQuestion, 'courseId' | 'courseName' | 'section'>,
  items: StarterItem[],
  history: Pick<QuizQuestion, 'id' | 'stem'>[],
): QuizQuestion[] {
  if (!items.length) throw new Error('There is no Starter practice set for this course.');
  const servedIds = new Set(history.map(q => q.id));
  const seen = new SeenStems(history.map(q => q.stem));
  const unseen = items.filter(q => !servedIds.has(q.id) && !seen.has(q.stem));
  if (!unseen.length) throw new Error('No unseen Starter practice questions remain for this course on this device. Revisit the course notes or use the review deck when your rated questions are due.');
  return shuffle(unseen).map(({ id, stem, answer, distractors, explanation, starterNote }) => ({
    id, courseId, courseName, section, stem, options: [answer, ...distractors], answerIndex: 0, explanation, starterNote,
  }));
}
