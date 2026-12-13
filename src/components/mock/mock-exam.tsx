'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flag, Loader2, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { fetchMcqs, shuffle, usableMcqs } from '@/lib/content/client';
import { recordQuizAttempt } from '@/lib/db/mutations';
import { useSettings } from '@/lib/settings/store';
import type { QuizQuestion } from '@/components/quiz/quiz-runner';
import { cn } from '@/lib/utils';

export interface MockAllocation {
  courseId: string;
  section: 'I' | 'II';
  count: number;
  available: number;
}

function allocate(total: number, sectionI: string[], sectionII: string[]): Array<{ courseId: string; section: 'I' | 'II'; count: number }> {
  const sectionICount = Math.round(total * 0.75);
  const sectionIICount = total - sectionICount;
  const perI = Math.floor(sectionICount / Math.max(sectionI.length, 1));
  const perII = Math.floor(sectionIICount / Math.max(sectionII.length, 1));
  const out: Array<{ courseId: string; section: 'I' | 'II'; count: number }> = [];
  for (const id of sectionI) out.push({ courseId: id, section: 'I', count: perI });
  for (const id of sectionII) out.push({ courseId: id, section: 'II', count: perII });
  return out;
}

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MockExam({ sectionICourses, programmeCourseIds, programmeName }: { sectionICourses: string[]; programmeCourseIds: string[]; programmeName: string }) {
  const settings = useSettings();
  const sectionII = programmeCourseIds.length > 0 ? programmeCourseIds : settings.examProfile.courseIds;
  const [total, setTotal] = useState(60);
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [allocations, setAllocations] = useState<MockAllocation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [flags, setFlags] = useState<Set<string>>(new Set());
  const [secondsLeft, setSecondsLeft] = useState(120 * 60);
  const [finished, setFinished] = useState(false);
  const startedRef = useRef('');

  const current = questions?.[index];
  const answeredCount = useMemo(() => (questions ? questions.filter((q) => answers[q.id] != null).length : 0), [questions, answers]);

  const finish = useCallback(async (): Promise<void> => {
    if (!questions || finished) return;
    setFinished(true);
    const items = questions.map((q) => ({
      mcqId: q.id,
      chosen: answers[q.id] ?? null,
      correct: answers[q.id] === q.answerIndex,
      ms: 0,
    }));
    await recordQuizAttempt({
      courseId: 'MOCK',
      mode: 'mock',
      startedAt: startedRef.current || new Date().toISOString(),
      finishedAt: new Date().toISOString(),
      total: questions.length,
      correct: items.filter((i) => i.correct).length,
      items,
    }).catch(() => undefined);
  }, [questions, finished, answers]);

  const hasQuestions = Boolean(questions);
  useEffect(() => {
    if (!hasQuestions || finished) return;
    const tick = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(tick);
  }, [hasQuestions, finished]);

  useEffect(() => {
    if (secondsLeft === 0 && hasQuestions && !finished) {
      const timer = setTimeout(() => void finish(), 0);
      return () => clearTimeout(timer);
    }
  }, [secondsLeft, hasQuestions, finished, finish]);

  async function build(): Promise<void> {
    setLoading(true);
    setError(null);
    try {
      if (sectionII.length === 0) {
        setError('Choose your Section II programme on the Syllabus page first, then build the mock.');
        return;
      }
      const plan = allocate(total, sectionICourses, sectionII);
      const built: QuizQuestion[] = [];
      const allocs: MockAllocation[] = [];
      for (const item of plan) {
        const all = usableMcqs(await fetchMcqs(item.courseId));
        const picked = shuffle(all).slice(0, item.count);
        allocs.push({ courseId: item.courseId, section: item.section, count: picked.length, available: all.length });
        for (const m of picked) built.push({ ...m, courseId: item.courseId });
      }
      const shuffled = shuffle(built);
      if (shuffled.length === 0) throw new Error('No verified questions found for these courses.');
      setQuestions(shuffled);
      setAllocations(allocs);
      setAnswers(Object.fromEntries(shuffled.map((q) => [q.id, null])));
      setFlags(new Set());
      setIndex(0);
      setFinished(false);
      setSecondsLeft(120 * 60);
      startedRef.current = new Date().toISOString();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build the mock exam.');
    } finally {
      setLoading(false);
    }
  }

  const breakdown = useMemo(() => {
    if (!questions) return [];
    const byCourse = new Map<string, { total: number; correct: number }>();
    for (const q of questions) {
      const row = byCourse.get(q.courseId) ?? { total: 0, correct: 0 };
      row.total += 1;
      if (answers[q.id] === q.answerIndex) row.correct += 1;
      byCourse.set(q.courseId, row);
    }
    return [...byCourse.entries()].map(([courseId, v]) => ({ courseId, ...v, pct: v.total ? Math.round((v.correct / v.total) * 100) : 0 })).sort((a, b) => a.pct - b.pct);
  }, [questions, answers]);

  if (!questions) {
    return (
      <section className="grid gap-3 rounded-lg border border-border bg-card p-5" aria-labelledby="mock-h">
        <h2 id="mock-h" className="font-semibold">Part A mock exam (2 hours)</h2>
        <p className="text-sm text-muted-foreground">
          Assembled to the blueprint: 75% Section I (10 Computing Core courses, equal weight) and 25% Section II ({programmeName || 'your programme'}, 3 courses).
          Static questions have no cognitive-level tags, so the level mix is approximated — the breakdown is by course. No negative marking; blank = wrong, same as the real CBT.
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm">
            <span className="text-xs text-muted-foreground">Questions (50–70)</span>
            <input type="number" min={50} max={70} value={total} onChange={(e) => setTotal(Math.max(50, Math.min(70, Number(e.target.value) || 60)))} className="h-9 w-24 rounded-md border border-input bg-card px-2 tabular-nums" />
          </label>
          <Button onClick={() => void build()} disabled={loading}>{loading ? <Loader2 className="animate-spin" /> : null} Build mock ({total} questions)</Button>
        </div>
        {sectionII.length === 0 ? <p className="text-sm text-warning" role="alert">Pick your programme on the Syllabus page to enable Section II questions.</p> : null}
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
        {allocations.length > 0 ? null : null}
      </section>
    );
  }

  if (finished) {
    const correct = questions.filter((q) => answers[q.id] === q.answerIndex).length;
    return (
      <section className="grid gap-4 rounded-lg border border-border bg-card p-5" aria-labelledby="mock-result-h">
        <h2 id="mock-result-h" className="font-semibold">Mock results — {correct}/{questions.length} ({Math.round((correct / questions.length) * 100)}%)</h2>
        <p className="text-sm text-muted-foreground">Saved to this device. Weakest courses first — revise those before the next mock.</p>
        <div className="grid gap-2">
          {breakdown.map((b) => (
            <div key={b.courseId} className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant={b.pct < 50 ? 'warning' : 'secondary'}>{b.courseId}</Badge>
              <span className="tabular-nums">{b.correct}/{b.total} · {b.pct}%</span>
              <span className="h-2 min-w-24 flex-1 overflow-hidden rounded-full bg-secondary"><span className="block h-full bg-primary" style={{ width: `${b.pct}%` }} /></span>
              {b.pct < 50 ? <span className="text-xs text-warning">Revise first</span> : null}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => { setQuestions(null); setFinished(false); }}>New mock</Button>
          <span className="text-xs text-muted-foreground self-center">Cognitive levels (Understand 25% · Apply 30% · Analyze 25% · Evaluate 20%) and GA mix cannot be scored from untagged static items — use AI practice for level-tagged drills.</span>
        </div>
      </section>
    );
  }

  return (
    <section className="grid gap-4" aria-labelledby="mock-live-h">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-4">
        <h2 id="mock-live-h" className="font-semibold">Part A mock</h2>
        <Badge variant="secondary"><Timer className="size-3.5" /> <span className="tabular-nums">{formatClock(secondsLeft)}</span></Badge>
        <span className="text-sm text-muted-foreground tabular-nums">{answeredCount}/{questions.length} answered</span>
        <Button size="sm" variant="outline" onClick={() => { if (current) setFlags((prev) => { const next = new Set(prev); if (next.has(current.id)) next.delete(current.id); else next.add(current.id); return next; }); }} aria-pressed={current ? flags.has(current.id) : false}>
          <Flag /> {current && flags.has(current.id) ? 'Flagged' : 'Flag for review'}
        </Button>
        <Button size="sm" className="ml-auto" onClick={() => void finish()}>Submit mock</Button>
      </div>

      {current ? (
        <div className="grid gap-4 rounded-lg border border-border bg-card p-5 lg:grid-cols-[minmax(0,1fr)_220px]">
          <fieldset>
            <legend className="mb-1 text-xs font-medium text-muted-foreground">Question {index + 1} of {questions.length} · {current.courseId}</legend>
            <p className="mb-3 font-medium leading-relaxed">{current.stem}</p>
            <div className="grid gap-2">
              {current.options.map((option, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={answers[current.id] === i}
                  onClick={() => setAnswers((prev) => ({ ...prev, [current.id]: i }))}
                  className={cn('flex items-start gap-3 rounded-md border px-3 py-2.5 text-left text-sm hover:bg-accent', answers[current.id] === i && 'border-primary bg-primary/10')}
                >
                  <span className="font-semibold tabular-nums">{'ABCD'[i]}.</span><span>{option}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <Button variant="outline" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>Previous</Button>
              <Button disabled={index >= questions.length - 1} onClick={() => setIndex((i) => i + 1)}>Next</Button>
            </div>
          </fieldset>

          <nav aria-label="Question palette" className="grid content-start gap-2">
            <p className="text-xs font-medium text-muted-foreground">Palette (click to jump)</p>
            <div className="flex flex-wrap gap-1.5">
              {questions.map((q, i) => (
                <button
                  key={q.id}
                  type="button"
                  aria-label={`Question ${i + 1}${answers[q.id] != null ? ', answered' : ''}${flags.has(q.id) ? ', flagged' : ''}`}
                  aria-current={i === index ? 'true' : undefined}
                  onClick={() => setIndex(i)}
                  className={cn(
                    'size-9 rounded-md border text-xs font-medium tabular-nums',
                    i === index && 'border-primary bg-primary text-primary-foreground',
                    answers[q.id] != null && i !== index && 'bg-primary/15 border-primary/50',
                    flags.has(q.id) && 'ring-2 ring-warning ring-offset-1',
                  )}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">Filled = answered · ring = flagged, as in the CBT palette.</p>
          </nav>
        </div>
      ) : null}
    </section>
  );
}
