import Dexie, { type Table } from 'dexie';
import type { UIMessage } from 'ai';
import type { MockSubmission } from '../supabase';
import type { ScoreProfile } from '../quiz/score';
import { normalizeMockDraft, type MockDraft } from '../quiz/mock-draft';
import { learningRecords } from './evidence';
import type { MockComposition, MockMode, QuestionDimensions, QuizQuestion } from '../quiz/types';

export type QuizMode = 'practice' | 'ai' | 'mock' | 'review';
export type LearningMode = 'practice' | 'ai' | 'review';
export type QuizSource = 'bank' | 'ai' | 'starter' | 'review';
export type UsageFeature = 'tutor' | 'quiz' | 'mock' | 'part-b' | 'test';
export type BookmarkKind = 'chapter' | 'note' | 'mcq' | 'chunk';

export interface ProgressRecord {
  courseId: string;
  chaptersDone: string[];
  notesRead: string[];
  lastOpened: string | null;
  updatedAt: string;
}

export interface QuizItemResult {
  mcqId: string;
  chosen: number | null;
  correct: boolean;
  ms: number | null;
  dimensions?: QuestionDimensions;
  reviewRating?: 0 | 1 | 2 | 3;
  answerSequence?: number;
}

export interface QuizAttemptRecord {
  id?: number;
  clientAttemptId?: string;
  ownerId?: string | null;
  courseId: string;
  mode: QuizMode;
  source?: QuizSource;
  mockMode?: MockMode;
  programme?: string | null;
  isAdaptive?: boolean;
  composition?: MockComposition;
  startedAt: string;
  finishedAt: string;
  total: number;
  correct: number;
  items: QuizItemResult[];
  profile?: ScoreProfile;
}

export interface MockSubmissionRecord {
  clientAttemptId: string;
  ownerId: string;
  attempt: MockSubmission;
}

export interface LearningAttemptRecord {
  clientAttemptId: string;
  ownerId: string | null;
  mode: LearningMode;
  source: QuizSource;
  courseId: string | null;
  programme: string | null;
  isAdaptive: boolean;
  startedAt: string;
  finishedAt: string;
  questionCount: number;
  correctCount: number;
  percentage: number;
  imported: boolean;
  importBatchId: string | null;
  syncedAt: string | null;
}

export interface LearningItemRecord {
  id?: number;
  clientAttemptId: string;
  questionId: string;
  dimensions: QuestionDimensions;
  correct: boolean;
  chosenIndex: number | null;
  responseMs: number | null;
  reviewRating: 0 | 1 | 2 | 3 | null;
  answerSequence: number;
  createdAt: string;
}

export interface SyncStateRecord {
  key: `learning-import:${string}`;
  value: string;
}

export interface ExposureRecord {
  key: string;
  courseId: string;
  sourceRef: string | null;
  sessionNonce: string;
  purpose?: 'practice' | 'mock';
  question: QuizQuestion;
}

export interface ReviewCardRecord {
  mcqId: string;
  courseId: string;
  ease: number;
  intervalDays: number;
  reps: number;
  lapses: number;
  dueAt: string;
  lastReviewedAt: string | null;
}

export interface ChatThreadRecord {
  id?: number;
  courseId: string;
  scope: string;
  title: string;
  messages: UIMessage[];
  updatedAt: string;
}

export interface BookmarkRecord {
  id?: number;
  kind: BookmarkKind;
  ref: string;
  courseId: string;
  label: string;
  createdAt: string;
}

export interface UsageRecord {
  id?: number;
  startedAt: string;
  provider: string;
  model: string;
  feature: UsageFeature;
  inputTokens: number;
  outputTokens: number;
  estCostUsd: number;
}

export class NsctDatabase extends Dexie {
  progress!: Table<ProgressRecord, string>;
  quizAttempts!: Table<QuizAttemptRecord, number>;
  reviewDeck!: Table<ReviewCardRecord, string>;
  chatThreads!: Table<ChatThreadRecord, number>;
  bookmarks!: Table<BookmarkRecord, number>;
  usageLog!: Table<UsageRecord, number>;
  exposures!: Table<ExposureRecord, string>;
  mockDrafts!: Table<MockDraft, 'part-a'>;
  mockSubmissions!: Table<MockSubmissionRecord, string>;
  learningAttempts!: Table<LearningAttemptRecord, string>;
  learningItems!: Table<LearningItemRecord, number>;
  syncState!: Table<SyncStateRecord, SyncStateRecord['key']>;

  constructor() {
    super('nsct-prep');
    this.version(1).stores({
      progress: 'courseId, updatedAt',
      quizAttempts: '++id, courseId, mode, startedAt',
      reviewDeck: 'mcqId, dueAt, courseId',
      chatThreads: '++id, courseId, updatedAt',
      bookmarks: '++id, kind, ref, courseId, createdAt',
      usageLog: '++id, startedAt, feature',
    });
    this.version(2).stores({ exposures: 'key, courseId, &question.id' });
    this.version(3).stores({ mockDrafts: 'slot' });
    this.version(4).stores({
      learningAttempts: 'clientAttemptId, ownerId, courseId, startedAt',
      learningItems: '++id, clientAttemptId, questionId, dimensions.courseId, dimensions.difficulty, createdAt',
      syncState: 'key',
    }).upgrade(async (tx) => {
      const attempts = tx.table<QuizAttemptRecord, number>('quizAttempts');
      const learningAttempts = tx.table<LearningAttemptRecord, string>('learningAttempts');
      const learningItems = tx.table<LearningItemRecord, number>('learningItems');
      for (const row of await attempts.toArray()) {
        const records = learningRecords(row);
        if (!records) continue;
        await learningAttempts.add(records.attempt);
        await learningItems.bulkAdd(records.items);
      }
      const drafts = tx.table<MockDraft, string>('mockDrafts');
      const draft = await drafts.get('part-a');
      if (draft) await drafts.put(normalizeMockDraft(draft));
    });
    this.version(5).stores({}).upgrade(async tx => {
      const drafts = tx.table<MockDraft, string>('mockDrafts');
      const draft = await drafts.get('part-a');
      if (draft) await drafts.put(normalizeMockDraft(draft));
      const attempts = tx.table<QuizAttemptRecord, number>('quizAttempts');
      await attempts.toCollection().modify(row => { delete row.ownerId; });
    });
    this.version(6).stores({ mockSubmissions: 'clientAttemptId, ownerId' }).upgrade(async tx => {
      const drafts = tx.table<MockDraft, string>('mockDrafts');
      const draft = await drafts.get('part-a');
      if (draft) await drafts.put(normalizeMockDraft(draft));
    });
  }
}

export const db = new NsctDatabase();
