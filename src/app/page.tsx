import Link from 'next/link';
import { BookOpen, FileWarning, ListChecks } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getFramework, getManifest } from '@/lib/content/server';
import { Onboarding } from '@/components/home/onboarding';
import { hasStarterPractice } from '@/lib/quiz/starter';

export const dynamic = 'force-static';

export default function HomePage() {
  const manifest = getManifest();
  const framework = getFramework();
  const sectionI = manifest.courses.filter((c) => c.section === 'I');
  const sectionII = manifest.courses.filter((c) => c.section === 'II');

  return (
    <main id="main" tabIndex={-1} className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 outline-none">
      <div className="grid gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">NSCT 2027 Prep</h1>
        <p className="max-w-3xl text-muted-foreground">
          Study the 40-course syllabus with your own API key. Read chapters and notes, ask a tutor grounded in your sources,
          practise past-paper questions offline, then sit timed mocks built to the real blueprint — 75% Computing Core, 25% your programme.
        </p>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">Part A · 2h · 50–70 MCQs</Badge>
          <Badge variant="secondary">Part B · 30 min · 300–600 words</Badge>
          <Badge variant="outline">No account · key stays in your browser</Badge>
        </div>
      </div>

      <Onboarding programmeCount={framework.sectionII.programmes.length} />

      <section aria-labelledby="sec1-h">
        <div className="mb-3 flex flex-wrap items-baseline gap-2">
          <h2 id="sec1-h" className="text-xl font-semibold">Section I — Computing Core</h2>
          <span className="text-sm text-muted-foreground">Common to every candidate · 75% of Part A · 10% each</span>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sectionI.map((c) => (
            <li key={c.courseId}>
              <Link href={`/courses/${c.courseId}`} className="grid min-h-11 cursor-pointer gap-1 rounded-lg border border-border bg-card p-4 transition-colors hover:bg-accent active:bg-accent">
                <span className="flex items-center gap-2 font-semibold">
                  <BookOpen className="size-4" aria-hidden /> {c.courseId} · {c.nsctTitle}
                </span>
                <span className="text-sm text-muted-foreground">{c.vuCode} {c.vuTitle}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {c.counts.chapters} chapters · {c.counts.notes} notes · {c.counts.mcqsWithAnswer} verified questions
                  {!c.hasHandout ? ' · no handout (notes only)' : ''}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="sec2-h">
        <div className="mb-3 flex flex-wrap items-baseline gap-2">
          <h2 id="sec2-h" className="text-xl font-semibold">Section II — your Domain Core</h2>
          <span className="text-sm text-muted-foreground">25% of Part A · pick your programme on the Syllabus page</span>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sectionII.map((c) => (
            <li key={c.courseId}>
              <Link href={`/courses/${c.courseId}`} className="grid min-h-11 cursor-pointer gap-1 rounded-lg border border-border bg-card p-4 transition-colors hover:bg-accent active:bg-accent">
                <span className="font-semibold">{c.courseId} · {c.nsctTitle}</span>
                <span className="text-sm text-muted-foreground">{c.programme}{c.vuCode ? ` · ${c.vuCode} ${c.vuTitle}` : ''}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {c.counts.chapters} chapters · {c.counts.notes} notes · {c.counts.mcqsWithAnswer} verified questions
                  {hasStarterPractice(c.courseId) ? ' · starter practice available' : ''}
                  {!c.hasHandout ? ' · no handout' : ''}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-3 rounded-lg border border-border bg-card p-5 sm:grid-cols-3" aria-label="Exam at a glance">
        <div>
          <h3 className="flex items-center gap-2 font-semibold"><ListChecks className="size-4" /> Cognitive mix</h3>
          <p className="mt-1 text-sm text-muted-foreground">Understand 25% · Apply 30% · Analyze 25% · Evaluate 20%</p>
        </div>
        <div>
          <h3 className="font-semibold">Graduate attributes</h3>
          <p className="mt-1 text-sm text-muted-foreground">GA2 40% · GA3 25% · GA4 17% · GA5 18%</p>
        </div>
        <div>
          <h3 className="flex items-center gap-2 font-semibold"><FileWarning className="size-4" /> Languages</h3>
          <p className="mt-1 text-sm text-muted-foreground">C · C++ · Java · Python · SQL — assumptions are stated on the Syllabus page.</p>
        </div>
      </section>
    </main>
  );
}
