import type { QuizAttemptRecord } from '../db/database';
import { partA } from './nsct-blueprint.ts';
import { scoreProfile } from './score.ts';
import type { QuizSession } from './types';

export interface MockRun { session: QuizSession; source: 'ai' | 'bank'; programme: string }
export interface MockDraft extends MockRun {
  slot: 'part-a';
  deadline: number;
  index: number;
  answers: Record<string, number>;
  flags: string[];
  finishedAt: string | null;
  reviewQueued: boolean;
}

export function createMockDraft(run: MockRun): MockDraft {
  return { ...run, slot: 'part-a', deadline: Date.parse(run.session.startedAt) + partA.minutes * 60_000,
    index: 0, answers: {}, flags: [], finishedAt: null, reviewQueued: false };
}

export function secondsRemaining(deadline: number, now: number) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export type MockChange = { kind: 'answer'; id: string; option: number } | { kind: 'flag'; id: string } | { kind: 'move'; index: number };

export function changeMockDraft(draft: MockDraft, change: MockChange, now: number): MockDraft {
  if (draft.finishedAt || now >= draft.deadline) return draft;
  switch (change.kind) {
    case 'answer': return { ...draft, answers: { ...draft.answers, [change.id]: change.option } };
    case 'flag': return { ...draft, flags: draft.flags.includes(change.id) ? draft.flags.filter(id => id !== change.id) : [...draft.flags, change.id] };
    case 'move': return { ...draft, index: change.index };
  }
}

export function missedQuestions({ session, answers }: MockDraft) {
  return session.questions.filter(q => answers[q.id] !== q.answerIndex);
}

export function scoreMock({ session, source, answers }: MockDraft, finishedAt: string) {
  const profile = scoreProfile(session.questions, answers);
  return {
    courseId: 'MOCK', mode: source === 'ai' ? 'mock' : 'practice', startedAt: session.startedAt, finishedAt,
    total: profile.total.total, correct: profile.total.correct, profile,
    items: session.questions.map(q => ({ mcqId: q.id, chosen: answers[q.id] ?? null, correct: answers[q.id] === q.answerIndex, ms: 0 })),
  } satisfies Omit<QuizAttemptRecord, 'id'>;
}
