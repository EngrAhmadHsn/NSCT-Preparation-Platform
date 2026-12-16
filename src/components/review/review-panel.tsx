'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BookMarked, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useReviewQueue } from '@/lib/db/queries';
import { fetchMcqs, usableMcqs } from '@/lib/content/client';
import { db } from '@/lib/db/database';
import { shuffleAnswers } from '@/lib/quiz/shuffle';
import type { QuizQuestion } from '@/lib/quiz/types';
import { QuizRunner } from '@/components/quiz/quiz-runner';

export function ReviewPanel({ courseId }: { courseId: string | null }) {
  const due = useReviewQueue(courseId);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [session, setSession] = useState<{ questions: QuizQuestion[]; startedAt: string } | null>(null);

  async function start(): Promise<void> {
    setStarting(true);
    setError(null);
    try {
      const stored = await db.exposures.where('question.id').anyOf(due.map(c => c.mcqId)).toArray();
      const byId = new Map(stored.map(r => [r.question.id, r.question]));
      const legacy = new Set(due.filter(c => !byId.has(c.mcqId)).map(c => c.courseId));
      const catalogue = legacy.size ? (await import('@/lib/quiz/appendix')).courseCatalogue : [];
      await Promise.all([...legacy].map(async cid => {
        const course = catalogue.find(c => c.courseId === cid);
        if (!course) return;
        for (const m of usableMcqs(await fetchMcqs(cid))) {
          if (m.answerIndex !== null && !byId.has(m.id)) byId.set(m.id, { ...m, courseId: cid, courseName: course.courseName, section: course.section, answerIndex: m.answerIndex });
        }
      }));
      const questions = due.flatMap(card => byId.get(card.mcqId) ?? []);
      if (questions.length === 0) {
        setError('These older review cards have no saved question text and are no longer in the verified bank.');
        return;
      }
      setSession({ questions: shuffleAnswers(questions), startedAt: new Date().toISOString() });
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
        <QuizRunner key={session.startedAt} startedAt={session.startedAt} questions={session.questions} courseId={courseId ?? 'REVIEW'} mode="review" onFinish={() => setSession(null)} />
      </div>
    );
  }

  return (
    <div className="study-panel review-sheet grid gap-3">
      <h2 className="flex items-center gap-2"><BookMarked className="size-5" aria-hidden="true" /> Due today: {due.length}</h2>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      {due.length === 0 ? (
        <div><p className="text-muted-foreground">Nothing due today. Practise a quiz to add questions to this deck.</p><Link className="text-link" href="/#course-library">Browse the course library</Link></div>
      ) : (
        <ul className="grid gap-1.5">
          {due.slice(0, 8).map((card) => (
            <li key={card.mcqId} className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant="secondary">{card.courseId}</Badge>
              <span className="text-muted-foreground">interval {card.intervalDays}d · {card.reps} reps · {card.lapses} lapses</span>
              <span className="truncate text-sm text-muted-foreground">{card.mcqId}</span>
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
