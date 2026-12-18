'use client';

import { useState } from 'react';
import Link from 'next/link';
import { QuestionText } from '@/components/quiz/question-text';
import { ShareScoreCard } from '@/components/ShareScoreCard';
import { ReportQuestion } from '@/components/FeedbackDrawer';
import { useAuth } from '@/components/AuthProvider';
import { AuthButton } from '@/components/AuthButton';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db/database';
import { QuizScoreProfile } from '@/components/quiz/score-profile';
import { Button } from '@/components/ui/button';
import { dismissMockResult, queueMockMisses } from '@/lib/db/mock';
import { eligibleAccount, missedQuestions, type MockDraft } from '@/lib/quiz/mock-draft';
import { scoreProfile } from '@/lib/quiz/score';

export function MockResult({ draft }: { draft: MockDraft }) {
  const { session: { questions, sessionNonce }, answers, programme, source, reviewQueued } = draft;
  const { user, loading, configured } = useAuth();
  const owner = draft.finishedAt && eligibleAccount(draft, draft.finishedAt);
  const pending = useLiveQuery(async () => owner ? !!await db.mockSubmissions.get(sessionNonce) : false, [owner, sessionNonce]);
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
      <h2 id="mock-result-h" className="font-semibold">{draft.mode === 'mini_20' ? 'Mini-Mock' : 'Full Mock'} results · {result.total.correct}/{questions.length} ({Math.round(result.total.correct / questions.length * 100)}%)</h2>
      <p className="text-sm text-muted-foreground">{programme} · {source === 'ai' ? 'AI blueprint' : 'Verified bank'} · {draft.composition.coreQuestions} Computing Core / {draft.composition.domainQuestions} Domain Core.</p>
      {draft.composition.fallbackQuestions > 0 && <p className="rounded-md bg-muted p-3 text-sm">{draft.composition.fallbackReason} Fallback questions: {questions.flatMap((q, i) => draft.composition.fallbackIds?.includes(q.id) ? [i + 1] : []).join(', ')}.</p>}
      <QuizScoreProfile profile={result} />
      <details className="grid gap-3"><summary>Review questions and answers</summary><ol className="grid gap-3 pt-3">{questions.map((q, i) => <li key={q.id} className="rounded-md border border-border p-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2"><span>{q.courseId}{draft.composition.fallbackIds?.includes(q.id) && ' · Computing Core fallback'}</span><ReportQuestion courseCode={q.courseId} questionId={q.id} number={i + 1} /></div>
        <p className="font-medium">{i + 1}. <QuestionText text={q.stem} /></p>
        <p>Your answer: <QuestionText text={answers[q.id] == null ? 'Blank' : q.options[answers[q.id]]} /></p>
        <p>Correct answer: <QuestionText text={q.options[q.answerIndex]} /></p>
        {q.tags ? <p className="text-muted-foreground">{q.tags.bloomLevel} · {q.tags.gaTag} · {q.tags.competencyTag} · {q.tags.cloCode}{q.tags.isAiArtifactReview ? ' · AI artifact review' : ''}</p> : null}
        {q.explanation ? <p><QuestionText text={q.explanation} /></p> : null}
      </li>)}</ol></details>
      <p role="status" className="text-sm text-muted-foreground">
        {owner ? pending === false ? 'Your score summary was submitted for the public leaderboard. Your answers stay on this device.'
          : 'Saved on this device. Your score summary is queued for the public leaderboard and can only sync with the account that started this mock.'
          : draft.publicationV1 ? 'Mocks under 30 seconds stay on this device and do not count toward the leaderboard.'
          : 'Your mock score and answers stay on this device. Signing in later won’t publish this score.'}
      </p>
      {configured && !loading && !user && <div className="flex flex-wrap items-center gap-2 text-sm"><AuthButton /> {owner ? 'with the original account to sync pending scores.' : 'before your next mock to compete on the public leaderboard.'}</div>}
      <ShareScoreCard mode={draft.mode} source={source} programme={programme} score={result.total.correct} total={questions.length} fallbackQuestions={draft.composition.fallbackQuestions} />
      {missed > 0 && !reviewQueued && <div className="grid gap-1"><Button variant="outline" className="justify-self-start" disabled={busy} onClick={() => void act(queueMockMisses)}>Add missed and skipped to review ({missed})</Button><p className="text-sm text-muted-foreground">Reviewing them does not change your mock score.</p></div>}
      {reviewQueued && <p role="status">Added to your review queue. <Link href="/review" className="text-primary underline">Open review</Link></p>}
      {error && <p role="alert">{error}</p>}
      <Button className="justify-self-start" disabled={busy} onClick={() => void act(dismissMockResult)}>Back to mock setup</Button>
    </section>
  );
}
