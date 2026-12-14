import type { ScoreProfile, ScoreRow } from '@/lib/quiz/score';

function score(row: ScoreRow) {
  return row.total ? `${row.correct}/${row.total} · ${Math.round(100 * row.correct / row.total)}%` : 'Not assessed';
}

export function QuizScoreProfile({ profile }: { profile: ScoreProfile }) {
  return (
    <div className="grid gap-3" aria-label="NSCT Part A score profile">
      <p className="font-medium">Total score: {score(profile.total)}</p>
      {profile.untagged ? <p className="text-sm text-muted-foreground">{profile.untagged} untagged past-paper questions count toward your score, not GA or competency attainment.</p> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        {([['Section scores', profile.sections], ['Score by course', profile.courses], ['GA attainment', profile.graduateAttributes], ['Competency profile', profile.competencies]] as const).map(([title, rows]) => (
          <section key={title} className="rounded-md border border-border p-3">
            <h4 className="mb-2 font-semibold">{title}</h4>
            <dl className="grid gap-1 text-sm">{rows.map(r => <div key={r.label} className="flex justify-between gap-3"><dt>{title === 'Section scores' ? 'Section ' : ''}{r.label}</dt><dd className="shrink-0 tabular-nums">{score(r)}</dd></div>)}</dl>
          </section>
        ))}
      </div>
    </div>
  );
}
