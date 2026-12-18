'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Flag, Loader2, Timer } from 'lucide-react';
import { MockProgrammeGate, type MockProgramme } from '@/components/mock/mock-gate';
import { QuestionText } from '@/components/quiz/question-text';
import { MockResult } from '@/components/mock/mock-result';
import { useAuth } from '@/components/AuthProvider';
import { AuthButton } from '@/components/AuthButton';
import { ReportQuestion } from '@/components/FeedbackDrawer';
import { notifyMockSaved } from '@/components/MockSync';
import { trackEvent } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db/database';
import { finishMock, saveMockChange, startMock } from '@/lib/db/mock';
import { secondsRemaining, type MockChange, type MockDraft, type MockRun } from '@/lib/quiz/mock-draft';
import { mockModes, partA, standardAssumptions } from '@/lib/quiz/nsct-blueprint';
import type { MockMode } from '@/lib/quiz/types';
import { hasByok, useSettings } from '@/lib/settings/store';
import { cn } from '@/lib/utils';

type MockSource = MockRun['source'];

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MockExam({ programmes }: { programmes: MockProgramme[] }) {
  const settings = useSettings();
  const queryMode = useSearchParams().get('mode');
  const requestedMode = queryMode === 'full' || queryMode === 'mini_20' ? queryMode : null;
  const programme = programmes.find(p => p.name === settings.examProfile.programme);
  const hasKey = hasByok(settings.byok);
  const draft = useLiveQuery(() => db.mockDrafts.get('part-a').then(row => row ?? null).catch(() => 'unavailable' as const), []);
  const [opened, setOpened] = useState<string | null>(null);

  if (draft === undefined) return <p role="status">Checking this device for an unfinished mock…</p>;
  if (draft === 'unavailable') return <p role="alert">Browser storage is unavailable. Allow site storage to start or resume a mock.</p>;
  if (draft?.finishedAt) return <MockResult key={draft.session.sessionNonce} draft={draft} />;
  if (draft) return <>
    {requestedMode && requestedMode !== draft.mode && opened !== draft.session.sessionNonce && <p role="status">Finish the saved sitting first. Resume your {draft.mode === 'mini_20' ? 'Mini-Mock' : 'Full Mock'} below before starting a different mode.</p>}
    <MockRunner key={draft.session.sessionNonce} draft={draft} opened={opened === draft.session.sessionNonce} onResume={() => setOpened(draft.session.sessionNonce)} />
  </>;

  return (
    <>
      <MockProgrammeGate programmes={programmes} current={programme} />
      <MockSetup key={requestedMode} initialMode={requestedMode ?? 'mini_20'} programme={programme?.name} hasKey={hasKey} onOpen={setOpened} />
    </>
  );
}

function MockSetup({ initialMode, programme, hasKey, onOpen }: {
  initialMode: MockMode;
  programme?: string;
  hasKey: boolean;
  onOpen: (nonce: string) => void;
}) {
  const { configured, user, profile, loading } = useAuth();
  const accountId = configured && !loading && user && profile?.id === user.id ? user.id : null;
  const [mode, setMode] = useState<MockMode>(initialMode);
  const [pending, setPending] = useState<MockSource | null>(null);
  const [error, setError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  async function start(source: MockSource): Promise<void> {
    if (!programme || request.current || (source === 'ai' && !hasKey)) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(source);
    setError(null);
    try {
      const { generateModeMock, generateBankModeMock } = await import('@/lib/quiz/session');
      if (controller.signal.aborted) return;
      const session = source === 'ai'
        ? await generateModeMock(programme, mode, controller.signal)
        : await generateBankModeMock(programme, mode, controller.signal);
      if (controller.signal.aborted) return;
      await startMock({ session, source, programme, mode }, accountId, controller.signal);
      void trackEvent('mock_started', { source });
      onOpen(session.sessionNonce);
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
      <h2 id="mock-h" className="font-semibold">Part A mock setup</h2>
      <p className="text-sm text-muted-foreground">The official blueprint assigns {partA.sectionIShare * 100}% to Computing Core and {partA.sectionIIShare * 100}% to Section II{programme ? ` (${programme})` : ''}. Blank answers score as wrong.</p>
      <div className="grid gap-2 sm:grid-cols-2" aria-label="Mock mode">
        {(['mini_20', 'full'] as const).map(option => <button key={option} type="button" aria-pressed={mode === option} disabled={pending !== null} onClick={() => setMode(option)} className={cn('grid gap-1 rounded-lg border p-4 text-left', mode === option ? 'border-primary bg-primary/10' : 'border-border bg-card hover:bg-accent')}>
          <span className="font-semibold">{option === 'mini_20' ? 'Mini-Mock' : 'Full Blueprint Mock'}</span>
          <span className="text-sm text-muted-foreground">{mockModes[option].count} questions · {mockModes[option].minutes} minutes · {mockModes[option].coreCount}/{mockModes[option].domainCount} core/domain</span>
        </button>)}
      </div>
      <div className="grid gap-2 rounded-md bg-muted p-3 text-sm" id="mock-publication">
        {accountId ? <p><strong>Public leaderboard:</strong> Starting as {profile?.full_name} submits your score and paper summary when you finish. Your best score per mode can appear publicly with your profile, programme, source and fallback count. Questions and answers stay on this device. Mocks under 30 seconds stay local. Sign out before starting to keep your score private.</p> : <>
          <p>This mock will stay on this device. Signing in later won’t publish it.</p>
          {configured && !loading && !user && <div className="flex flex-wrap items-center gap-2"><AuthButton /> before starting to compete on the public leaderboard.</div>}
        </>}
      </div>
      <div className="practice-paths">
        <div>
          <h3>Verified bank</h3>
          <p id="mock-bank-help">Use unseen past-paper questions without a key. If a domain bank is sparse, the result records every Computing Core fallback.</p>
          <Button className="justify-self-start" aria-describedby="mock-bank-help mock-publication" onClick={() => void start('bank')} disabled={!programme || pending !== null}>
            {pending === 'bank' ? <Loader2 className="animate-spin" aria-hidden /> : null} Start {mode === 'mini_20' ? 'Mini-Mock' : 'Full Mock'} from bank
          </Button>
        </div>
        <div>
          <h3>AI blueprint paper</h3>
          <p id="mock-ai-help">Generate the selected official composition from your own endpoint. {!hasKey && <Link href="/settings#ai-tools" className="text-primary underline">Add a key in Settings.</Link>}</p>
          <Button variant="outline" className="justify-self-start" aria-describedby="mock-ai-help mock-publication" onClick={() => void start('ai')} disabled={!programme || !hasKey || pending !== null}>
            {pending === 'ai' ? <Loader2 className="animate-spin" aria-hidden /> : null} Generate {mode === 'mini_20' ? 'Mini-Mock' : 'Full Mock'}
          </Button>
        </div>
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

function MockRunner({ draft, opened, onResume }: { draft: MockDraft; opened: boolean; onResume: () => void }) {
  const { session: { questions, sessionNonce }, deadline, answers, flags } = draft;
  const [viewIndex, setViewIndex] = useState<number | null>(null);
  const index = viewIndex ?? draft.index;
  const name = `${draft.mode === 'mini_20' ? 'Mini-Mock' : 'Full Mock'} · ${draft.source === 'ai' ? 'AI blueprint' : 'Verified bank'}`;
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const current = questions[index];
  const answeredCount = Object.keys(answers).length;

  const finish = useCallback(async () => {
    if (submitting.current) return;
    submitting.current = true;
    try {
      const saved = await finishMock(sessionNonce);
      if (saved) {
        void trackEvent('mock_completed', { source: saved.source });
        if (saved.queued) notifyMockSaved(sessionNonce);
      }
    } catch { setError('Could not save your score. Your saved answers are still on this device.'); }
    finally { submitting.current = false; }
  }, [sessionNonce]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function tick() {
      const remaining = secondsRemaining(deadline, Date.now());
      setSecondsLeft(remaining);
      if (remaining === 0) void finish();
      else timer = setTimeout(tick, 1000);
    }
    timer = setTimeout(tick, 0);
    return () => clearTimeout(timer);
  }, [deadline, finish]);

  async function change(action: MockChange) {
    setError('');
    if (action.kind === 'move') setViewIndex(action.index);
    try { await saveMockChange(sessionNonce, action); }
    catch {
      if (action.kind === 'move') setViewIndex(null);
      setError('Could not save that change on this device. Please try again.');
    }
  }

  if (secondsLeft === null) return <p role="status">Checking the exam clock…</p>;
  if (secondsLeft === 0) return error ? <div role="alert">{error} <Button onClick={() => void finish()}>Retry saving score</Button></div> : <p role="status">Time is up. Scoring your saved answers…</p>;
  if (!opened) return (
    <section className="grid gap-3 rounded-lg border border-border bg-card p-5" aria-labelledby="resume-mock-h">
      <h2 id="resume-mock-h" className="font-semibold">Resume your Part A sitting</h2>
      <p className="text-sm">{name} · {draft.programme} · {answeredCount}/{questions.length} answered · {flags.length} flagged</p>
      <p className="text-sm text-muted-foreground">{formatClock(secondsLeft)} left. The clock kept running while you were away.</p>
      <Button className="justify-self-start" onClick={onResume}>Resume mock</Button>
    </section>
  );
  const timeWarning = secondsLeft <= 60 ? 'One minute left — your answers will submit automatically.' : secondsLeft <= 600 ? 'Ten minutes left.' : null;

  return (
    <section className="grid gap-4" aria-labelledby="mock-live-h">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-4">
        <h2 id="mock-live-h" className="font-semibold">{name}</h2>
        <Badge variant="secondary"><Timer className="size-3.5" /> <span className="tabular-nums">{formatClock(secondsLeft)}</span></Badge>
        <span className="text-sm text-muted-foreground tabular-nums">{answeredCount}/{questions.length} answered</span>
        <Button size="sm" variant="outline" onClick={() => void change({ kind: 'flag', id: current.id })} aria-pressed={flags.includes(current.id)}>
          <Flag /> {flags.includes(current.id) ? 'Flagged' : 'Flag for review'}
        </Button>
        <Button size="sm" className="ml-auto" onClick={() => setConfirmSubmit(true)} disabled={confirmSubmit}>Submit mock</Button>
      </div>

      <p className="text-sm text-muted-foreground">Answers and flags save on this device. Leaving the page does not pause the clock.</p>
      {error ? <p role="alert">{error}</p> : null}
      <details className="rounded-md border border-border px-4 py-2 text-sm"><summary>Paper assumptions · no calculator</summary>{standardAssumptions.join('. ')}.</details>
      {timeWarning ? (
        <p role="alert" className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-sm font-medium text-warning">{timeWarning}</p>
      ) : null}
      {confirmSubmit ? (
        <div role="alertdialog" aria-labelledby="confirm-submit-h" aria-describedby="confirm-submit-d" className="grid gap-3 rounded-lg border border-destructive/50 bg-card p-4">
          <h3 id="confirm-submit-h" className="font-semibold">Submit this mock now?</h3>
          <p id="confirm-submit-d" className="text-sm">
            {questions.length - answeredCount} unanswered · {flags.length} flagged · {answeredCount} of {questions.length} answered. Blank answers score as wrong, like the real CBT.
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
            <legend className="mb-1 text-sm font-medium text-muted-foreground">Question {index + 1} of {questions.length} · {current.courseId}{draft.composition.fallbackIds?.includes(current.id) && ' · Computing Core fallback'}</legend>
            <div className="mb-3 flex items-start justify-between gap-2">
              <p className="font-medium leading-relaxed"><QuestionText text={current.stem} /></p>
              <ReportQuestion courseCode={current.courseId} questionId={current.id} number={index + 1} />
            </div>
            <div className="grid gap-2">
              {current.options.map((option, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={answers[current.id] === i}
                  onClick={() => void change({ kind: 'answer', id: current.id, option: i })}
                  className={cn('flex min-h-11 cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 text-left text-sm hover:bg-accent', answers[current.id] === i && 'border-primary bg-primary/10')}
                >
                  <span className="font-semibold tabular-nums">{'ABCD'[i]}.</span><span><QuestionText text={option} /></span>
                </button>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <Button variant="outline" disabled={index === 0} onClick={() => void change({ kind: 'move', index: index - 1 })}>Previous</Button>
              <Button disabled={index >= questions.length - 1} onClick={() => void change({ kind: 'move', index: index + 1 })}>Next</Button>
            </div>
          </fieldset>

          <nav aria-label="Question palette" className="grid content-start gap-2">
            <p className="text-sm font-medium text-muted-foreground">Palette (click to jump)</p>
            <div className="flex flex-wrap gap-1.5">
              {questions.map((q, i) => (
                <button
                  key={q.id}
                  type="button"
                  aria-label={`Question ${i + 1}${answers[q.id] != null ? ', answered' : ''}${flags.includes(q.id) ? ', flagged' : ''}`}
                  aria-current={i === index ? 'true' : undefined}
                  onClick={() => void change({ kind: 'move', index: i })}
                  className={cn(
                    'relative size-11 rounded-md border text-sm font-medium tabular-nums',
                    i === index && 'border-primary bg-primary text-primary-foreground',
                    answers[q.id] != null && i !== index && 'bg-primary/15 border-primary/50',
                  )}
                >
                  {i + 1}
                  {flags.includes(q.id) ? <Flag className="absolute -right-1 -top-1 size-3.5 fill-warning text-warning" aria-hidden /> : null}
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
