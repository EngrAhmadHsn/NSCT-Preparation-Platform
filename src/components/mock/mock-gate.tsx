'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { updateSettings } from '@/lib/settings/store';

export type MockProgramme = { name: string; courseIds: string[] };

export function MockProgrammeGate({ programmes, current }: { programmes: MockProgramme[]; current?: MockProgramme }) {
  function pick(name: string): void {
    const programme = programmes.find((p) => p.name === name);
    updateSettings((prev) => ({
      ...prev,
      examProfile: { ...prev.examProfile, programme: programme?.name ?? '', courseIds: programme?.courseIds ?? [] },
    }));
  }

  return (
    <section className="grid gap-2 rounded-lg border border-border bg-card p-4" aria-label="Section II programme">
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid min-w-0 gap-1">
          <Label htmlFor="mock-programme">Section II programme</Label>
          <select id="mock-programme" className="min-h-11 rounded-md border border-input bg-card px-2 text-base" value={current?.name ?? ''} onChange={(e) => pick(e.target.value)}>
            <option value="">Choose your programme…</option>
            {programmes.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
          </select>
        </div>
        {current ? <Badge variant="secondary">Papers: {current.courseIds.join(', ')}</Badge> : <span className="text-sm text-warning">Required — the mock needs your 3 Section II courses.</span>}
      </div>
      <p className="text-xs text-muted-foreground">See the <Link href="/syllabus" className="text-primary underline-offset-4 hover:underline">Syllabus page</Link> for weights and competencies.</p>
    </section>
  );
}
