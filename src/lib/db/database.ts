import Dexie, { type Table } from 'dexie';
import type { UIMessage } from 'ai';
import type { ScoreProfile } from '../quiz/score';
import type { QuizQuestion } from '../quiz/types';
import type { MockDraft } from '../quiz/mock-draft';

export type QuizMode = 'practice' | 'ai' | 'mock' | 'review';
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
  ms: number;
}

export interface QuizAttemptRecord {
  id?: number;
  courseId: string;
  mode: QuizMode;
  startedAt: string;
  finishedAt: string;
  total: number;
  correct: number;
  items: QuizItemResult[];
  profile?: ScoreProfile;
}

export interface ExposureRecord {
  key: string;
  courseId: string;
  sourceRef: string | null;
  sessionNonce: string;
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
  }
}

export const db = new NsctDatabase();
