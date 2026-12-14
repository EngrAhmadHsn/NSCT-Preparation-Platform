import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { getFramework, getManifest } from '@/lib/content/server';
import { ProgrammePicker } from '@/components/syllabus/programme-picker';

export const dynamic = 'force-static';

export default function SyllabusPage() {
  const framework = getFramework();
  const manifest = getManifest();
  const byId = new Map(manifest.courses.map((c) => [c.courseId, c]));

  return (
    <main id="main" tabIndex={-1} className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 outline-none">
      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Exam blueprint</h1>
        <p className="max-w-3xl text-muted-foreground">
          One sitting, {framework.exam.totalMinutes} minutes. Part A is two hours of MCQs; Part B is a 30-minute prompt-writing task.
          Source: {framework.source}.
        </p>
      </div>

      <section className="grid gap-3 rounded-lg border border-border bg-card p-5 sm:grid-cols-2" aria-label="Exam structure">
        {framework.exam.parts.map((part) => (
          <article key={part.id}>
            <h2 className="font-semibold">Part {part.id} — {part.title} ({part.minutes} min)</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {part.scoring ?? ''} {part.mode ?? ''}
              {part.questionCount ? ` ${part.questionCount.min}–${part.questionCount.max} questions, 4 options each.` : ''}
              {part.wordRange ? ` ${part.wordRange[0]}–${part.wordRange[1]} words, ${part.marks} marks.` : ''}
            </p>
          </article>
        ))}
        <p className="text-sm text-muted-foreground sm:col-span-2">
          Code languages: {framework.exam.codeLanguages.join(', ')}. Standard assumptions: {framework.exam.standardAssumptions.join(' ')} Not assessed: {framework.exam.notAssessed.join(', ')}.
        </p>
      </section>

      <ProgrammePicker programmes={framework.sectionII.programmes} />

      <section aria-labelledby="sec1-h" className="grid gap-3">
        <h2 id="sec1-h" className="text-xl font-semibold">Section I — {framework.sectionI.title}</h2>
        <p className="text-sm text-muted-foreground">Weight {Math.round(framework.sectionI.weightOfPartA * 100)}% of Part A · {framework.sectionI.courseCount} courses · {framework.sectionI.courseWeightEach * 100}% each</p>
        <ol className="grid gap-2 sm:grid-cols-2">
          {framework.sectionI.courses.map((c) => {
            const m = byId.get(c.courseId);
            return (
              <li key={c.courseId} className="rounded-lg border border-border bg-card p-4">
                <Link href={`/courses/${c.courseId}`} className="font-semibold hover:underline">{c.courseId} — {c.title}</Link>
                <p className="text-sm text-muted-foreground">{c.vuCode ?? ''} · {m ? `${m.counts.chapters} chapters · ${m.counts.mcqsWithAnswer} verified questions` : ''}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="sec2-h" className="grid gap-3">
        <h2 id="sec2-h" className="text-xl font-semibold">Section II — {framework.sectionII.title}</h2>
        <p className="text-sm text-muted-foreground">Weight {Math.round(framework.sectionII.weightOfPartA * 100)}% of Part A · 3 courses per programme · 8.33% each</p>
        {framework.sectionII.programmes.map((p) => (
          <article key={p.name} className="rounded-lg border border-border bg-card p-4">
            <h3 className="font-semibold">{p.name} <span className="text-sm font-normal text-muted-foreground">({p.paperCode})</span></h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {p.courses.map((c) => (
                <li key={c.courseId}>
                  <Link href={`/courses/${c.courseId}`} className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-sm hover:bg-accent">
                    {c.courseId} — {c.title}{c.vuCode ? <span className="text-muted-foreground">({c.vuCode})</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </section>

      <section className="grid gap-4 sm:grid-cols-2" aria-label="Weights">
        <div className="rounded-lg border border-border bg-card p-5">
          <h2 className="font-semibold">Cognitive levels</h2>
          <ul className="mt-2 grid gap-2">
            {framework.cognitiveLevels.map((l) => (
              <li key={l.level} className="text-sm"><Badge variant="secondary" className="mr-2">{Math.round(l.share * 100)}%</Badge><strong>{l.level}:</strong> {l.typicalStem}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-border bg-card p-5">
          <h2 className="font-semibold">Graduate attributes</h2>
          <ul className="mt-2 grid gap-2">
            {framework.graduateAttributes.map((g) => (
              <li key={g.id} className="text-sm"><Badge variant="secondary" className="mr-2">{g.id} · {Math.round(g.share * 100)}%</Badge>{g.attribute} <span className="text-muted-foreground">({g.assessedMainlyThrough})</span></li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-border bg-card p-5 sm:col-span-2">
          <h2 className="font-semibold">Competencies</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {framework.competencies.map((c) => <Badge key={c} variant="outline">{c}</Badge>)}
          </div>
          <h3 className="mt-4 font-semibold">How questions are written</h3>
          <p className="mt-1 text-sm text-muted-foreground">{framework.questionStructure.stem} Options: {framework.questionStructure.options} Key: {framework.questionStructure.keyAndRationale}</p>
        </div>
      </section>

      <section className="rounded-lg border border-border bg-card p-5" aria-labelledby="partb-h">
        <h2 id="partb-h" className="font-semibold">Part B — {framework.partB.title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {framework.partB.wordRange[0]}–{framework.partB.wordRange[1]} words · {framework.partB.marks} marks · five criteria (C1 {framework.partB.criteria[0]?.weight}, C2 {framework.partB.criteria[1]?.weight}, C3 {framework.partB.criteria[2]?.weight}, C4 {framework.partB.criteria[3]?.weight}, C5 {framework.partB.criteria[4]?.weight}), each scored 0–4.
          A GA counts as attained at criterion level ≥ {framework.partB.gaAttainmentLevel}.
        </p>
        <p className="mt-2 text-sm"><Link href="/part-b" className="text-primary underline-offset-4 hover:underline">Open the Part B simulator →</Link></p>
      </section>
    </main>
  );
}
