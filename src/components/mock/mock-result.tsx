'use client';

import { useState } from 'react';
import Link from 'next/link';
import { QuestionText } from '@/components/quiz/question-text';
import { QuizScoreProfile } from '@/components/quiz/score-profile';
import { Button } from '@/components/ui/button';
import { dismissMockResult, queueMockMisses } from '@/lib/db/mock';
import { missedQuestions, type MockDraft } from '@/lib/quiz/mock-draft';
import { scoreProfile } from '@/lib/quiz/score';

export function MockResult({ draft }: { draft: MockDraft }) {
  const { session: { questions, sessionNonce }, answers, programme, source, reviewQueued } = draft;
  const result = scoreProfile(questions, answers);
  const missed = missedQuestions(draft).length;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function act(action: (nonce: string) => Promise<void>) {
    setBusy(true);
    setError('');
    try { await action(sessionNonce); }
    catch { setError('Could not update this device. Please try again.'); }
    finally { setBusy(false); }
  }

  return (
    <section className="grid gap-4 rounded-lg border border-border bg-card p-5" aria-labelledby="mock-result-h">
      <h2 id="mock-result-h" className="font-semibold">{source === 'ai' ? 'Blueprint mock' : 'Past-paper drill'} results — {result.total.correct}/{questions.length} ({Math.round(result.total.correct / questions.length * 100)}%)</h2>
      <p className="text-sm text-muted-foreground">{programme}{source === 'bank' ? ' · Untagged bank questions do not measure cognitive levels or graduate attributes.' : null}</p>
      <QuizScoreProfile profile={result} />
      <details className="grid gap-3"><summary>Review questions and answers</summary><ol className="grid gap-3 pt-3">{questions.map((q, i) => <li key={q.id} className="rounded-md border border-border p-3 text-sm">
        <p className="font-medium">{i + 1}. <QuestionText text={q.stem} /></p>
        <p>Your answer: <QuestionText text={answers[q.id] == null ? 'Blank' : q.options[answers[q.id]]} /></p>
        <p>Correct answer: <QuestionText text={q.options[q.answerIndex]} /></p>
        {q.tags ? <p className="text-muted-foreground">{q.tags.bloomLevel} · {q.tags.gaTag} · {q.tags.competencyTag} · {q.tags.cloCode}{q.tags.isAiArtifactReview ? ' · AI artifact review' : ''}</p> : null}
        {q.explanation ? <p><QuestionText text={q.explanation} /></p> : null}
      </li>)}</ol></details>
      <p role="status" className="text-sm text-muted-foreground">Saved to this device.</p>
      {missed > 0 && !reviewQueued ? <div className="grid gap-1">
        <Button variant="outline" className="justify-self-start" disabled={busy} onClick={() => void act(queueMockMisses)}>Add missed and skipped to review ({missed})</Button>
        <p className="text-sm text-muted-foreground">These questions will be due now. Reviewing them does not change your mock score.</p>
      </div> : null}
      {reviewQueued ? <p role="status">Added to your review queue. <Link href="/review" className="text-primary underline">Open review</Link></p> : null}
      {error ? <p role="alert">{error}</p> : null}
      <Button className="justify-self-start" disabled={busy} onClick={() => void act(dismissMockResult)}>Back to mock setup</Button>
    </section>
  );
}
