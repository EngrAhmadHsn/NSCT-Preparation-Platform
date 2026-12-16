'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Loader2, Scale, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useByokReady, requestObject } from '@/lib/ai/client';
import { recordUsage } from '@/lib/ai/usage';
import type { PartBJudge } from '@/lib/ai/schemas';
import type { Framework } from '@/lib/content/server';
import { recompute, type Recomputed } from '@/lib/partb/recompute';
import { Markdown } from '@/components/markdown';

function wordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}
function clock(seconds: number): string {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

const DRAFT_KEY = 'nsct-prep:partb-draft';
let savedDraft = '';

function subscribeDraft(notify: () => void) {
  function refresh() {
    try { savedDraft = window.localStorage.getItem(DRAFT_KEY) ?? ''; }
    catch { savedDraft = ''; }
    notify();
  }
  function onStorage(event: StorageEvent) {
    if (event.key === DRAFT_KEY || event.key === null) refresh();
  }
  refresh();
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}

export function PartBSimulator({ framework, scenario, task, rubric, judgeTemplate }: {
  framework: Framework;
  scenario: string;
  task: string;
  rubric: string;
  judgeTemplate: string;
}) {
  const ready = useByokReady();
  const restored = useSyncExternalStore(subscribeDraft, () => savedDraft, () => '');
  const [change, setChange] = useState<string | null>(null);
  const draft = change ?? restored;
  const draftRestored = change === null && Boolean(restored);

  function editDraft(text: string) {
    setChange(text);
    try {
      if (text) window.localStorage.setItem(DRAFT_KEY, text);
      else window.localStorage.removeItem(DRAFT_KEY);
    } catch { /* Keep the editable draft in memory. */ }
  }
  const [started, setStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(30 * 60);
  const [judging, setJudging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ judge: PartBJudge; recomputed: Recomputed } | null>(null);
  const words = wordCount(draft);
  const inRange = words >= framework.partB.wordRange[0] && words <= framework.partB.wordRange[1];

  const hasDraft = Boolean(draft.trim());
  useEffect(() => {
    if (!hasDraft) return;
    function onBeforeUnload(e: BeforeUnloadEvent): void {
      e.preventDefault();
      e.returnValue = '';
    }
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasDraft]);

  useEffect(() => {
    if (!started || result) return;
    const tick = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(tick);
  }, [started, result]);

  async function judge(): Promise<void> {
    setJudging(true);
    setError(null);
    try {
      const template = judgeTemplate
        .replaceAll('{{SCENARIO_TEXT}}', scenario)
        .replaceAll('{{TASK_TEXT}}', task)
        .replaceAll('{{RUBRIC_TEXT}}', rubric)
        .replaceAll('{{STUDENT_PROMPT}}', draft);
      const system = template;
      const { object, usage } = await requestObject('partb-judge', {
        prompt: 'Judge the student prompt in the system instructions. Output only the JSON object matching the schema.',
        system,
        maxOutputTokens: 4000,
      });
      await recordUsage('part-b', usage);
      setResult({ judge: object, recomputed: recompute(object, framework) });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Judging failed. Check your key and model, then retry.');
    } finally {
      setJudging(false);
    }
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-lg border border-border bg-card p-5">
          <h2 className="mb-2 font-semibold">Scenario — Sailaab Alert</h2>
          <div><Markdown>{scenario}</Markdown></div>
        </article>
        <article className="rounded-lg border border-border bg-card p-5">
          <h2 className="mb-2 font-semibold">Your task</h2>
          <div><Markdown>{task}</Markdown></div>
        </article>
      </div>

      <details className="rounded-lg border border-border bg-card p-4">
        <summary className="cursor-pointer font-medium">Rubric — five criteria, 100 marks</summary>
        <div className="mt-3 grid gap-2">
          {framework.partB.criteria.map((c) => (
            <p key={c.id} className="text-sm"><strong>{c.id} ({c.weight} marks, {c.ga}):</strong> {c.title} — {c.indicators.map((i) => i.id).join(', ')}</p>
          ))}
          <p className="text-sm text-muted-foreground">Level 0–4 per criterion. Marks = weight × level ÷ 4. A clear technical error caps that criterion at level 3. Bands: {framework.partB.bands.map((b) => `${b.min}–${b.max} ${b.name}`).join(' · ')}.</p>
          <div><Markdown>{rubric}</Markdown></div>
        </div>
      </details>

      <section className="grid gap-3 rounded-lg border border-border bg-card p-5" aria-labelledby="draft-h">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="draft-h" className="font-semibold">Write your prompt (30 minutes)</h2>
          <Badge variant={inRange ? 'secondary' : 'warning'}>{words} / {framework.partB.wordRange[0]}–{framework.partB.wordRange[1]} words</Badge>
          <Badge variant="outline"><Timer className="size-3.5" /> <span className="tabular-nums">{clock(secondsLeft)}</span></Badge>
          {!started ? <Button size="sm" onClick={() => setStarted(true)}>Start 30-minute timer</Button> : null}
        </div>
        <Label htmlFor="partb-draft">Your prompt to the AI assistant (plain text; only this is marked)</Label>
        <Textarea
          id="partb-draft"
          rows={12}
          value={draft}
          onChange={(e) => editDraft(e.target.value)}
          placeholder="I am a … graduate. You are my technical partner…"
          aria-describedby="partb-help"
        />
        <p id="partb-help" className="text-sm text-muted-foreground">
          Start by stating your discipline. Refer to the scenario instead of copying it. Address the assistant, never the examiner.
        </p>
        {draftRestored ? (
          <p role="status" className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            Draft restored from this device — it autosaves as you type.
            <Button size="sm" variant="ghost" onClick={() => editDraft('')}>Clear draft</Button>
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">Your draft autosaves to this device as you type, so navigating away will not lose it.</p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void judge()} disabled={!ready || judging || words < 30}>
            {judging ? <Loader2 className="animate-spin" /> : <Scale />} Judge my prompt with my key
          </Button>
          {!ready ? <span className="text-sm text-muted-foreground"><Link href="/settings#ai-tools" className="text-primary underline">Connect an API key in Settings</Link> to get rubric feedback.</span> : null}
          {!inRange ? <span className="text-sm text-warning">Exam range is 300–600 words; you have {words}.</span> : null}
        </div>
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      </section>

      {result ? (
        <section className="grid gap-4 rounded-lg border border-border bg-card p-5" aria-labelledby="result-h" role="status">
          <h2 id="result-h" className="font-semibold">Judge result — recomputed locally</h2>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">Recomputed total: {result.recomputed.total}/100 · {result.recomputed.band}</Badge>
            <Badge variant="outline">Model said: {result.recomputed.modelTotal}/100 · {result.recomputed.modelBand}</Badge>
            {result.judge.discipline_stated ? <Badge variant="outline">Discipline: {result.judge.discipline_stated}</Badge> : <Badge variant="warning">No discipline stated</Badge>}
          </div>
          {Math.abs(result.recomputed.total - result.recomputed.modelTotal) > 0.01 || result.recomputed.band !== result.recomputed.modelBand ? (
            <p className="text-sm text-warning" role="alert">The model’s arithmetic disagrees with the rubric. The recomputed marks above follow weight × level ÷ 4 (technical-error cap at level 3) — trust those.</p>
          ) : null}
          <div className="grid gap-3">
            {result.recomputed.criteria.map((c) => (
              <article key={c.id} className="rounded-md border border-border p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <strong>{c.id} — {c.title}</strong>
                  <Badge variant="secondary">Level {c.level}/4 · {c.marks}/{c.weight} marks</Badge>
                  {c.technicalError ? <Badge variant="warning">Technical error (capped at 3): {c.technicalError}</Badge> : null}
                  {c.discrepancy ? <Badge variant="warning">Recomputed differs from model</Badge> : null}
                </div>
                {c.feedback ? <p className="mt-1 text-sm">{c.feedback}</p> : null}
                <ul className="mt-2 grid gap-1 text-sm">
                  {c.indicators.map((ind) => (
                    <li key={ind.id} className="flex gap-2">
                      <span className={ind.present ? 'text-primary' : 'text-muted-foreground'}>{ind.present ? '●' : '○'} {ind.id}</span>
                      {ind.present && ind.evidence ? <span className="italic text-muted-foreground">“{ind.evidence}”</span> : <span className="text-muted-foreground">not evidenced</span>}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            GA attainment (level ≥ {framework.partB.gaAttainmentLevel}): {Object.entries(result.recomputed.gaAttained).map(([ga, ok]) => `${ga}: ${ok ? 'attained' : 'not yet'}`).join(' · ')}.
            {' '}Flags: off-topic {String(result.judge.flags.off_topic)}, examiner-directed {String(result.judge.flags.examiner_directed)}, copied share {result.judge.flags.copied_share_pct}%, low confidence {String(result.judge.flags.low_confidence)}.
          </p>
        </section>
      ) : null}
    </div>
  );
}
