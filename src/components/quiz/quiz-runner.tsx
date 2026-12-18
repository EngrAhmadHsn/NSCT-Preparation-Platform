'use client';

import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { QuizScoreProfile } from './score-profile';
import { QuestionText } from './question-text';
import { scoreProfile } from '@/lib/quiz/score';
import { standardAssumptions } from '@/lib/quiz/nsct-blueprint';
import { questionDimensions, type QuizQuestion } from '@/lib/quiz/types';
import type { QuizItemResult, LearningMode, QuizSource } from '@/lib/db/database';
import { recordQuizAttempt, saveReviewCard } from '@/lib/db/mutations';
import { ReportQuestion } from '@/components/FeedbackDrawer';
import { applyRating, formatInterval, type Rating } from '@/lib/quiz/schedule';
import { db } from '@/lib/db/database';
import { cn } from '@/lib/utils';

export function QuizRunner({
  questions, courseId, mode, startedAt, onFinish, clientAttemptId, source, ownerId, programme, isAdaptive,
}: {
  questions: QuizQuestion[];
  courseId: string;
  mode: LearningMode | 'starter';
  clientAttemptId?: string;
  source?: QuizSource;
  ownerId?: string | null;
  programme?: string | null;
  isAdaptive?: boolean;
  startedAt: string;
  onFinish?: (results: QuizItemResult[], missed: QuizQuestion[]) => void;
}) {
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [results, setResults] = useState<QuizItemResult[]>([]);
  const [saveError, setSaveError] = useState('');
  const ratingInProgress = useRef(false);
  const questionStartedRef = useRef(Date.parse(startedAt));
  const [replay, setReplay] = useState<QuizQuestion[] | null>(null);
  const legendRef = useRef<HTMLLegendElement>(null);
  const firstRender = useRef(true);

  const active = replay ?? questions;
  const current = active[index] as QuizQuestion | undefined;
  const missed = useMemo(() => questions.filter((q) => results.some((r) => r.mcqId === q.id && !r.correct)), [questions, results]);
  const done = !current;
  const profile = useMemo(() => results.length === questions.length
    ? scoreProfile(questions, Object.fromEntries(results.map(r => [r.mcqId, r.chosen]))) : null, [questions, results]);

  useEffect(() => {
    questionStartedRef.current = Date.now();
  }, [index, replay]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    legendRef.current?.focus();
  }, [index, replay]);

  const handleShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (!current || event.repeat || event.altKey || event.ctrlKey || event.metaKey || !/^[1-4]$/.test(event.key)) return;
    if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;
    event.preventDefault();
    const index = (Number(event.key) - 1) as Rating;
    if (chosen === null) answer(index); else void rate(index);
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => handleShortcut(event);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function answer(option: number): void {
    if (!current || chosen !== null || ratingInProgress.current) return;
    setChosen(option);
    const correct = option === current.answerIndex;
    const result: QuizItemResult = {
      mcqId: current.id,
      chosen: option,
      correct,
      ms: Math.max(0, Date.now() - questionStartedRef.current),
      dimensions: questionDimensions(current, programme),
      answerSequence: 1,
    };
    if (!replay) setResults(prev => [...prev, result]);
  }

  async function rate(rating: Rating): Promise<void> {
    if (!current || chosen === null || ratingInProgress.current) return;
    ratingInProgress.current = true;
    try {
      const existing = await db.reviewDeck.get(current.id);
      await saveReviewCard(applyRating(existing ?? null, current.courseId, current.id, chosen === current.answerIndex ? rating : 0));
    } catch { setSaveError('Could not save a review card to this device.'); }
    const rated = results.map(item => item.mcqId === current.id ? { ...item, reviewRating: rating } : item);
    if (!replay) setResults(rated);
    await advance(rated);
    ratingInProgress.current = false;
  }

  async function advance(rated: QuizItemResult[]): Promise<void> {
    if (index + 1 < active.length) {
      setChosen(null);
      setIndex(index + 1);
      return;
    }
    if (!replay) {
      await recordQuizAttempt({
        clientAttemptId, ownerId, courseId, programme, mode: mode === 'starter' ? 'practice' : mode, source, isAdaptive,
        startedAt, finishedAt: new Date().toISOString(), total: questions.length,
        correct: rated.filter(item => item.correct).length, items: rated, profile: profile ?? undefined,
      }).catch(() => setSaveError('Could not save this attempt to this device.'));
      onFinish?.(rated, missed);
    }
    setIndex(active.length);
  }

  if (questions.length === 0) {
    return <p className="text-sm text-muted-foreground">No graded questions available here yet.</p>;
  }

  if (done) {
    const replayMisses = replay !== null;
    return (
      <div className="grid gap-3 rounded-lg border border-border bg-card p-5" role="status">
        <h3 className="font-semibold">{replayMisses ? 'Replay complete' : 'Session complete'}</h3>
        <p className="text-sm">
          {replayMisses
            ? 'Missed questions were replayed once. Wrong ones stay in your review deck due in 10 minutes.'
            : `${results.filter((r) => r.correct).length} of ${replay ? active.length : questions.length} correct. Missed questions were added to your review deck.`}
        </p>
        {!replayMisses && missed.length > 0 ? (
          <div>
            <Button
              onClick={() => {
                setReplay(missed);
                setIndex(0);
                setChosen(null);
              }}
            >
              Replay missed ({missed.length}) <ArrowRight />
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">Replay is for revision only; it does not change your first score.</p>
          </div>
        ) : null}
        {profile ? <QuizScoreProfile profile={profile} /> : null}
        {saveError ? <p role="alert" className="text-sm text-destructive">{saveError}</p> : null}
      </div>
    );
  }

  const correct = chosen !== null && chosen === current.answerIndex;

  return (
    <div className="grid gap-4 rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">Question {index + 1} of {active.length}</Badge>
        <Badge variant="outline">{current.courseId}</Badge>
        <Badge variant="outline">Section {current.section}</Badge>
        {current.term ? <Badge variant="outline">{current.term}</Badge> : null}
        {current.starterNote ? <Badge variant="outline">Starter practice</Badge> : null}
        {replay ? <Badge variant="warning">Replay of misses</Badge> : null}
        <ReportQuestion courseCode={current.courseId} questionId={current.id} number={index + 1} />
      </div>
      <Progress value={Math.round(((index + 1) / active.length) * 100)} aria-label="Quiz progress" />
      {current.tags ? <details className="text-sm text-muted-foreground"><summary>Paper assumptions · no calculator</summary>{standardAssumptions.join('. ')}.</details> : null}

      <fieldset>
        <legend ref={legendRef} tabIndex={-1} className="mb-3 font-medium leading-relaxed outline-none"><QuestionText text={current.stem} /></legend>
        <div className="grid gap-2">
          {current.options.map((option, i) => {
            const isChosen = chosen === i;
            const isAnswer = current.answerIndex === i;
            return (
              <button
                key={i}
                type="button"
                aria-disabled={chosen !== null}
                tabIndex={chosen !== null ? -1 : 0}
                onClick={() => { if (chosen === null) void answer(i); }}
                aria-pressed={isChosen}
                className={cn(
                  'flex min-h-11 cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 text-left text-sm transition-colors aria-disabled:cursor-default',
                  isChosen && isAnswer && 'border-primary bg-primary/10',
                  isChosen && !isAnswer && 'border-destructive bg-destructive/10',
                  chosen !== null && isAnswer && !isChosen && 'border-primary/60',
                  chosen === null && 'hover:bg-accent',
                )}
              >
                <span className="font-semibold tabular-nums">{'ABCD'[i]}.</span>
                <span className="flex-1"><QuestionText text={option} /></span>
                {chosen !== null && isAnswer ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-label="Correct answer" /> : null}
                {isChosen && !isAnswer ? <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-label="Your answer" /> : null}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div aria-live="polite">
        {chosen !== null ? (
          <div className="grid gap-3">
            <p className={correct ? 'flex items-center gap-2 text-sm font-medium text-primary' : 'flex items-center gap-2 text-sm font-medium text-destructive'}>
              {correct ? <CheckCircle2 /> : <XCircle />} {correct ? 'Correct.' : `Not quite — the answer is ${'ABCD'[current.answerIndex ?? 0]}.`}
            </p>
            {current.explanation ? <p className="text-sm text-muted-foreground"><QuestionText text={current.explanation} /></p> : null}
            {current.starterNote ? <p className="text-sm text-muted-foreground">Course note: {current.starterNote.title} · {current.starterNote.heading}</p> : null}
            {current.tags ? <p className="text-sm text-muted-foreground">{current.tags.bloomLevel} · {current.tags.gaTag} · {current.tags.competencyTag} · {current.tags.cloCode}{current.tags.isAiArtifactReview ? ' · AI artifact review' : ''}</p> : null}
            <p className="text-sm text-muted-foreground">Rate how well you knew it — this moves to the next question. Keyboard: press 1–4.</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Self rating">
              {([0, 1, 2, 3] as Rating[]).map((rating) => {
                const label = ['Again', 'Hard', 'Good', 'Easy'][rating];
                return (
                  <Button key={rating} variant="outline" size="sm" onClick={() => void rate(rating)}>
                    {label} · {formatInterval(rating === 0 ? 0 : rating === 1 ? 1 : rating === 2 ? 3 : 7)} <span className="text-muted-foreground">({rating + 1})</span>
                  </Button>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Pick an answer, or press 1–4.</p>
        )}
      </div>
    </div>
  );
}
