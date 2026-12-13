'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import type { Mcq } from '@/lib/content/types';
import type { QuizItemResult, QuizMode } from '@/lib/db/database';
import { recordQuizAttempt, saveReviewCard } from '@/lib/db/mutations';
import { applyRating, formatInterval, type Rating } from '@/lib/quiz/schedule';
import { db } from '@/lib/db/database';
import { cn } from '@/lib/utils';

export interface QuizQuestion extends Mcq {
  courseId: string;
}

export function QuizRunner({
  questions,
  courseId,
  mode,
  onFinish,
}: {
  questions: QuizQuestion[];
  courseId: string;
  mode: QuizMode;
  onFinish?: (results: QuizItemResult[], missed: QuizQuestion[]) => void;
}) {
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [results, setResults] = useState<QuizItemResult[]>([]);
  const [startedAt] = useState(() => new Date().toISOString());
  const questionStartedRef = useRef(Date.now());
  const [replay, setReplay] = useState<QuizQuestion[] | null>(null);

  const active = replay ?? questions;
  const current = active[index] as QuizQuestion | undefined;
  const missed = useMemo(() => questions.filter((q) => results.some((r) => r.mcqId === q.id && !r.correct)), [questions, results]);
  const done = !current;

  useEffect(() => {
    questionStartedRef.current = Date.now();
  }, [index, replay]);

  useEffect(() => {
    function onKey(event: KeyboardEvent): void {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (chosen !== null && current) {
        const map: Record<string, Rating> = { '1': 0, '2': 1, '3': 2, '4': 3 };
        const rating = map[event.key];
        if (rating !== undefined) {
          event.preventDefault();
          void rate(rating);
        }
        return;
      }
      if (current && ['1', '2', '3', '4'].includes(event.key)) {
        const n = Number(event.key) - 1;
        if (n < 4) void answer(n);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chosen, current, index, active]);

  async function answer(option: number): Promise<void> {
    if (!current || chosen !== null) return;
    setChosen(option);
    const correct = option === current.answerIndex;
    const result: QuizItemResult = {
      mcqId: current.id,
      chosen: option,
      correct,
      ms: Date.now() - questionStartedRef.current,
    };
    const nextResults = replay ? results : [...results, result];
    setResults(nextResults);
    if (!replay) {
      const existing = await db.reviewDeck.get(current.id).catch(() => undefined);
      const rating: Rating = correct ? 2 : 0;
      await saveReviewCard(applyRating(existing ?? null, current.courseId, current.id, rating)).catch(() => undefined);
    }
  }

  async function rate(rating: Rating): Promise<void> {
    if (!current || chosen === null) return;
    const existing = await db.reviewDeck.get(current.id).catch(() => undefined);
    await saveReviewCard(applyRating(existing ?? null, current.courseId, current.id, rating)).catch(() => undefined);
    advance();
  }

  async function advance(): Promise<void> {
    setChosen(null);
    if (index + 1 < active.length) {
      setIndex(index + 1);
      return;
    }
    if (!replay) {
      const correctCount = results.filter((r) => r.correct).length;
      await recordQuizAttempt({
        courseId,
        mode,
        startedAt,
        finishedAt: new Date().toISOString(),
        total: questions.length,
        correct: correctCount,
        items: results,
      }).catch(() => undefined);
      onFinish?.(results, missed);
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
            <p className="mt-2 text-xs text-muted-foreground">Lesson-end replay re-asks each miss once, like the real exam review.</p>
          </div>
        ) : null}
        {replayMisses ? (
          <Button variant="outline" onClick={() => { setReplay(null); setIndex(0); setResults([]); setChosen(null); }}>Restart session</Button>
        ) : null}
      </div>
    );
  }

  const correct = chosen !== null && chosen === current.answerIndex;

  return (
    <div className="grid gap-4 rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">Question {index + 1} of {active.length}</Badge>
        <Badge variant="outline">{current.courseId}</Badge>
        <Badge variant="outline">{current.term}</Badge>
        {replay ? <Badge variant="warning">Replay of misses</Badge> : null}
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">{Math.round(((index) / active.length) * 100)}% done</span>
      </div>
      <Progress value={Math.round((index / active.length) * 100)} aria-label="Quiz progress" />

      <fieldset>
        <legend className="mb-3 font-medium leading-relaxed">{current.stem}</legend>
        <div className="grid gap-2">
          {current.options.map((option, i) => {
            const isChosen = chosen === i;
            const isAnswer = current.answerIndex === i;
            return (
              <button
                key={i}
                type="button"
                disabled={chosen !== null}
                onClick={() => void answer(i)}
                aria-pressed={isChosen}
                className={cn(
                  'flex items-start gap-3 rounded-md border px-3 py-2.5 text-left text-sm transition-colors disabled:cursor-default',
                  isChosen && isAnswer && 'border-primary bg-primary/10',
                  isChosen && !isAnswer && 'border-destructive bg-destructive/10',
                  chosen !== null && isAnswer && !isChosen && 'border-primary/60',
                  chosen === null && 'hover:bg-accent',
                )}
              >
                <span className="font-semibold tabular-nums">{'ABCD'[i]}.</span>
                <span className="flex-1">{option}</span>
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
            {current.explanation ? <p className="text-sm text-muted-foreground">{current.explanation}</p> : null}
            <p className="text-xs text-muted-foreground">Rate how well you knew it. Press 1–4 on the keyboard.</p>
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
            <Button onClick={() => void advance()} className="justify-self-start">
              {index + 1 < active.length ? 'Next question' : 'Finish'} <ArrowRight />
            </Button>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Pick an answer, or press 1–4.</p>
        )}
      </div>
    </div>
  );
}
