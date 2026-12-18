'use client';

import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useSettings, updateSettings } from '@/lib/settings/store';

export function ProgrammePicker({ programmes }: { programmes: Array<{ name: string; courseIds: string[] }> }) {
  const settings = useSettings();
  const current = settings.examProfile.programme;

  function pick(name: string): void {
    const prog = programmes.find((p) => p.name === name);
    updateSettings((prev) => ({ ...prev, examProfile: { programme: name, courseIds: prog?.courseIds ?? [] } }));
  }

  return (
    <section className="grid gap-3 rounded-lg border border-border bg-card p-5" aria-labelledby="pick-h">
      <h2 id="pick-h" className="font-semibold">Your programme</h2>
      <p className="text-sm text-muted-foreground">Sets Section II for mocks on this device. Your programme appears with signed-in mock scores and is included in private practice sync if you opt in.</p>
      <div className="grid max-w-xl gap-1">
        <Label htmlFor="syllabus-programme">Programme (Section II paper)</Label>
        <select id="syllabus-programme" className="min-h-11 rounded-md border border-input bg-card px-2 text-base" value={current} onChange={(e) => pick(e.target.value)}>
          <option value="">Choose your programme…</option>
          {programmes.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
        </select>
      </div>
      {current ? (
        <p className="text-sm">Selected: <Badge variant="secondary">{current}</Badge> <span className="text-muted-foreground">papers {(programmes.find((p) => p.name === current)?.courseIds ?? []).join(', ')}</span></p>
      ) : null}
    </section>
  );
}
