import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { getCourseIndex, getManifest } from '@/lib/content/server';
import { CourseSelectionProvider } from '@/components/course/course-selection';
import { Reader } from '@/components/course/reader';
import { TutorPanel } from '@/components/course/tutor-panel';
import { PracticePanel } from '@/components/quiz/practice-panel';
import { hasStarterPractice } from '@/lib/quiz/starter';
import { ExternalLink } from 'lucide-react';

export const dynamicParams = false;

export function generateStaticParams(): Array<{ courseId: string }> {
  return getManifest().courses.map((c) => ({ courseId: c.courseId }));
}

export async function generateMetadata({ params }: { params: Promise<{ courseId: string }> }): Promise<Metadata> {
  const { courseId } = await params;
  try {
    const course = getCourseIndex(courseId);
    return { title: `${course.courseId} ${course.nsctTitle}`, description: `${course.nsctTitle} (${course.vuCode}) — chapters, notes, tutor and practice for NSCT 2027.` };
  } catch {
    return { title: 'Course' };
  }
}

export default async function CoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  let course;
  try {
    course = getCourseIndex(courseId);
  } catch {
    notFound();
  }

  return (
    <main id="main" tabIndex={-1} className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 outline-none">
      <div className="grid gap-2">
        <p className="text-sm text-muted-foreground">
          <Link href="/" className="text-primary underline-offset-4 hover:underline">All courses</Link> · Section {course.section} · {course.programme}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">{course.courseId} — {course.nsctTitle}</h1>
        <p className="text-muted-foreground">
          VU {course.vuCode} {course.vuTitle} · Appendix {course.appendix} · {course.creditHours} credit hours
          {course.prerequisites && course.prerequisites !== 'None' ? ` · Prerequisites: ${course.prerequisites}` : ''}
        </p>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{course.counts.chapters} chapters</Badge>
          <Badge variant="secondary">{course.counts.notes} notes</Badge>
          <Badge variant="secondary">{course.counts.mcqsWithAnswer} verified questions</Badge>
          {hasStarterPractice(courseId) ? <a className="text-sm text-primary underline" href="#course-practice">Starter practice · no key needed</a> : null}
          <Badge variant="outline">{course.counts.chunks.toLocaleString()} searchable passages</Badge>
          {course.handout ? <Badge variant="outline">Handout: {course.handout.pages} pages</Badge> : <Badge variant="warning">No handout — notes + supplements</Badge>}
        </div>
      </div>

      <nav aria-label="On this course page" className="sticky top-[57px] z-30 -mx-4 overflow-x-auto border-y border-border bg-background/95 px-4 py-1 backdrop-blur lg:top-[53px]">
        <ul className="flex gap-1">
          {[
            { href: '#course-outcomes', label: 'Outcomes' },
            { href: '#course-read', label: 'Read' },
            { href: '#course-tutor', label: 'Tutor' },
            { href: '#course-practice', label: 'Practice' },
            ...(course.supplements.length > 0 ? [{ href: '#course-supplements', label: 'Supplements' }] : []),
          ].map((item) => (
            <li key={item.href} className="shrink-0">
              <a href={item.href} className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium hover:bg-accent">
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <section id="course-outcomes" className="grid scroll-mt-32 gap-3 rounded-lg border border-border bg-card p-5" aria-labelledby="outcome-h">
        <h2 id="outcome-h" className="font-semibold">Course outcomes & outline</h2>
        <ul className="grid gap-1.5">
          {course.clos.map((clo) => (
            <li key={clo.id} className="text-sm"><strong>{clo.id}:</strong> {clo.text}</li>
          ))}
        </ul>
        <p className="max-w-[68ch] text-sm leading-relaxed text-muted-foreground">{course.outline}</p>
        <div className="flex flex-wrap gap-1.5">
          {course.outlineTopics.map((t) => <Badge key={t} variant="outline">{t}</Badge>)}
        </div>
      </section>

      <CourseSelectionProvider key={course.courseId}>
        <div id="course-read" className="scroll-mt-32">
          <Reader course={course} />
        </div>
        <div id="course-tutor" className="scroll-mt-32">
          <TutorPanel course={course} scopeLabel={`${course.courseId} ${course.nsctTitle}`} />
        </div>
        <div id="course-practice" className="scroll-mt-32">
          <PracticePanel courseId={courseId} courseName={course.nsctTitle} section={course.section} hasStarter={hasStarterPractice(courseId)} hasBank={course.counts.mcqsWithAnswer > 0} chapters={course.chapters.map(({ n, file }) => ({ n, file }))} />
        </div>
      </CourseSelectionProvider>

      {course.supplements.length > 0 ? (
        <section id="course-supplements" aria-labelledby="supp-h" className="grid scroll-mt-32 gap-2">
          <h2 id="supp-h" className="font-semibold">Supplements ({course.supplements.length}) — past papers, quizzes, short notes</h2>
          <p className="text-sm text-muted-foreground">Original files in the course repository. PDFs open here via the reader above; Word files download.</p>
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {course.supplements.slice(0, 40).map((s) => (
              <li key={s.file}>
                <a href={s.url} target="_blank" rel="noreferrer" aria-label={`${s.file.split('/').pop()} (opens in a new tab)`} className="flex min-h-11 items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm hover:bg-accent">
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{s.file.split('/').pop()}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{s.term} · {s.category}</span>
                </a>
              </li>
            ))}
          </ul>
          {course.supplements.length > 40 ? <p className="text-xs text-muted-foreground">Showing 40 of {course.supplements.length}. Full list lives in the repository folder.</p> : null}
        </section>
      ) : null}
    </main>
  );
}
