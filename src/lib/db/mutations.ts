import {
  db,
  type BookmarkRecord,
  type ChatThreadRecord,
  type ProgressRecord,
  type QuizAttemptRecord,
  type QuizMode,
  type ReviewCardRecord,
  type UsageRecord,
} from './database';
import { learningRecords } from './evidence';

async function readProgress(courseId: string): Promise<ProgressRecord> {
  const existing = await db.progress.get(courseId);
  return (
    existing ?? {
      courseId,
      chaptersDone: [],
      notesRead: [],
      lastOpened: null,
      updatedAt: new Date().toISOString(),
    }
  );
}

export async function setChapterDone(courseId: string, sourceRef: string, done: boolean): Promise<void> {
  const record = await readProgress(courseId);
  const set = new Set(record.chaptersDone);
  if (done) set.add(sourceRef);
  else set.delete(sourceRef);
  await db.progress.put({
    ...record,
    chaptersDone: [...set],
    updatedAt: new Date().toISOString(),
  });
}

export async function setNoteRead(courseId: string, notePath: string, read: boolean): Promise<void> {
  const record = await readProgress(courseId);
  const set = new Set(record.notesRead);
  if (read) set.add(notePath);
  else set.delete(notePath);
  await db.progress.put({
    ...record,
    notesRead: [...set],
    updatedAt: new Date().toISOString(),
  });
}

export async function setLastOpened(courseId: string, sourceRef: string): Promise<void> {
  const record = await readProgress(courseId);
  if (record.lastOpened === sourceRef) return;
  await db.progress.put({
    ...record,
    lastOpened: sourceRef,
    updatedAt: new Date().toISOString(),
  });
}

export async function recordQuizAttempt(attempt: Omit<QuizAttemptRecord, 'id'>): Promise<number> {
  const row = { ...attempt, clientAttemptId: attempt.clientAttemptId ?? crypto.randomUUID() };
  const records = learningRecords(row);
  return db.transaction('rw', db.quizAttempts, db.learningAttempts, db.learningItems, async () => {
    const id = await db.quizAttempts.add(row);
    if (records) {
      await db.learningAttempts.add(records.attempt);
      await db.learningItems.bulkAdd(records.items);
    }
    return id;
  });
}

export async function saveReviewCard(card: ReviewCardRecord): Promise<void> {
  await db.reviewDeck.put(card);
}

export async function removeReviewCard(mcqId: string): Promise<void> {
  await db.reviewDeck.delete(mcqId);
}

export async function saveChatThread(thread: ChatThreadRecord): Promise<number> {
  if (thread.id === undefined) return db.chatThreads.add(thread);
  await db.chatThreads.put(thread);
  return thread.id;
}

export async function deleteChatThread(id: number): Promise<void> {
  await db.chatThreads.delete(id);
}

export async function addBookmark(bookmark: Omit<BookmarkRecord, 'id' | 'createdAt'>): Promise<void> {
  const existing = await db.bookmarks.where('ref').equals(bookmark.ref).first();
  if (existing) return;
  await db.bookmarks.add({ ...bookmark, createdAt: new Date().toISOString() });
}

export async function removeBookmark(id: number): Promise<void> {
  await db.bookmarks.delete(id);
}

export async function logUsage(entry: Omit<UsageRecord, 'id'>): Promise<void> {
  await db.usageLog.add(entry);
}

export async function recentQuizAccuracy(
  courseId: string,
  mode: QuizMode | null,
  limit = 10,
): Promise<number | null> {
  const rows = await db.quizAttempts.where('courseId').equals(courseId).toArray();
  const filtered = mode ? rows.filter((row) => row.mode === mode) : rows;
  if (filtered.length === 0) return null;
  const recent = filtered.sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, limit);
  const total = recent.reduce((sum, row) => sum + row.total, 0);
  if (total === 0) return null;
  const correct = recent.reduce((sum, row) => sum + row.correct, 0);
  return correct / total;
}
