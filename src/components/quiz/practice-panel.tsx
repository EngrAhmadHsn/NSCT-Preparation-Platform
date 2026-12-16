'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useChapterScope } from '@/components/course/course-selection';
import { bloomLevels } from '@/lib/quiz/nsct-blueprint';
import type { QuizSession } from '@/lib/quiz/types';
import { hasByok, useSettings } from '@/lib/settings/store';
import { QuizRunner } from './quiz-runner';

type PracticeOptions = { courseId: string; courseName: string; section: 'I' | 'II'; hasBank: boolean; hasStarter: boolean };
type PracticeMode = 'ai' | 'practice' | 'starter';
const subscribeToHydration = () => () => {};

export function PracticePanel({ chapters, ...course }: PracticeOptions & { chapters: { file: string; n: number }[] }) {
  const [sourceRef, select] = useChapterScope();
  return <section aria-labelledby="practice-h" className="grid gap-3">
    <h2 id="practice-h" className="font-semibold">{chapters.length ? 'Chapter-wise practice quiz' : 'Course practice'}</h2>
    {chapters.length > 0 ? <>
      <Label htmlFor="quiz-chapter">Quiz scope</Label>
      <select id="quiz-chapter" className="min-h-11 rounded-md border border-input bg-card px-2" value={sourceRef ?? ''} onChange={e => select(e.target.value || null)}>
        <option value="">Whole course</option>
        {chapters.map(c => <option key={c.file} value={c.file}>Chapter {c.n}</option>)}
      </select>
    </> : null}
    <PracticeAttempt key={`${course.courseId}:${sourceRef ?? ''}`} {...course} sourceRef={sourceRef} />
  </section>;
}

function PracticeAttempt({ courseId, courseName, section, hasStarter, hasBank, sourceRef }: PracticeOptions & { sourceRef: string | null }) {
  const { byok } = useSettings();
  const ready = hasByok(byok);
  const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const [level, setLevel] = useState('Mixed');
  const [active, setActive] = useState<{ session: QuizSession; mode: 'ai' | 'practice' } | null>(null);
  const [pending, setPending] = useState<PracticeMode | null>(null);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  const unavailable = !hydrated || pending !== null;
  useEffect(() => () => request.current?.abort(), []);

  async function start(mode: PracticeMode) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(mode);
    setActive(null);
    setError('');
    try {
      let session: QuizSession;
      if (mode === 'starter') {
        const { startStarterPractice } = await import('@/lib/quiz/starter');
        session = await startStarterPractice({ courseId, courseName, section }, controller.signal);
      } else {
        const { generateChapter, generateBankPractice } = await import('@/lib/quiz/session');
        controller.signal.throwIfAborted();
        session = mode === 'ai' ? await generateChapter(courseId, sourceRef, level, controller.signal) : await generateBankPractice(courseId, controller.signal);
      }
      if (!controller.signal.aborted) setActive({ session, mode: mode === 'ai' ? 'ai' : 'practice' });
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Could not start this quiz.');
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(null);
    }
  }

  return <>
    {hasStarter ? <div className="grid gap-2 rounded-lg border border-border bg-card p-4">
      <h3 className="font-semibold">Starter practice</h3>
      <p className="text-sm text-muted-foreground">Six original questions based on this course’s notes. No API key needed. These are not past-paper questions.</p>
      <Button className="justify-self-start" disabled={unavailable} onClick={() => void start('starter')}>Try starter questions</Button>
    </div> : null}
    <p className="text-sm text-muted-foreground">Generate five questions from the selected scope. Previously served question stems are sent to your chosen AI endpoint to avoid repeats; your answers stay on this device.</p>
    <div className="flex flex-wrap items-end gap-3">
      <div className="grid gap-1"><Label htmlFor="ai-level">Cognitive level</Label>
        <select id="ai-level" className="min-h-11 rounded-md border border-input bg-card px-2" value={level} disabled={unavailable} onChange={e => { setLevel(e.target.value); setActive(null); setError(''); }}>
          {['Mixed', ...bloomLevels].map(l => <option key={l}>{l}</option>)}
        </select></div>
      <Button onClick={() => void start('ai')} disabled={!ready || unavailable} aria-describedby={!ready ? 'ai-needs-key' : undefined}>{pending === 'ai' ? <Loader2 className="animate-spin" /> : <Sparkles />} Generate AI questions</Button>
      {hasBank ? <Button variant="outline" disabled={unavailable} onClick={() => void start('practice')}>{pending === 'practice' ? <Loader2 className="animate-spin" /> : null} Course-wide past-paper drill</Button> : null}
    </div>
    {!ready ? <p id="ai-needs-key" className="text-sm text-muted-foreground"><Link href="/settings#ai-tools" className="text-primary underline">Connect an API key in Settings</Link> to generate AI questions.</p> : null}
    {hasBank ? <p className="text-sm text-muted-foreground">Past-paper drills need no key and use up to ten unseen questions from the whole course, not the selected chapter.</p> : <p className="text-sm text-muted-foreground">There are no verified past-paper questions for this course yet.</p>}
    {pending ? <p role="status">Preparing a fresh set…</p> : null}
    {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    {active ? <QuizRunner key={active.session.sessionNonce} questions={active.session.questions} startedAt={active.session.startedAt} courseId={courseId} mode={active.mode} /> : null}
  </>;
}
