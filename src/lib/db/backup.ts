import {
  db,
  type BookmarkRecord,
  type ChatThreadRecord,
  type ExposureRecord,
  type ProgressRecord,
  type QuizAttemptRecord,
  type ReviewCardRecord,
  type UsageRecord,
} from './database';
import { clearSettings, readSettings, updateSettings } from '../settings/store';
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
  exposures?: ExposureRecord[];
}

/** Exports study data. API keys are excluded so a backup file is safe to share. */
export async function exportBackup(): Promise<BackupFile> {
  const settings = readSettings();
  const { apiKey: _apiKey, ...byokWithoutKey } = settings.byok;
  void _apiKey;
  return {
    app: 'nsct-prep',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: { ...settings, byok: { ...byokWithoutKey, apiKey: '' } },
    progress: await db.progress.toArray(),
    quizAttempts: await db.quizAttempts.toArray(),
    reviewDeck: await db.reviewDeck.toArray(),
    chatThreads: await db.chatThreads.toArray(),
    bookmarks: await db.bookmarks.toArray(),
    usageLog: await db.usageLog.toArray(),
    exposures: await db.exposures.toArray(),
  };
}

function isBackupFile(value: unknown): value is BackupFile {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<BackupFile>;
  return candidate.app === 'nsct-prep' && candidate.version === 1;
}

export async function importBackup(raw: string): Promise<void> {
  const parsed: unknown = JSON.parse(raw);
  if (!isBackupFile(parsed)) throw new Error('Not an NSCT Prep backup file.');

  await db.transaction(
    'rw',
    [db.progress, db.quizAttempts, db.reviewDeck, db.chatThreads, db.bookmarks, db.usageLog, db.exposures, db.mockDrafts],
    async () => {
      await Promise.all([
        db.progress.clear(),
        db.quizAttempts.clear(),
        db.reviewDeck.clear(),
        db.chatThreads.clear(),
        db.bookmarks.clear(),
        db.usageLog.clear(),
        db.exposures.clear(),
        db.mockDrafts.clear(),
      ]);
      await Promise.all([
        db.progress.bulkPut(parsed.progress ?? []),
        db.quizAttempts.bulkPut(parsed.quizAttempts ?? []),
        db.reviewDeck.bulkPut(parsed.reviewDeck ?? []),
        db.chatThreads.bulkPut(parsed.chatThreads ?? []),
        db.bookmarks.bulkPut(parsed.bookmarks ?? []),
        db.usageLog.bulkPut(parsed.usageLog ?? []),
        db.exposures.bulkPut(parsed.exposures ?? []),
      ]);
    },
  );

  const imported = parsed.settings ?? DEFAULT_SETTINGS;
  updateSettings((previous) => ({
    ...imported,
    byok: { ...imported.byok, apiKey: previous.byok.apiKey },
  }));
}

export async function eraseAllData(): Promise<void> {
  await db.transaction(
    'rw',
    [db.progress, db.quizAttempts, db.reviewDeck, db.chatThreads, db.bookmarks, db.usageLog, db.exposures, db.mockDrafts],
    async () => {
      await Promise.all([
        db.progress.clear(),
        db.quizAttempts.clear(),
        db.reviewDeck.clear(),
        db.chatThreads.clear(),
        db.bookmarks.clear(),
        db.usageLog.clear(),
        db.exposures.clear(),
        db.mockDrafts.clear(),
      ]);
    },
  );
  clearSettings();
}
