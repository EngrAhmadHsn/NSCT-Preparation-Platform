'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import {
  db,
  type BookmarkRecord,
  type ChatThreadRecord,
  type ProgressRecord,
  type QuizAttemptRecord,
  type ReviewCardRecord,
} from './database';

export function useCourseProgress(courseId: string): ProgressRecord | undefined {
  return useLiveQuery(() => db.progress.get(courseId), [courseId]);
}

export function useAllProgress(): ProgressRecord[] {
  return useLiveQuery(() => db.progress.toArray(), []) ?? [];
}

export function useQuizAttempts(courseId: string, limit = 20): QuizAttemptRecord[] {
  return (
    useLiveQuery(
      async () => {
        const rows = await db.quizAttempts.where('courseId').equals(courseId).toArray();
        return rows.sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, limit);
      },
      [courseId, limit],
    ) ?? []
  );
}

function dueCardsQuery(courseId: string | null): Promise<ReviewCardRecord[]> {
  const dueBefore = new Date().toISOString();
  const collection = courseId
    ? db.reviewDeck.where('courseId').equals(courseId)
    : db.reviewDeck.toCollection();
  return collection
    .filter((card) => card.dueAt <= dueBefore)
    .toArray()
    .then((cards) => cards.sort((a, b) => a.dueAt.localeCompare(b.dueAt)));
}

export function useReviewQueue(courseId: string | null, limit = 50): ReviewCardRecord[] {
  return (
    useLiveQuery(() => dueCardsQuery(courseId).then((cards) => cards.slice(0, limit)), [courseId, limit]) ?? []
  );
}

export function useDueReviewCount(courseId: string | null): number {
  return useLiveQuery(() => dueCardsQuery(courseId).then((cards) => cards.length), [courseId]) ?? 0;
}

export function useChatThreads(courseId: string): ChatThreadRecord[] {
  return (
    useLiveQuery(
      async () => {
        const rows = await db.chatThreads.where('courseId').equals(courseId).toArray();
        return rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      },
      [courseId],
    ) ?? []
  );
}

export function useChatThread(id: number | null): ChatThreadRecord | undefined {
  return useLiveQuery(() => (id === null ? undefined : db.chatThreads.get(id)), [id]);
}

export function useBookmarks(courseId: string | null): BookmarkRecord[] {
  return (
    useLiveQuery(
      async () => {
        const rows = courseId
          ? await db.bookmarks.where('courseId').equals(courseId).toArray()
          : await db.bookmarks.toArray();
        return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      },
      [courseId],
    ) ?? []
  );
}

export interface UsageTotals {
  inputTokens: number;
  outputTokens: number;
  estCostUsd: number;
}

const ZERO_USAGE: UsageTotals = { inputTokens: 0, outputTokens: 0, estCostUsd: 0 };
const SESSION_STARTED_AT = new Date().toISOString();

function sumUsage(rows: Array<{ inputTokens: number; outputTokens: number; estCostUsd: number }>): UsageTotals {
  return rows.reduce<UsageTotals>(
    (totals, row) => ({
      inputTokens: totals.inputTokens + row.inputTokens,
      outputTokens: totals.outputTokens + row.outputTokens,
      estCostUsd: totals.estCostUsd + row.estCostUsd,
    }),
    ZERO_USAGE,
  );
}

export function useUsageTotals(): UsageTotals {
  return useLiveQuery(async () => sumUsage(await db.usageLog.toArray()), []) ?? ZERO_USAGE;
}

/** Tokens and estimated cost spent since this page was loaded. */
export function useSessionUsage(): UsageTotals {
  return (
    useLiveQuery(
      async () => sumUsage(await db.usageLog.where('startedAt').aboveOrEqual(SESSION_STARTED_AT).toArray()),
      [],
    ) ?? ZERO_USAGE
  );
}
