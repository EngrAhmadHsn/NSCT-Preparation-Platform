'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Flag, Loader2, Timer } from 'lucide-react';
import { MockProgrammeGate, type MockProgramme } from '@/components/mock/mock-gate';
import { QuestionText } from '@/components/quiz/question-text';
import { QuizScoreProfile } from '@/components/quiz/score-profile';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { recordQuizAttempt } from '@/lib/db/mutations';
import { partA, standardAssumptions } from '@/lib/quiz/nsct-blueprint';
import { scoreProfile } from '@/lib/quiz/score';
import type { QuizSession } from '@/lib/quiz/types';
import { hasByok, useSettings } from '@/lib/settings/store';
import { cn } from '@/lib/utils';

type MockSource = 'ai' | 'bank';
type MockRun = { session: QuizSession; source: MockSource; programme: string };

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MockExam({ programmes }: { programmes: MockProgramme[] }) {
  const settings = useSettings();
  const programme = programmes.find((p) => p.name === settings.examProfile.programme);
  const hasKey = hasByok(settings.byok);
  const [run, setRun] = useState<MockRun | null>(null);

  if (run) {
    return <MockRunner key={run.session.sessionNonce} run={run} onRestart={() => setRun(null)} />;
  }

  return (
    <>
      <MockProgrammeGate programmes={programmes} current={programme} />
      <MockSetup key={programme?.name ?? ''} programme={programme?.name} hasKey={hasKey} onStart={setRun} />
    </>
  );
}

function MockSetup({ programme, hasKey, onStart }: {
  programme?: string;
  hasKey: boolean;
  onStart: (run: MockRun) => void;
}) {
  const [totalInput, setTotalInput] = useState(String(partA.defaultCount));
  const [pending, setPending] = useState<MockSource | null>(null);
  const [error, setError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const count = Number(totalInput);
  const total = totalInput.trim() && Number.isFinite(count)
    ? Math.max(partA.min, Math.min(partA.max, Math.round(count)))
    : partA.defaultCount;

  useEffect(() => () => request.current?.abort(), []);

  async function start(source: MockSource): Promise<void> {
    if (!programme || request.current || (source === 'ai' && !hasKey)) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(source);
    setError(null);
    try {
      const { generateMock, generateBankMock } = await import('@/lib/quiz/session');
      if (controller.signal.aborted) return;
      const session = source === 'ai'
        ? await generateMock(programme, total, controller.signal)
        : await generateBankMock(programme, total, controller.signal);
      if (!controller.signal.aborted) onStart({ session, source, programme });
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Could not start this quiz. Please retry.');
    } finally {
      if (request.current === controller) {
        request.current = null;
        if (!controller.signal.aborted) setPending(null);
      }
    }
  }

  function cancel(): void {
    request.current?.abort();
    request.current = null;
    setPending(null);
  }

  return (
    <section className="grid gap-3 rounded-lg border border-border bg-card p-5" aria-labelledby="mock-h">
      <h2 id="mock-h" className="font-semibold">Part A setup · {partA.minutes} minutes</h2>
      <p className="text-sm text-muted-foreground">
        The official blueprint assigns {partA.sectionIShare * 100}% to the Computing Core and {partA.sectionIIShare * 100}% to Section II{programme ? ` (${programme})` : ''}. There is no negative marking; blank answers score as wrong.
      </p>
      <div className="grid gap-1 text-sm">
        <label htmlFor="mock-total" className="font-medium">Questions ({partA.min}–{partA.max})</label>
        <Input id="mock-total" type="number" inputMode="numeric" min={partA.min} max={partA.max} step={1} value={totalInput} disabled={pending !== null}
          onChange={(e) => setTotalInput(e.target.value)} onBlur={() => setTotalInput(String(total))} className="w-28 tabular-nums" />
      </div>
      <div className="grid gap-2">
        <p id="mock-ai-help" className="text-sm text-muted-foreground">
          Generate a practice paper to the official blueprint. Each course sends its passages and previously served stems to your AI endpoint; it may need more than one request. {!hasKey && <Link href="/settings" className="text-primary underline">Add an API key in Settings.</Link>}
        </p>
        <Button className="justify-self-start" aria-describedby="mock-ai-help" onClick={() => void start('ai')} disabled={!programme || !hasKey || pending !== null}>
          {pending === 'ai' ? <Loader2 className="animate-spin" aria-hidden /> : null} Generate blueprint mock
        </Button>
      </div>
      <div className="grid gap-2">
        <p id="mock-bank-help" className="text-sm text-muted-foreground">Practise with unseen past-paper questions, without AI. The bank is untagged and some courses have no items, so this drill may be shorter and is not blueprint-scored.</p>
        <Button variant="outline" className="justify-self-start" aria-describedby="mock-bank-help" onClick={() => void start('bank')} disabled={!programme || pending !== null}>
          {pending === 'bank' ? <Loader2 className="animate-spin" aria-hidden /> : null} Start past-paper drill
        </Button>
      </div>
      {pending ? (
        <div className="flex flex-wrap items-center gap-2">
          <p role="status" className="text-sm text-muted-foreground">{pending === 'ai' ? 'Generating tagged questions…' : 'Loading past-paper questions…'} The timer starts when the questions are ready.</p>
          <Button size="sm" variant="outline" onClick={cancel}>Cancel</Button>
        </div>
      ) : null}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    </section>
  );
}

function MockRunner({ run: { session, programme, source }, onRestart }: { run: MockRun; onRestart: () => void }) {
  const { questions, startedAt } = session;
  const name = source === 'ai' ? 'Blueprint mock' : 'Past-paper drill';
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | null>>(() => Object.fromEntries(questions.map((q) => [q.id, null])));
  const [flags, setFlags] = useState<Set<string>>(() => new Set());
  const [secondsLeft, setSecondsLeft] = useState(partA.minutes * 60);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [result, setResult] = useState<{ profile: ReturnType<typeof scoreProfile>; correct: number } | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saving' | 'saved' | 'error'>('saving');
  const submitted = useRef(false);
  const finished = result !== null;
  const current = questions[index];
  const answeredCount = useMemo(() => questions.filter((q) => answers[q.id] != null).length, [questions, answers]);

  const finish = useCallback(async (): Promise<void> => {
    if (submitted.current) return;
    submitted.current = true;
    const profile = scoreProfile(questions, answers);
    const items = questions.map((q) => ({
      mcqId: q.id,
      chosen: answers[q.id] ?? null,
      correct: answers[q.id] === q.answerIndex,
      ms: 0,
    }));
    const correct = items.filter((item) => item.correct).length;
    setResult({ profile, correct });
    try {
      await recordQuizAttempt({
        courseId: 'MOCK',
        mode: source === 'ai' ? 'mock' : 'practice',
        startedAt,
        finishedAt: new Date().toISOString(),
        total: questions.length,
        correct,
        items,
        profile,
      });
      setSaveStatus('saved');
    } catch {
      setSaveStatus('error');
    }
  }, [questions, answers, source, startedAt]);

  useEffect(() => {
    if (finished) return;
    const deadline = Date.parse(startedAt) + partA.minutes * 60_000;
    const tick = setInterval(() => {
      setSecondsLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    }, 1000);
    return () => clearInterval(tick);
  }, [finished, startedAt]);

  useEffect(() => {
    if (secondsLeft === 0 && !finished) {
      const timer = setTimeout(() => void finish(), 0);
      return () => clearTimeout(timer);
    }
  }, [secondsLeft, finished, finish]);

  const timeWarning = secondsLeft <= 60 && secondsLeft > 0
    ? 'One minute left — your answers will submit automatically.'
    : secondsLeft <= 600 && secondsLeft > 60 ? 'Ten minutes left.' : null;

  if (result) {
    return (
      <section className="grid gap-4 rounded-lg border border-border bg-card p-5" aria-labelledby="mock-result-h">
        <h2 id="mock-result-h" className="font-semibold">{name} results — {result.correct}/{questions.length} ({Math.round((result.correct / questions.length) * 100)}%)</h2>
        <p className="text-sm text-muted-foreground">{programme}{source === 'bank' ? ' · Untagged bank questions do not measure cognitive levels or graduate attributes.' : null}</p>
        <QuizScoreProfile profile={result.profile} />
        <details className="grid gap-3"><summary>Review questions and answers</summary><ol className="grid gap-3 pt-3">{questions.map((q, i) => <li key={q.id} className="rounded-md border border-border p-3 text-sm">
          <p className="font-medium">{i + 1}. <QuestionText text={q.stem} /></p>
          <p>Your answer: <QuestionText text={answers[q.id] == null ? 'Blank' : q.options[answers[q.id]!]} /></p>
          <p>Correct answer: <QuestionText text={q.options[q.answerIndex]} /></p>
          {q.tags ? <p className="text-muted-foreground">{q.tags.bloomLevel} · {q.tags.gaTag} · {q.tags.competencyTag} · {q.tags.cloCode}{q.tags.isAiArtifactReview ? ' · AI artifact review' : ''}</p> : null}
          {q.explanation ? <p><QuestionText text={q.explanation} /></p> : null}
        </li>)}</ol></details>
        <p role="status" className="text-sm text-muted-foreground">{saveStatus === 'saved' ? 'Saved to this device.' : saveStatus === 'error' ? 'Could not save this attempt to this device.' : 'Saving attempt…'}</p>
        <Button className="justify-self-start" onClick={onRestart}>Back to mock setup</Button>
      </section>
    );
  }

  return (
    <section className="grid gap-4" aria-labelledby="mock-live-h">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-4">
        <h2 id="mock-live-h" className="font-semibold">{name}</h2>
        <Badge variant="secondary"><Timer className="size-3.5" /> <span className="tabular-nums">{formatClock(secondsLeft)}</span></Badge>
        <span className="text-sm text-muted-foreground tabular-nums">{answeredCount}/{questions.length} answered</span>
        <Button size="sm" variant="outline" onClick={() => { if (current) setFlags((prev) => { const next = new Set(prev); if (next.has(current.id)) next.delete(current.id); else next.add(current.id); return next; }); }} aria-pressed={current ? flags.has(current.id) : false}>
          <Flag /> {current && flags.has(current.id) ? 'Flagged' : 'Flag for review'}
        </Button>
        <Button size="sm" className="ml-auto" onClick={() => setConfirmSubmit(true)} disabled={confirmSubmit}>Submit mock</Button>
      </div>

      <details className="rounded-md border border-border px-4 py-2 text-sm"><summary>Paper assumptions · no calculator</summary>{standardAssumptions.join('. ')}.</details>
      {timeWarning ? (
        <p role="alert" className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-sm font-medium text-warning">{timeWarning}</p>
      ) : null}
      {confirmSubmit ? (
        <div role="alertdialog" aria-labelledby="confirm-submit-h" aria-describedby="confirm-submit-d" className="grid gap-3 rounded-lg border border-destructive/50 bg-card p-4">
          <h3 id="confirm-submit-h" className="font-semibold">Submit this mock now?</h3>
          <p id="confirm-submit-d" className="text-sm">
            {questions.length - answeredCount} unanswered · {flags.size} flagged · {answeredCount} of {questions.length} answered. Blank answers score as wrong, like the real CBT.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="destructive" onClick={() => void finish()}>Yes, submit mock</Button>
            <Button variant="outline" onClick={() => setConfirmSubmit(false)}>Keep going</Button>
          </div>
        </div>
      ) : null}

      {current ? (
        <div className="grid gap-4 rounded-lg border border-border bg-card p-5 lg:grid-cols-[minmax(0,1fr)_220px]">
          <fieldset>
            <legend className="mb-1 text-sm font-medium text-muted-foreground">Question {index + 1} of {questions.length} · {current.courseId}</legend>
            <p className="mb-3 font-medium leading-relaxed"><QuestionText text={current.stem} /></p>
            <div className="grid gap-2">
              {current.options.map((option, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={answers[current.id] === i}
                  onClick={() => setAnswers((prev) => ({ ...prev, [current.id]: i }))}
                  className={cn('flex min-h-11 cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 text-left text-sm hover:bg-accent', answers[current.id] === i && 'border-primary bg-primary/10')}
                >
                  <span className="font-semibold tabular-nums">{'ABCD'[i]}.</span><span><QuestionText text={option} /></span>
                </button>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <Button variant="outline" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>Previous</Button>
              <Button disabled={index >= questions.length - 1} onClick={() => setIndex((i) => i + 1)}>Next</Button>
            </div>
          </fieldset>

          <nav aria-label="Question palette" className="grid content-start gap-2">
            <p className="text-sm font-medium text-muted-foreground">Palette (click to jump)</p>
            <div className="flex flex-wrap gap-1.5">
              {questions.map((q, i) => (
                <button
                  key={q.id}
                  type="button"
                  aria-label={`Question ${i + 1}${answers[q.id] != null ? ', answered' : ''}${flags.has(q.id) ? ', flagged' : ''}`}
                  aria-current={i === index ? 'true' : undefined}
                  onClick={() => setIndex(i)}
                  className={cn(
                    'relative size-11 rounded-md border text-sm font-medium tabular-nums',
                    i === index && 'border-primary bg-primary text-primary-foreground',
                    answers[q.id] != null && i !== index && 'bg-primary/15 border-primary/50',
                  )}
                >
                  {i + 1}
                  {flags.has(q.id) ? <Flag className="absolute -right-1 -top-1 size-3.5 fill-warning text-warning" aria-hidden /> : null}
                </button>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">Filled = answered · flag corner = flagged for review, as in the CBT palette.</p>
          </nav>
        </div>
      ) : null}
    </section>
  );
}
