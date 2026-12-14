'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useChapterScope } from '@/components/course/course-selection';
import { bloomLevels } from '@/lib/quiz/nsct-blueprint';
import type { QuizSession } from '@/lib/quiz/types';
import { hasByok, useSettings } from '@/lib/settings/store';
import { QuizRunner } from './quiz-runner';

export function PracticePanel({ courseId, chapters }: { courseId: string; chapters: { file: string; n: number }[] }) {
  const [sourceRef, select] = useChapterScope();
  return <section aria-labelledby="practice-h" className="grid gap-3">
    <h2 id="practice-h" className="font-semibold">Chapter-wise practice quiz</h2>
    <Label htmlFor="quiz-chapter">Quiz scope</Label>
    <select id="quiz-chapter" className="min-h-11 rounded-md border border-input bg-card px-2" value={sourceRef ?? ''} onChange={e => select(e.target.value || null)}>
      <option value="">Whole course</option>
      {chapters.map(c => <option key={c.file} value={c.file}>Chapter {c.n}</option>)}
    </select>
    <PracticeAttempt key={`${courseId}:${sourceRef ?? ''}`} courseId={courseId} sourceRef={sourceRef} />
  </section>;
}

function PracticeAttempt({ courseId, sourceRef }: { courseId: string; sourceRef: string | null }) {
  const { byok } = useSettings();
  const ready = hasByok(byok);
  const [level, setLevel] = useState('Mixed');
  const [active, setActive] = useState<{ session: QuizSession; mode: 'ai' | 'practice' } | null>(null);
  const [pending, setPending] = useState<'ai' | 'practice' | null>(null);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function start(mode: 'ai' | 'practice') {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(mode);
    setActive(null);
    setError('');
    try {
      const { generateChapter, generateBankPractice } = await import('@/lib/quiz/session');
      controller.signal.throwIfAborted();
      const session = mode === 'ai' ? await generateChapter(courseId, sourceRef, level, controller.signal) : await generateBankPractice(courseId, controller.signal);
      if (!controller.signal.aborted) setActive({ session, mode });
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Could not start this quiz.');
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(null);
    }
  }

  return <>
    <p className="text-sm text-muted-foreground">Generate five questions from the selected scope. Previously served question stems are sent to your chosen AI endpoint to avoid repeats; your answers stay on this device.</p>
    <div className="flex flex-wrap items-end gap-3">
      <div className="grid gap-1"><Label htmlFor="ai-level">Cognitive level</Label>
        <select id="ai-level" className="min-h-11 rounded-md border border-input bg-card px-2" value={level} disabled={pending !== null} onChange={e => { setLevel(e.target.value); setActive(null); setError(''); }}>
          {['Mixed', ...bloomLevels].map(l => <option key={l}>{l}</option>)}
        </select></div>
      <Button onClick={() => void start('ai')} disabled={!ready || pending !== null} aria-describedby={!ready ? 'ai-needs-key' : undefined}>{pending === 'ai' ? <Loader2 className="animate-spin" /> : <Sparkles />} Generate AI questions</Button>
      <Button variant="outline" disabled={pending !== null} onClick={() => void start('practice')}>{pending === 'practice' ? <Loader2 className="animate-spin" /> : null} Course-wide past-paper drill</Button>
    </div>
    {!ready ? <p id="ai-needs-key" className="text-sm text-muted-foreground">Add an API key and model in Settings for chapter-wise generation.</p> : null}
    <p className="text-sm text-muted-foreground">Past-paper drills need no key and use up to ten unseen, untagged questions from the whole course, not the selected chapter.</p>
    {pending ? <p role="status">Preparing a fresh set…</p> : null}
    {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    {active ? <QuizRunner key={active.session.sessionNonce} questions={active.session.questions} startedAt={active.session.startedAt} courseId={courseId} mode={active.mode} /> : null}
  </>;
}
