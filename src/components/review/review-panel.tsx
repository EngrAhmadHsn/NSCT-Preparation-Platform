'use client';

import { useState } from 'react';
import { BookMarked, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useReviewQueue } from '@/lib/db/queries';
import { fetchMcqs, usableMcqs } from '@/lib/content/client';
import type { Mcq } from '@/lib/content/types';
import { QuizRunner, type QuizQuestion } from '@/components/quiz/quiz-runner';

export function ReviewPanel({ courseId }: { courseId: string | null }) {
  const due = useReviewQueue(courseId);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [session, setSession] = useState<QuizQuestion[] | null>(null);

  async function start(): Promise<void> {
    setStarting(true);
    setError(null);
    try {
      const byId = new Map<string, Mcq>();
      const courseIds = Array.from(new Set(due.map((c) => c.courseId)));
      await Promise.all(courseIds.map(async (cid) => {
        const mcqs = usableMcqs(await fetchMcqs(cid));
        for (const m of mcqs) byId.set(m.id, m);
      }));
      const questions = due
        .map((card) => {
          const m = byId.get(card.mcqId);
          return m ? { ...m, courseId: card.courseId } : null;
        })
        .filter((q): q is QuizQuestion => Boolean(q));
      if (questions.length === 0) {
        setError('Due cards reference questions that are no longer in the verified bank. They will be cleared as you review.');
        return;
      }
      setSession(questions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load review questions.');
    } finally {
      setStarting(false);
    }
  }

  if (session) {
    return (
      <div className="grid gap-3">
        <p className="flex items-center gap-2 text-sm"><BookMarked className="size-4" /> Review session — answer, then rate honestly. Wrong ratings resurface in 10 minutes.</p>
        <QuizRunner key={session.map((s) => s.id).join(',')} questions={session} courseId={session[0]?.courseId ?? ''} mode="review" onFinish={() => setSession(null)} />
      </div>
    );
  }

  return (
    <div className="grid gap-3 rounded-lg border border-border bg-card p-5">
      <h3 className="flex items-center gap-2 font-semibold"><BookMarked className="size-4" /> Due today: {due.length}</h3>
      <p className="text-sm text-muted-foreground">
        Missed and self-rated questions return here at spaced intervals. There is no streak to lose — just today’s count.
      </p>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      {due.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing due. Practice a quiz and missed items will land here.</p>
      ) : (
        <ul className="grid gap-1.5">
          {due.slice(0, 8).map((card) => (
            <li key={card.mcqId} className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant="secondary">{card.courseId}</Badge>
              <span className="text-muted-foreground">interval {card.intervalDays}d · {card.reps} reps · {card.lapses} lapses</span>
              <span className="truncate text-xs text-muted-foreground">{card.mcqId}</span>
            </li>
          ))}
        </ul>
      )}
      <div>
        <Button onClick={() => void start()} disabled={due.length === 0 || starting}>
          {starting ? <Loader2 className="animate-spin" /> : null} Start review ({due.length})
        </Button>
      </div>
    </div>
  );
}
