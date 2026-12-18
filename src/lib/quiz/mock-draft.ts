import type { MockSubmissionRecord, QuizAttemptRecord } from '../db/database';
import { mockModes } from './nsct-blueprint.ts';
import { scoreProfile } from './score.ts';
import { questionDimensions, type MockComposition, type MockMode, type QuizSession } from './types.ts';

export interface MockRun {
  session: QuizSession;
  source: 'ai' | 'bank';
  programme: string;
  mode?: MockMode;
  composition?: MockComposition;
}

export interface MockDraft extends MockRun {
  slot: 'part-a';
  mode: MockMode;
  durationSeconds: number;
  composition: MockComposition;
  deadline: number;
  index: number;
  answers: Record<string, number>;
  responseMs: Record<string, number | null>;
  enteredAt: Record<string, number>;
  flags: string[];
  finishedAt: string | null;
  reviewQueued: boolean;
  publicationV1?: { accountId: string };
}

const defaultComposition = (session: QuizSession, mode: MockMode): MockComposition => {
  const coreQuestions = session.questions.filter(q => q.section === 'I').length;
  const domainQuestions = session.questions.length - coreQuestions;
  const targetCoreQuestions = mode === 'mini_20' ? 15 : Math.round(session.questions.length * 0.75);
  const targetDomainQuestions = mode === 'mini_20' ? 5 : session.questions.length - targetCoreQuestions;
  return { targetCoreQuestions, targetDomainQuestions, coreQuestions, domainQuestions, fallbackQuestions: 0, fallbackReason: null };
};

export function createMockDraft(run: MockRun, displayedAccountId: string | null = null): MockDraft {
  const mode = run.mode ?? run.session.mockMode ?? 'full';
  const durationSeconds = mockModes[mode].minutes * 60;
  const composition = run.composition ?? run.session.composition ?? defaultComposition(run.session, mode);
  const firstQuestion = run.session.questions[0];
  const startedAt = Date.parse(run.session.startedAt);
  return {
    session: run.session,
    source: run.source,
    programme: run.programme,
    ...(displayedAccountId ? { publicationV1: { accountId: displayedAccountId } } : {}),
    mode,
    durationSeconds,
    composition,
    slot: 'part-a',
    deadline: startedAt + durationSeconds * 1000,
    index: 0,
    answers: {},
    responseMs: {},
    enteredAt: firstQuestion ? { [firstQuestion.id]: startedAt } : {},
    flags: [],
    finishedAt: null,
    reviewQueued: false,
  };
}

type LegacyDraft = Omit<MockDraft, 'mode' | 'durationSeconds' | 'composition' | 'responseMs' | 'enteredAt'> &
  Partial<Pick<MockDraft, 'mode' | 'durationSeconds' | 'composition' | 'responseMs' | 'enteredAt'>> &
  { ownerId?: string | null; publishScore?: boolean; publishedBy?: string | null };

export function normalizeMockDraft(draft: LegacyDraft): MockDraft {
  const mode = draft.mode ?? draft.session.mockMode ?? 'full';
  const localDraft = { ...draft };
  delete localDraft.ownerId;
  delete localDraft.publishScore;
  delete localDraft.publishedBy;
  delete localDraft.publicationV1;
  return { ...localDraft, mode, durationSeconds: draft.durationSeconds ?? mockModes[mode].minutes * 60,
    composition: draft.composition ?? draft.session.composition ?? defaultComposition(draft.session, mode), responseMs: draft.responseMs ?? {}, enteredAt: draft.enteredAt ?? {} };
}

export function secondsRemaining(deadline: number, now: number) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export type MockChange = { kind: 'answer'; id: string; option: number } | { kind: 'flag'; id: string } | { kind: 'move'; index: number };

export function changeMockDraft(draft: MockDraft, change: MockChange, now: number): MockDraft {
  if (draft.finishedAt || now >= draft.deadline) return draft;
  switch (change.kind) {
    case 'answer': {
      const entered = draft.enteredAt[change.id];
      const responseMs = Object.hasOwn(draft.answers, change.id)
        ? draft.responseMs[change.id] ?? null
        : Number.isFinite(entered) ? Math.max(0, now - entered) : null;
      return { ...draft, answers: { ...draft.answers, [change.id]: change.option }, responseMs: { ...draft.responseMs, [change.id]: responseMs } };
    }
    case 'flag': return { ...draft, flags: draft.flags.includes(change.id) ? draft.flags.filter(id => id !== change.id) : [...draft.flags, change.id] };
    case 'move': {
      const question = draft.session.questions[change.index];
      return { ...draft, index: change.index, enteredAt: question && draft.enteredAt[question.id] === undefined ? { ...draft.enteredAt, [question.id]: now } : draft.enteredAt };
    }
  }
}

export function missedQuestions({ session, answers }: MockDraft) {
  return session.questions.filter(q => answers[q.id] !== q.answerIndex);
}

export function scoreMock({ session, source, programme, mode, composition, answers, responseMs }: MockDraft, finishedAt: string) {
  const profile = scoreProfile(session.questions, answers);
  return {
    clientAttemptId: session.sessionNonce,
    courseId: 'MOCK', mode: 'mock', source, mockMode: mode,
    programme, isAdaptive: false, composition, startedAt: session.startedAt, finishedAt,
    total: profile.total.total, correct: profile.total.correct, profile,
    items: session.questions.map(q => ({
      mcqId: q.id,
      chosen: answers[q.id] ?? null,
      correct: answers[q.id] === q.answerIndex,
      ms: responseMs[q.id] ?? null,
      dimensions: questionDimensions(q, programme),
      answerSequence: 1,
    })),
  } satisfies Omit<QuizAttemptRecord, 'id'>;
}

export function eligibleAccount(draft: MockDraft, finishedAt: string) {
  const elapsed = Date.parse(finishedAt) - Date.parse(draft.session.startedAt);
  return elapsed >= 30_000 ? draft.publicationV1?.accountId ?? null : null;
}

export function mockSubmission(draft: MockDraft, score: ReturnType<typeof scoreMock>): MockSubmissionRecord | null {
  const ownerId = eligibleAccount(draft, score.finishedAt);
  if (!ownerId || draft.session.sessionNonce !== score.clientAttemptId || !score.total) return null;
  const courses = [...score.profile.courses].sort((a, b) => b.correct / b.total - a.correct / a.total);
  const { coreQuestions, domainQuestions, fallbackQuestions } = score.composition;
  return {
    clientAttemptId: score.clientAttemptId, ownerId,
    attempt: {
      client_attempt_id: score.clientAttemptId, mode: score.mockMode, source: score.source,
      programme: score.programme, score: score.correct, total: score.total,
      percentage: Math.round(10_000 * score.correct / score.total) / 100,
      core_questions: coreQuestions, domain_questions: domainQuestions, fallback_questions: fallbackQuestions,
      fallback_reason: fallbackQuestions ? 'Insufficient unseen Domain Core bank questions' : null,
      strongest_course: courses[0]?.courseId ?? null,
      weakest_course: courses.at(-1)?.courseId ?? null,
      started_at: score.startedAt, finished_at: score.finishedAt, schema_version: 1,
    },
  };
}
