'use client';

import { useCallback, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { fetchMcqs, shuffle, usableMcqs } from '@/lib/content/client';
import type { Mcq } from '@/lib/content/types';
import { isByokReady, requestObject } from '@/lib/ai/client';
import { quizSystemPrompt } from '@/lib/ai/tutor';
import { recordUsage } from '@/lib/ai/usage';
import { useCourseSearch } from '@/lib/retrieval/useSearch';
import type { McqGeneration } from '@/lib/ai/schemas';
import { QuizRunner, type QuizQuestion } from './quiz-runner';

const LEVELS = ['Understand', 'Apply', 'Analyze', 'Evaluate'] as const;

export function PracticePanel({ courseId, courseTitle }: { courseId: string; courseTitle: string }) {
  const search = useCourseSearch(courseId);
  const ready = isByokReady();
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [sessionKey, setSessionKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('Apply');
  const [info, setInfo] = useState<string | null>(null);

  const startStatic = useCallback(async () => {
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      const all = await fetchMcqs(courseId);
      const usable = usableMcqs(all);
      if (usable.length === 0) {
        setError('This course has no machine-verified questions yet. Try AI questions instead.');
        setQuestions(null);
        return;
      }
      const picked = shuffle(usable).slice(0, 10).map((m) => ({ ...m, courseId }));
      setQuestions(picked);
      setSessionKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load questions.');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  const startAi = useCallback(async () => {
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      await search.ensureIndex();
      let results = await search.search(`${courseTitle} ${level}`, { tokenBudget: 4000, limit: 4 });
      if (results.length === 0) results = await search.fallbackSearch(courseTitle, { tokenBudget: 4000, limit: 4 });
      const context = results.map((r) => r.chunk.text).join('\n\n---\n\n').slice(0, 9000);
      const ga = level === 'Understand' ? 'GA2' : level === 'Apply' ? 'GA2/GA5' : level === 'Analyze' ? 'GA3' : 'GA4/GA5';
      const { object, usage } = await requestObject<McqGeneration>('mcq', {
        system: quizSystemPrompt(),
        prompt: `Course: ${courseTitle} (${courseId}). Cognitive level: ${level} (graduate attribute ${ga}).\n\nWrite 5 practice questions grounded only in these passages. If a passage does not support a question, skip that idea.\n\nPASSAGES:\n${context}`,
        maxOutputTokens: 2000,
      });
      await recordUsage('quiz', usage);
      const aiQuestions: QuizQuestion[] = object.questions.map((q, i) => ({
        id: `${courseId}:ai:${level.toLowerCase()}:${Date.now()}:${i}`,
        stem: q.stem,
        options: [q.options[0], q.options[1], q.options[2], q.options[3]] as [string, string, string, string],
        answerIndex: q.answerIndex,
        explanation: q.explanation,
        source: `AI-generated (${level}, ${ga})`,
        term: 'midterm',
        answerConfidence: 'marker',
        courseId,
      }));
      if (aiQuestions.length === 0) throw new Error('The model returned no questions. Try again.');
      setQuestions(aiQuestions);
      setInfo(`AI questions tagged ${level} · ${ga}.`);
      setSessionKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI question generation failed.');
    } finally {
      setLoading(false);
    }
  }, [courseId, courseTitle, level, search]);

  return (
    <section aria-labelledby="practice-h" className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="practice-h" className="font-semibold">Practice quiz</h2>
        <Badge variant="secondary">Works offline in static mode</Badge>
      </div>
      <p className="text-sm text-muted-foreground">
        Static questions come from past papers with a verified answer key. Wrong answers go to your review deck and replay at the end of the session.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <Button onClick={() => void startStatic()} disabled={loading}>
          {loading ? <Loader2 className="animate-spin" /> : null} Practice (10 questions)
        </Button>
        <div className="grid gap-1">
          <Label htmlFor="ai-level" className="text-xs text-muted-foreground">AI cognitive level</Label>
          <select id="ai-level" className="h-9 rounded-md border border-input bg-card px-2 text-sm" value={level} onChange={(e) => setLevel(e.target.value as (typeof LEVELS)[number])}>
            {LEVELS.map((l) => (<option key={l} value={l}>{l}</option>))}
          </select>
        </div>
        <Button variant="outline" onClick={() => void startAi()} disabled={loading || !ready}>
          <Sparkles /> Generate AI questions
        </Button>
        {!ready ? <span className="text-xs text-muted-foreground">Add an API key for AI questions.</span> : null}
      </div>
      {info ? <p className="text-sm text-muted-foreground" role="status">{info}</p> : null}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      {questions ? <QuizRunner key={sessionKey} questions={questions} courseId={courseId} mode={questions[0]?.source.startsWith('AI') ? 'ai' : 'practice'} /> : null}
      {questions === null && !loading ? <p className="text-sm text-muted-foreground">Choose Practice to start a 10-question session.</p> : null}
    </section>
  );
}

export type { Mcq };
