'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { Download, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { hasByok, useSettings, updateSettings } from '@/lib/settings/store';
import { ByokDialog } from './byok-dialog';
import { UsageMeter } from './usage-meter';
import type { ThemePreference } from '@/lib/settings/types';
import { eraseAllData, exportBackup, importBackup } from '@/lib/db/backup';
import { dbDownload } from './backup-download';

export function SettingsPanel({ programmes }: { programmes: Array<{ name: string; courseIds: string[] }> }) {
  const settings = useSettings();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmErase, setConfirmErase] = useState(false);

  async function doExport(): Promise<void> {
    setBusy(true); setError(null); setMessage(null);
    try {
      const backup = await exportBackup();
      dbDownload('nsct-prep-backup.json', JSON.stringify(backup, null, 2));
      setMessage('Backup downloaded. It contains no API keys.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    } finally { setBusy(false); }
  }

  async function doImport(file: File): Promise<void> {
    setBusy(true); setError(null); setMessage(null);
    try {
      await importBackup(await file.text());
      setMessage('Backup imported. Your existing API keys were kept.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally { setBusy(false); }
  }

  async function doErase(): Promise<void> {
    setConfirmErase(false);
    setBusy(true); setError(null); setMessage(null);
    try {
      await eraseAllData();
      setMessage('All local data erased.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erase failed.');
    } finally { setBusy(false); }
  }

  function setProgramme(name: string): void {
    const prog = programmes.find((p) => p.name === name);
    updateSettings((prev) => ({ ...prev, examProfile: { programme: name, courseIds: prog?.courseIds ?? [] } }));
  }

  return (
    <div className="grid gap-6">
      <section className="grid gap-3 rounded-lg border border-border bg-card p-5" aria-labelledby="exam-profile-h">
        <h2 id="exam-profile-h" className="font-semibold">Your Section II programme</h2>
        <p className="text-sm text-muted-foreground">Section II is 25% of Part A: your 3 Domain Core courses at 8.33% each. This drives the mock exam.</p>
        <div className="grid gap-1">
          <Label htmlFor="programme-select">Programme</Label>
          <select id="programme-select" className="min-h-11 max-w-xl rounded-md border border-input bg-card px-2 text-base" value={settings.examProfile.programme} onChange={(e) => setProgramme(e.target.value)}>
            <option value="">Choose your programme…</option>
            {programmes.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
          </select>
          {settings.examProfile.courseIds.length > 0 ? <p className="text-sm text-muted-foreground">Papers: {settings.examProfile.courseIds.join(', ')}</p> : null}
        </div>
        <p className="text-sm"><Link className="text-primary underline-offset-4 hover:underline" href="/syllabus">See the full blueprint on the Syllabus page</Link></p>
      </section>

      <section className="grid gap-3 rounded-lg border border-border bg-card p-5" aria-labelledby="ui-h">
        <h2 id="ui-h" className="font-semibold">Display</h2>
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1">
            <Label htmlFor="theme-select">Theme</Label>
            <select id="theme-select" className="min-h-11 rounded-md border border-input bg-card px-2 text-base" value={settings.ui.theme} onChange={(e) => updateSettings((prev) => ({ ...prev, ui: { ...prev.ui, theme: e.target.value as ThemePreference } }))}>
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="reduce-motion" checked={settings.ui.reduceMotion} onCheckedChange={(checked) => updateSettings((prev) => ({ ...prev, ui: { ...prev.ui, reduceMotion: checked } }))} />
            <Label htmlFor="reduce-motion">Reduce motion</Label>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">Theme and motion apply immediately and are remembered on this device. Your OS preference is respected when set to System.</p>
      </section>

      <section id="ai-tools" tabIndex={-1} className="study-panel grid gap-4" aria-labelledby="ai-tools-h">
        <h2 id="ai-tools-h">Optional AI tools</h2>
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <div className="grid justify-items-start gap-2">
            <p className="text-sm text-muted-foreground">{hasByok(settings.byok) ? `Connected: ${settings.byok.label || 'Custom provider'} · ${settings.byok.model}` : 'No API key set. Reading, starter questions and past-paper drills work without one.'}</p>
            <ByokDialog />
          </div>
          <div className="grid gap-2"><h3 className="font-semibold">Token usage</h3><UsageMeter /></div>
        </div>
      </section>

      <section className="grid gap-3 rounded-lg border border-border bg-card p-5" aria-labelledby="data-h">
        <h2 id="data-h" className="font-semibold">Your data</h2>
        <p className="text-sm text-muted-foreground">
          Guest mocks and all mock answers stay on this device. New signed-in mocks submit a score summary for the public leaderboard, with your name, avatar, programme and optional roll number. Change roll-number visibility in your profile. Practice uploads only after you choose private sync. Reports and basic usage events may be sent even as a guest.
          Your AI provider receives the requests you make. Backups include study data and chats, but exclude API keys and mocks. Import keeps your device’s mocks and replaces other study data. Local import or erase does not delete remote records.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => void doExport()} disabled={busy}><Download /> Export backup (no keys)</Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={busy}><Upload /> Import backup</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Import backup file" onChange={(e) => { const f = e.target.files?.[0]; if (f) void doImport(f); e.target.value = ''; }} />
          {confirmErase ? (
            <>
              <span role="alert" className="text-sm font-medium text-destructive">Erase all study data and settings on this device? This cannot be undone.</span>
              <Button variant="destructive" onClick={() => void doErase()} disabled={busy}><Trash2 /> Yes, erase everything</Button>
              <Button variant="outline" onClick={() => setConfirmErase(false)} disabled={busy}>Keep my data</Button>
            </>
          ) : (
            <Button variant="destructive" onClick={() => setConfirmErase(true)} disabled={busy}><Trash2 /> Erase everything</Button>
          )}
        </div>
        {message ? <p role="status" className="text-sm text-primary">{message}</p> : null}
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      </section>
    </div>
  );
}
