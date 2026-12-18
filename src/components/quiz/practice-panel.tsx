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
import { useAuth } from '@/components/AuthProvider';
import { trackEvent } from '@/lib/supabase';
import { adaptiveProfile, MINIMUM_CONFIDENT_ITEMS, selectPractice } from '@/lib/quiz/adaptive';
import { readAdaptiveEvidence } from '@/lib/db/learning';
import { useLiveQuery } from 'dexie-react-hooks';

type PracticeOptions = { courseId: string; courseName: string; section: 'I' | 'II'; hasBank: boolean; hasStarter: boolean };
type PracticeMode = 'ai' | 'practice' | 'starter';
const subscribeToHydration = () => () => {};

export function PracticePanel({ chapters, ...course }: PracticeOptions & { chapters: { file: string; n: number }[] }) {
  const [sourceRef, select] = useChapterScope();
  return <section aria-labelledby="practice-h" className="grid gap-3">
    <h2 id="practice-h" className="font-semibold">{chapters.length ? 'Chapter-wise practice quiz' : 'Course practice'}</h2>
    {chapters.length > 0 ? <>
      <Label htmlFor="quiz-chapter">Quiz scope</Label>
      <select id="quiz-chapter" className="min-h-11 rounded-md border border-input bg-card px-2" value={sourceRef ?? ''} onChange={event => select(event.target.value || null)}>
        <option value="">Whole course</option>{chapters.map(chapter => <option key={chapter.file} value={chapter.file}>Chapter {chapter.n}</option>)}
      </select>
    </> : null}
    <PracticeAttempt key={`${course.courseId}:${sourceRef ?? ''}`} {...course} sourceRef={sourceRef} />
  </section>;
}

function PracticeAttempt({ courseId, courseName, section, hasStarter, hasBank, sourceRef }: PracticeOptions & { sourceRef: string | null }) {
  const settings = useSettings();
  const { user, cloudRollups, cloudCoveredIds } = useAuth();
  const ready = hasByok(settings.byok);
  const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const ownerId = user?.id ?? null;
  const evidence = useLiveQuery(() => readAdaptiveEvidence(ownerId), [ownerId]);
  const [level, setLevel] = useState('Mixed');
  const [adaptation, setAdaptation] = useState<'fixed' | 'adaptive'>('adaptive');
  const [active, setActive] = useState<{ session: QuizSession; mode: PracticeMode; adapted: boolean; ownerId: string | null; programme: string | null } | null>(null);
  const [pending, setPending] = useState<PracticeMode | null>(null);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  const ownerEvidence = (evidence?.rows ?? []).filter(({ attempt }) => attempt.ownerId === ownerId && !cloudCoveredIds.has(attempt.clientAttemptId));
  const profile = adaptiveProfile(ownerEvidence, courseId, evidence?.at ?? 0, user ? cloudRollups : []);
  const focus = profile.weakDimensions[0];
  const recommendation = profile.attempted >= MINIMUM_CONFIDENT_ITEMS
    ? `${profile.correct}/${profile.attempted} correct (${profile.percentage}%) across this course; suggested level ${profile.recommendedDifficulty}.`
    : `${profile.attempted} of ${MINIMUM_CONFIDENT_ITEMS} course answers recorded. Keep practising to get a difficulty suggestion.`;
  const unavailable = !hydrated || evidence === undefined || pending !== null;
  useEffect(() => () => request.current?.abort(), []);

  async function start(mode: PracticeMode): Promise<void> {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(mode);
    setActive(null);
    setError('');
    let adapted = false;
    const programme = settings.examProfile.programme || null;
    try {
      let session: QuizSession;
      if (mode === 'starter') {
        const { startStarterPractice } = await import('@/lib/quiz/starter');
        session = await startStarterPractice({ courseId, courseName, section }, controller.signal);
      } else if (mode === 'ai') {
        const { generateChapter } = await import('@/lib/quiz/session');
        const guidance = adaptation === 'adaptive' && profile.attempted >= MINIMUM_CONFIDENT_ITEMS
          ? `Aim for ${profile.recommendedDifficulty} difficulty. ${focus ? `Focus on ${focus.dimensionType}: ${focus.dimensionKey}.` : ''} Keep the selected Bloom scope ${level}.`
          : undefined;
        session = await generateChapter(courseId, sourceRef, level, controller.signal, guidance);
        const selection = adaptation === 'adaptive' ? selectPractice(session.questions, profile, { programme, limit: session.questions.length }) : { questions: session.questions, adapted: false };
        session = { ...session, questions: selection.questions };
        adapted = selection.adapted;
      } else {
        const { generateBankPractice } = await import('@/lib/quiz/session');
        const selection = await generateBankPractice(courseId, controller.signal, adaptation === 'adaptive' ? profile : undefined, programme);
        session = selection.session;
        adapted = selection.adapted;
      }
      if (!controller.signal.aborted) {
        setActive({ session, mode, adapted, ownerId, programme });
        if (adapted) void trackEvent('adaptive_practice_started', { source: mode === 'ai' ? 'ai' : 'bank' });
      }
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Could not start this quiz.');
    } finally {
      if (request.current === controller) request.current = null;
      if (!controller.signal.aborted) setPending(null);
    }
  }

  return <>
    {hasStarter ? <div className="grid gap-2 rounded-lg border border-border bg-card p-4">
      <h3 className="font-semibold">Starter practice</h3>
      <p className="text-sm text-muted-foreground">Six original questions based on this course’s notes. No API key needed. These are not past-paper questions.</p>
      <Button className="justify-self-start" disabled={unavailable} onClick={() => void start('starter')}>Try starter questions</Button>
    </div> : null}
    <p className="text-sm text-muted-foreground">Your choices stay on this device. Private practice sync requires your approval. Adaptive AI requests include a suggested difficulty and topic, not your past answers or scores.</p>
    <fieldset className="grid gap-2"><legend className="text-sm font-medium">Question selection</legend><div className="flex flex-wrap gap-2">
      <Button type="button" size="sm" variant={adaptation === 'adaptive' ? 'secondary' : 'outline'} aria-pressed={adaptation === 'adaptive'} disabled={unavailable} onClick={() => setAdaptation('adaptive')}>Adaptive</Button>
      <Button type="button" size="sm" variant={adaptation === 'fixed' ? 'secondary' : 'outline'} aria-pressed={adaptation === 'fixed'} disabled={unavailable} onClick={() => setAdaptation('fixed')}>Fixed unseen</Button>
    </div></fieldset>
    {adaptation === 'adaptive' && <p className="text-sm text-muted-foreground" aria-live="polite">
      {recommendation} {focus && <>Suggested focus: {focus.dimensionKey} ({focus.correct}/{focus.attempted} correct).</>}
    </p>}
    <div className="flex flex-wrap items-end gap-3">
      <div className="grid gap-1"><Label htmlFor="ai-level">Cognitive level</Label>
        <select id="ai-level" className="min-h-11 rounded-md border border-input bg-card px-2" value={level} disabled={unavailable} onChange={event => { setLevel(event.target.value); setActive(null); setError(''); }}>
          {['Mixed', ...bloomLevels].map(value => <option key={value}>{value}</option>)}
        </select></div>
      <Button onClick={() => void start('ai')} disabled={!ready || unavailable} aria-describedby={!ready ? 'ai-needs-key' : undefined}>{pending === 'ai' ? <Loader2 className="animate-spin" aria-hidden /> : <Sparkles aria-hidden />} Generate AI questions</Button>
      {hasBank && !sourceRef && <Button variant="outline" disabled={unavailable} onClick={() => void start('practice')}>{pending === 'practice' && <Loader2 className="animate-spin" aria-hidden />} Course-wide past-paper drill</Button>}
    </div>
    {!ready && <p id="ai-needs-key" className="text-sm text-muted-foreground"><Link href="/settings#ai-tools" className="text-primary underline">Connect an API key in Settings</Link> to generate AI questions.</p>}
    <p className="text-sm text-muted-foreground">
      {!hasBank ? 'There are no verified past-paper questions for this course yet.'
        : sourceRef ? 'This bank has no verified chapter labels. Choose Whole course above for a past-paper drill.'
        : 'Past-paper drills need no key and use up to ten unseen questions. With fewer than five tagged items, selection falls back to fixed unseen practice.'}
    </p>
    {pending && <p role="status">Preparing a fresh set…</p>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {active?.mode === 'practice' && <p role="status" className="text-sm">
      {active.adapted ? 'Adaptive drill' : 'Fixed unseen drill'} · {active.session.questions.length} questions
    </p>}
    {active && <QuizRunner key={active.session.sessionNonce} questions={active.session.questions} startedAt={active.session.startedAt} clientAttemptId={active.session.sessionNonce} courseId={courseId} mode={active.mode} source={active.mode === 'starter' ? 'starter' : active.mode === 'ai' ? 'ai' : 'bank'} ownerId={active.ownerId} programme={active.programme} isAdaptive={active.adapted} />}
  </>;
}
