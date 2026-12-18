'use client';

import { fetchChunks, fetchMcqs, shuffle, usableMcqs } from '../content/client';
import { generateQuestions } from './generate';
import { loadExposures, presentQuestions } from './history';
import { courseCatalogue, programmeCourses, type BlueprintCourse } from './appendix';
import { SeenStems } from './novelty';
import { selectPractice, type AdaptiveProfile } from './adaptive';
import { chapterPlan, drawBankPaper, mockPlan, modeMockPlan, type Slot } from './plan';
import { mockModes } from './nsct-blueprint';
import type { MockComposition, MockMode, QuizQuestion } from './types';

async function generate(
  plan: Slot[],
  sourceRef: string | null,
  feature: 'quiz' | 'mock',
  signal?: AbortSignal,
  context: { mockMode?: MockMode; composition?: MockComposition; guidance?: string } = {},
) {
  const nonce = crypto.randomUUID();
  const controller = new AbortController();
  const combined = AbortSignal.any([controller.signal, ...(signal ? [signal] : [])]);
  const [history, { requestObject }, { recordUsage }] = await Promise.all([
    loadExposures([...new Set(plan.map(s => s.course.courseId))]), import('../ai/client'), import('../ai/usage'),
  ]);
  try {
    const questions = await generateQuestions(plan, sourceRef, nonce, history, {
      signal: combined,
      guidance: context.guidance,
      chunks: id => fetchChunks(id, combined),
      request: async input => {
        const { object, usage } = await requestObject('mcq', { ...input,
          signal: AbortSignal.any([combined, AbortSignal.timeout(120_000)]),
        });
        await recordUsage(feature, usage);
        return object;
      },
    });
    return await presentQuestions(questions, nonce, sourceRef, combined, {
      mockMode: context.mockMode,
      composition: context.composition,
    });
  } finally { controller.abort(); }
}

export function generateMock(programme: string, total: number, signal?: AbortSignal) {
  return generate(mockPlan(programme, total), null, 'mock', signal, { mockMode: 'full' });
}

export function generateModeMock(programme: string, mode: MockMode = 'full', signal?: AbortSignal) {
  const plan = modeMockPlan(programme, mode);
  return generate(plan.slots, null, 'mock', signal, { mockMode: mode, composition: plan.composition });
}

export function generateChapter(courseId: string, sourceRef: string | null, level: string, signal?: AbortSignal, guidance?: string) {
  return generate(chapterPlan(courseId, level), sourceRef, 'quiz', signal, { guidance });
}

function toQuestion(course: BlueprintCourse, item: Awaited<ReturnType<typeof fetchMcqs>>[number]): QuizQuestion {
  return {
    id: item.id,
    courseId: course.courseId,
    courseName: course.courseName,
    section: course.section,
    stem: item.stem,
    options: item.options,
    answerIndex: item.answerIndex!,
    term: item.term,
    tags: item.tags,
    explanation: item.explanation,
  };
}

export async function generateBankPractice(courseId: string, signal?: AbortSignal, profile?: AdaptiveProfile, programme: string | null = null) {
  const course = courseCatalogue.find(c => c.courseId === courseId);
  if (!course) throw new Error('Unknown course.');
  const nonce = crypto.randomUUID();
  const [history, items] = await Promise.all([loadExposures([courseId]), fetchMcqs(courseId, signal)]);
  const seen = new SeenStems(history.map(item => item.stem));
  const ids = new Set(history.map(row => row.id));
  const questions = shuffle(usableMcqs(items)).flatMap(item => {
    if (ids.has(item.id) || seen.has(item.stem)) return [];
    seen.add(item.stem);
    ids.add(item.id);
    return [toQuestion(course, item)];
  });
  const selection = selectPractice(questions, profile, { programme, limit: 10 });
  if (!selection.questions.length) throw new Error('No unseen verified questions remain in this course. Choose AI practice or another course.');
  const session = await presentQuestions(selection.questions, nonce, null, signal);
  return { session, adapted: selection.adapted };
}

export function generateBankMock(programme: string, total: number, signal?: AbortSignal) {
  return generateBankModeMock(programme, 'full', signal, total);
}

export async function generateBankModeMock(programme: string, mode: MockMode = 'full', signal?: AbortSignal, total = mockModes[mode].count) {
  signal?.throwIfAborted();
  const { core, domain } = programmeCourses(programme);
  const courses = [...core, ...domain];
  const courseIds = courses.map(course => course.courseId);
  const [history, banks] = await Promise.all([
    loadExposures(courseIds),
    Promise.all(courseIds.map(courseId => fetchMcqs(courseId, signal))),
  ]);
  const pools = new Map(courses.map((course, index) => [course.courseId, usableMcqs(banks[index]).map(item => toQuestion(course, item))]));
  const drawn = drawBankPaper(programme, mode, pools, history, total);
  return presentQuestions(drawn.questions, crypto.randomUUID(), null, signal, { mockMode: mode, composition: drawn.composition });
}
