import {
  db,
  type BookmarkRecord,
  type ChatThreadRecord,
  type ExposureRecord,
  type LearningAttemptRecord,
  type LearningItemRecord,
  type ProgressRecord,
  type QuizAttemptRecord,
  type ReviewCardRecord,
  type UsageRecord,
} from './database';
import { clearSettings, readSettings, updateSettings } from '../settings/store';
import { attemptKey, learningRecords, mockReferences } from './evidence';
import { DEFAULT_SETTINGS, type Settings } from '../settings/types';

export interface BackupFile {
  app: 'nsct-prep';
  version: 1;
  exportedAt: string;
  settings: Settings;
  progress: ProgressRecord[];
  quizAttempts: QuizAttemptRecord[];
  reviewDeck: ReviewCardRecord[];
  chatThreads: ChatThreadRecord[];
  bookmarks: BookmarkRecord[];
  usageLog: UsageRecord[];
  learningAttempts?: LearningAttemptRecord[];
  learningItems?: LearningItemRecord[];
  exposures?: ExposureRecord[];
}

type History = Required<Pick<BackupFile, 'quizAttempts' | 'exposures' | 'learningAttempts' | 'learningItems' | 'reviewDeck' | 'bookmarks' | 'usageLog'>>;

async function readHistory(): Promise<History> {
  const [quizAttempts, exposures, learningAttempts, learningItems, reviewDeck, bookmarks, usageLog] = await Promise.all([
    db.quizAttempts.toArray(), db.exposures.toArray(), db.learningAttempts.toArray(), db.learningItems.toArray(),
    db.reviewDeck.toArray(), db.bookmarks.toArray(), db.usageLog.toArray(),
  ]);
  return { quizAttempts, exposures, learningAttempts, learningItems, reviewDeck, bookmarks, usageLog };
}

function selectHistory(rows: History, refs: ReturnType<typeof mockReferences>, scope: 'portable' | 'device'): History {
  const keep = (privateRow: boolean) => privateRow === (scope === 'device');
  const learningAttempts = rows.learningAttempts.filter(row => keep(refs.sessions.has(row.clientAttemptId)));
  const learningIds = new Set(learningAttempts.map(row => row.clientAttemptId));
  return {
    quizAttempts: rows.quizAttempts.filter(row => keep(refs.sessions.has(attemptKey(row)))),
    exposures: rows.exposures.filter(row => keep(refs.sessions.has(row.sessionNonce) || refs.questions.has(row.question.id) || refs.exposureKeys.has(row.key))),
    reviewDeck: rows.reviewDeck.filter(row => keep(refs.questions.has(row.mcqId))),
    bookmarks: rows.bookmarks.filter(row => keep(row.kind === 'mcq' && refs.questions.has(row.ref))),
    usageLog: rows.usageLog.filter(row => keep(row.feature === 'mock')),
    learningAttempts,
    learningItems: rows.learningItems.filter(row => learningIds.has(row.clientAttemptId)),
  };
}

export async function exportBackup(): Promise<BackupFile> {
  const settings = readSettings();
  return db.transaction('r', db.tables, async () => {
    const [history, draft, progress, chatThreads] = await Promise.all([
      readHistory(), db.mockDrafts.get('part-a'), db.progress.toArray(), db.chatThreads.toArray(),
    ]);
    const portable = selectHistory(history, mockReferences(history, draft?.session), 'portable');
    return {
      app: 'nsct-prep', version: 1, exportedAt: new Date().toISOString(),
      settings: { ...settings, byok: { ...settings.byok, apiKey: '' } }, progress, chatThreads,
      ...portable,
      quizAttempts: portable.quizAttempts.map(row => ({ ...row, ownerId: null })),
      learningAttempts: portable.learningAttempts.map(localPractice),
    };
  });
}

function localPractice(row: LearningAttemptRecord): LearningAttemptRecord {
  return { ...row, ownerId: null, syncedAt: null, imported: false, importBatchId: null };
}

function withoutLocalId<T extends { id?: number }>(row: T): T {
  const copy = { ...row };
  delete copy.id;
  return copy;
}

export async function importBackup(raw: string): Promise<void> {
  const file = JSON.parse(raw) as Partial<BackupFile> | null;
  if (file?.app !== 'nsct-prep' || file.version !== 1 || !Array.isArray(file.quizAttempts)) throw new Error('Not an NSCT Prep backup file.');
  const quizAttempts = file.quizAttempts;
  const legacy = file.learningAttempts && file.learningItems ? [] : quizAttempts.flatMap(row => learningRecords(row) ?? []);
  const normalized = file.learningAttempts !== undefined && file.learningItems !== undefined;
  const incoming: History = {
    quizAttempts, exposures: file.exposures ?? [], reviewDeck: file.reviewDeck ?? [], bookmarks: file.bookmarks ?? [], usageLog: file.usageLog ?? [],
    learningAttempts: normalized ? file.learningAttempts! : legacy.map(row => row.attempt),
    learningItems: normalized ? file.learningItems! : legacy.flatMap(row => row.items),
  };
  await db.transaction('rw', db.tables, async () => {
    const [local, draft] = await Promise.all([readHistory(), db.mockDrafts.get('part-a')]);
    const privateRefs = mockReferences(local, draft?.session);
    const saved = selectHistory(local, privateRefs, 'device');
    const restored = selectHistory(incoming, mockReferences(incoming, undefined, privateRefs), 'portable');
    // A portable backup cannot replace the device's sitting or its pending score submissions.
    const replace = [db.progress, db.chatThreads, db.quizAttempts, db.exposures, db.reviewDeck,
      db.bookmarks, db.usageLog, db.learningAttempts, db.learningItems, db.syncState];
    await Promise.all(replace.map(table => table.clear()));
    await Promise.all([
      db.progress.bulkPut(file.progress ?? []), db.chatThreads.bulkPut(file.chatThreads ?? []),
      db.quizAttempts.bulkAdd([...saved.quizAttempts, ...restored.quizAttempts.map(row => withoutLocalId({ ...row, ownerId: null, clientAttemptId: attemptKey(row) }))]),
      db.exposures.bulkPut([...restored.exposures, ...saved.exposures]),
      db.reviewDeck.bulkPut([...restored.reviewDeck, ...saved.reviewDeck]),
      db.bookmarks.bulkAdd([...saved.bookmarks, ...restored.bookmarks.map(withoutLocalId)]),
      db.usageLog.bulkAdd([...saved.usageLog, ...restored.usageLog.map(withoutLocalId)]),
      db.learningAttempts.bulkPut([...saved.learningAttempts, ...restored.learningAttempts.map(localPractice)]),
      db.learningItems.bulkAdd([...saved.learningItems, ...restored.learningItems.map(withoutLocalId)]),
    ]);
  });
  const imported = file.settings ?? DEFAULT_SETTINGS;
  updateSettings(previous => ({ ...imported, byok: previous.byok }));
}

export async function eraseAllData(): Promise<void> {
  await db.transaction('rw', db.tables, () => Promise.all(db.tables.map(table => table.clear())));
  clearSettings();
}
