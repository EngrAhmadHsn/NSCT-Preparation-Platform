import { db } from './database';
import { isMockAttempt, learningPayload } from './evidence';
import { ingestLearningBatch } from '../supabase';

function owned(ownerId: string | null) {
  const rows = ownerId ? db.learningAttempts.where('ownerId').equals(ownerId) : db.learningAttempts.filter(row => row.ownerId === null);
  return rows.filter(row => row.mode !== 'review' && !isMockAttempt(row));
}

export async function readAdaptiveEvidence(ownerId: string | null) {
  return db.transaction('r', db.learningAttempts, db.learningItems, async () => {
    const attempts = await owned(ownerId).toArray();
    const byId = new Map(attempts.map(row => [row.clientAttemptId, row]));
    const items = await db.learningItems.where('clientAttemptId').anyOf([...byId.keys()]).toArray();
    return { rows: items.map(item => ({ attempt: byId.get(item.clientAttemptId)!, item })), at: Date.now() };
  });
}

const importKey = (ownerId: string) => `learning-import:${ownerId}` as const;
export async function learningSyncState(ownerId: string) {
  return db.transaction('r', db.syncState, db.learningAttempts, async () => {
    const marker = await db.syncState.get(importKey(ownerId));
    const guest = !marker ? await owned(null).toArray() : [];
    const pending = marker && marker.value !== 'local' ? await owned(ownerId).filter(row => !row.syncedAt).primaryKeys() : [];
    return { ownerId, decision: marker?.value, guest, pending };
  });
}

export async function chooseLearningSync(ownerId: string, sync: boolean) {
  await db.transaction('rw', db.syncState, db.learningAttempts, async () => {
    const key = importKey(ownerId);
    if (await db.syncState.get(key)) return;
    const batch = sync ? crypto.randomUUID() : 'local';
    if (sync) {
      const rows = await owned(null).toArray();
      await db.learningAttempts.bulkPut(rows.map(row => ({ ...row, ownerId, imported: true, importBatchId: batch })));
    }
    await db.syncState.add({ key, value: batch });
  });
}

export async function syncPracticeAttempt(ownerId: string, id: string) {
  const payload = await db.transaction('r', db.learningAttempts, db.learningItems, db.syncState, async () => {
    const marker = await db.syncState.get(importKey(ownerId));
    const row = await db.learningAttempts.get(id);
    if (!marker || marker.value === 'local' || !row || row.syncedAt || row.ownerId !== ownerId) return null;
    return learningPayload(ownerId, row, await db.learningItems.where('clientAttemptId').equals(id).toArray());
  });
  if (!payload) return;
  await ingestLearningBatch(ownerId, payload.attempt, payload.items);
  await db.transaction('rw', db.learningAttempts, async () => {
    if ((await db.learningAttempts.get(id))?.ownerId === ownerId) await db.learningAttempts.update(id, { syncedAt: new Date().toISOString() });
  });
}
