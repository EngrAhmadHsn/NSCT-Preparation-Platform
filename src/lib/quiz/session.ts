'use client';

import { fetchChunks, fetchMcqs, shuffle, usableMcqs } from '../content/client';
import { generateQuestions } from './generate';
import { loadExposures, reserveQuestions } from './history';
import { courseCatalogue, type BlueprintCourse } from './appendix';
import { SeenStems } from './novelty';
import { chapterPlan, mockPlan, type Slot } from './plan';
import type { QuizQuestion, QuizSession } from './types';
import { shuffleAnswers } from './shuffle';

async function present(questions: QuizQuestion[], nonce: string, sourceRef: string | null, signal?: AbortSignal): Promise<QuizSession> {
  signal?.throwIfAborted();
  const shuffled = shuffleAnswers(questions);
  await reserveQuestions(shuffled, sourceRef, nonce);
  return { sessionNonce: nonce, startedAt: new Date().toISOString(), questions: shuffled };
}

async function generate(plan: Slot[], sourceRef: string | null, feature: 'quiz' | 'mock', signal?: AbortSignal) {
  const nonce = crypto.randomUUID();
  const controller = new AbortController();
  const combined = AbortSignal.any([controller.signal, ...(signal ? [signal] : [])]);
  const [history, { requestObject }, { recordUsage }] = await Promise.all([
    loadExposures([...new Set(plan.map(s => s.course.courseId))]), import('../ai/client'), import('../ai/usage'),
  ]);
  try {
    const questions = await generateQuestions(plan, sourceRef, nonce, history, { signal: combined,
      chunks: id => fetchChunks(id, combined),
      request: async input => {
        const { object, usage } = await requestObject('mcq', { ...input,
          signal: AbortSignal.any([combined, AbortSignal.timeout(120_000)]),
        });
        await recordUsage(feature, usage);
        return object;
      },
    });
    return await present(questions, nonce, sourceRef, combined);
  } finally { controller.abort(); }
}

export function generateMock(programme: string, total: number, signal?: AbortSignal) {
  return generate(mockPlan(programme, total), null, 'mock', signal);
}

export function generateChapter(courseId: string, sourceRef: string | null, level: string, signal?: AbortSignal) {
  return generate(chapterPlan(courseId, level), sourceRef, 'quiz', signal);
}

async function bank(groups: { course: BlueprintCourse; count: number }[], signal?: AbortSignal) {
  const nonce = crypto.randomUUID();
  const [history, banks] = await Promise.all([loadExposures(groups.map(g => g.course.courseId)),
    Promise.all(groups.map(g => fetchMcqs(g.course.courseId, signal)))]);
  const seen = new SeenStems(history.map(h => h.stem));
  const questions: QuizQuestion[] = [];
  for (const [i, { course, count }] of groups.entries()) {
    let added = 0;
    for (const m of shuffle(usableMcqs(banks[i]))) {
      if (m.answerIndex === null || seen.has(m.stem)) continue;
      seen.add(m.stem);
      questions.push({ id: m.id, courseId: course.courseId, courseName: course.courseName, section: course.section,
        stem: m.stem, options: m.options, answerIndex: m.answerIndex, term: m.term, explanation: m.explanation });
      if (++added === count) break;
    }
  }
  if (!questions.length) throw new Error('No unseen verified past-paper questions remain for this selection. Choose another course or generate with AI.');
  return present(questions, nonce, null, signal);
}

export function generateBankPractice(courseId: string, signal?: AbortSignal) {
  const course = courseCatalogue.find(c => c.courseId === courseId);
  if (!course) throw new Error('Unknown course.');
  return bank([{ course, count: 10 }], signal);
}

export function generateBankMock(programme: string, total: number, signal?: AbortSignal) {
  const groups = Map.groupBy(mockPlan(programme, total), s => s.course);
  return bank([...groups].map(([course, slots]) => ({ course, count: slots.length })), signal);
}
