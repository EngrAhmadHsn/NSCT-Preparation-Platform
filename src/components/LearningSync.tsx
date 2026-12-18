'use client';

import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { chooseLearningSync, learningSyncState, syncPracticeAttempt } from '@/lib/db/learning';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';

export function LearningSync({ ownerId, refresh }: { ownerId: string; refresh: () => Promise<void> }) {
  const state = useLiveQuery(() => learningSyncState(ownerId), [ownerId]);
  const [later, setLater] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const guest = state?.ownerId === ownerId ? state.guest : [];
  const nextId = state?.ownerId === ownerId ? state.pending[0] : undefined;
  useEffect(() => {
    const online = () => setRetry(n => n + 1);
    window.addEventListener('online', online);
    return () => window.removeEventListener('online', online);
  }, []);
  useEffect(() => {
    if (!nextId) return;
    let active = true;
    void syncPracticeAttempt(ownerId, nextId).then(async () => {
      if (active) setError('');
      await refresh();
    }).catch(() => { if (active) setError('Practice is saved on this device. Cloud sync could not finish.'); });
    return () => { active = false; };
  }, [ownerId, nextId, refresh, retry]);

  if (!state || state.ownerId !== ownerId) return null;
  if (state.decision) return nextId && error ? <p className="site-width text-sm" role="status">{error} <Button size="sm" variant="outline" onClick={() => setRetry(n => n + 1)}>Retry sync</Button></p> : null;
  async function decide(sync: boolean) {
    if (!state || busy) return;
    setBusy(true);
    try { await chooseLearningSync(ownerId, sync); }
    catch { setError('Could not save your choice. Nothing was uploaded.'); }
    finally { setBusy(false); }
  }
  return <>
    {later ? <div className="site-width flex flex-wrap items-center gap-2 pb-4 text-sm"><span>Practice history stays local until you decide.</span><Button variant="outline" size="sm" onClick={() => setLater(false)}>Choose practice sync</Button></div> : null}
    <Dialog modal={false} open={!later} onOpenChange={open => setLater(!open)}><DialogContent className="top-auto bottom-4 translate-y-0" onOpenAutoFocus={event => event.preventDefault()}><DialogHeader className="pr-8">
      <DialogTitle>Sync practice history?</DialogTitle>
      <DialogDescription>This device has {guest.length} guest practice sessions ({guest.reduce((n, row) => n + row.questionCount, 0)} answers). Only import history that belongs to you.</DialogDescription>
    </DialogHeader>
      <p className="text-sm">Sync past and future practice with this account to use your accuracy by course, competency, cognitive level, learning outcome and difficulty across devices. This import excludes mock scores, question text, answer choices, chats and API keys. New signed-in mocks have a separate public leaderboard.</p>
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={() => void decide(true)}>Sync past practice history</Button><Button disabled={busy} variant="outline" onClick={() => void decide(false)}>Keep local only</Button></div>
    </DialogContent></Dialog>
  </>;
}
