import type { ExposureRecord, LearningAttemptRecord, LearningItemRecord, QuizAttemptRecord } from './database';
import type { QuizSession } from '../quiz/types';
import type { LearningAttemptSubmission, LearningItemSubmission } from '../supabase';

export function isMockAttempt(row: { mode: string; courseId: string | null; mockMode?: string }) {
  // Older bank mocks used practice mode and the synthetic course code MOCK.
  return row.mode === 'mock' || row.courseId?.trim().toUpperCase() === 'MOCK' || Boolean(row.mockMode);
}

export function attemptKey(row: Pick<QuizAttemptRecord, 'clientAttemptId' | 'startedAt' | 'id' | 'courseId'>) {
  return row.clientAttemptId ?? `legacy-${row.startedAt}-${row.id ?? row.courseId}`;
}

type HistoryRows = { quizAttempts: QuizAttemptRecord[]; exposures: ExposureRecord[]; learningAttempts: LearningAttemptRecord[]; learningItems: LearningItemRecord[] };
type MockReferences = { sessions: Set<string>; questions: Set<string>; exposureKeys: Set<string> };

export function mockReferences(rows: HistoryRows, draft?: QuizSession, local?: MockReferences): MockReferences {
  const sessions = new Set(local?.sessions);
  const questions = new Set(local?.questions);
  const exposureKeys = new Set(local?.exposureKeys);
  const practiceSessions = new Set<string>();
  const practiceQuestions = new Set<string>();
  for (const row of rows.quizAttempts) {
    if (isMockAttempt(row)) {
      sessions.add(attemptKey(row));
      for (const item of row.items) questions.add(item.mcqId);
    } else if (row.mode !== 'review') {
      practiceSessions.add(attemptKey(row));
      for (const item of row.items) practiceQuestions.add(item.mcqId);
    }
  }
  if (draft) {
    sessions.add(draft.sessionNonce);
    for (const question of draft.questions) questions.add(question.id);
  }
  for (const row of rows.learningAttempts) {
    if (isMockAttempt(row)) sessions.add(row.clientAttemptId);
    else if (row.mode !== 'review') practiceSessions.add(row.clientAttemptId);
  }
  for (const item of rows.learningItems) {
    if (sessions.has(item.clientAttemptId) || item.dimensions.courseId.trim().toUpperCase() === 'MOCK') questions.add(item.questionId);
    else if (practiceSessions.has(item.clientAttemptId)) practiceQuestions.add(item.questionId);
  }
  for (const row of rows.exposures) {
    // Unattributed whole-course reservations may belong to an abandoned legacy mock.
    if (row.purpose === 'mock' || questions.has(row.question.id) || (!row.purpose && !row.sourceRef && !practiceSessions.has(row.sessionNonce) && !practiceQuestions.has(row.question.id))) sessions.add(row.sessionNonce);
  }
  for (const row of rows.exposures) {
    if (sessions.has(row.sessionNonce) || exposureKeys.has(row.key)) {
      exposureKeys.add(row.key);
      questions.add(row.question.id);
    }
  }
  // A mixed review still contains aggregate scores derived from mock questions.
  for (const row of rows.quizAttempts) if (row.items.some(item => questions.has(item.mcqId))) sessions.add(attemptKey(row));
  for (const item of rows.learningItems) if (questions.has(item.questionId)) sessions.add(item.clientAttemptId);
  return { sessions, questions, exposureKeys };
}

export function learningRecords(row: QuizAttemptRecord) {
  if (row.mode === 'mock' || isMockAttempt(row) || !row.items.length) return null;
  const clientAttemptId = attemptKey(row);
  const correctCount = row.items.filter(item => item.correct).length;
  const attempt: LearningAttemptRecord = {
    clientAttemptId, ownerId: row.ownerId ?? null, mode: row.mode,
    source: row.source ?? (row.mode === 'practice' ? 'bank' : row.mode),
    courseId: row.courseId, programme: row.programme ?? null, isAdaptive: row.isAdaptive ?? false,
    startedAt: row.startedAt, finishedAt: row.finishedAt,
    questionCount: row.items.length, correctCount, percentage: Math.round(correctCount / row.items.length * 10000) / 100,
    imported: false, importBatchId: null, syncedAt: null,
  };
  const items: LearningItemRecord[] = row.items.map(item => ({
    clientAttemptId, questionId: item.mcqId,
    dimensions: item.dimensions ?? {
      courseId: row.courseId, section: 'unknown', programme: row.programme ?? null,
      bloomLevel: 'unknown', competency: 'unknown', cloCode: 'unknown', difficulty: 'unknown', isArtifactReview: false,
    },
    correct: item.correct, chosenIndex: item.chosen, responseMs: item.ms ?? null,
    reviewRating: item.reviewRating ?? null, answerSequence: item.answerSequence ?? 1, createdAt: row.finishedAt,
  }));
  return { attempt, items };
}

export function learningPayload(ownerId: string, row: LearningAttemptRecord, records: LearningItemRecord[]) {
  if (row.ownerId !== ownerId || row.mode === 'review' || row.courseId?.trim().toUpperCase() === 'MOCK' ||
    records.some(item => item.dimensions.courseId.trim().toUpperCase() === 'MOCK') || records.length !== row.questionCount ||
    records.some(item => item.clientAttemptId !== row.clientAttemptId || item.answerSequence !== 1)) throw new Error('Ineligible practice history.');
  const attempt: LearningAttemptSubmission = {
    client_attempt_id: row.clientAttemptId, mode: row.mode, source: row.source,
    course_id: row.courseId, programme: row.programme, is_adaptive: row.isAdaptive,
    started_at: row.startedAt, finished_at: row.finishedAt, imported: row.imported, import_batch_id: row.importBatchId,
  };
  const items: LearningItemSubmission[] = records.map(item => ({
    question_id: item.questionId, course_id: item.dimensions.courseId, section: item.dimensions.section,
    programme: item.dimensions.programme, bloom_level: item.dimensions.bloomLevel,
    competency: item.dimensions.competency, clo_code: item.dimensions.cloCode,
    difficulty_estimate: item.dimensions.difficulty, is_artifact_review: item.dimensions.isArtifactReview,
    correct: item.correct, response_ms: item.responseMs, review_rating: item.reviewRating, answer_sequence: item.answerSequence,
  }));
  return { attempt, items };
}
