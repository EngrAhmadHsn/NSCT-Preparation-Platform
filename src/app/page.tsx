import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowRight, BookOpen, Layers3, ListChecks } from 'lucide-react';
import { CourseLibrary } from '@/components/home/course-library';
import { StudyDesk } from '@/components/home/study-desk';
import { getFramework, getManifest } from '@/lib/content/server';
import { hasStarterPractice } from '@/lib/quiz/starter';
import terrace from './study-terrace.webp';

export const dynamic = 'force-static';

export default function HomePage() {
  const manifest = getManifest();
  const framework = getFramework();
  const programmes = framework.sectionII.programmes;
  const courses = manifest.courses.map(({ courseId, nsctTitle, section, programme, vuCode, vuTitle, counts, hasHandout }) => ({
    id: courseId, title: nsctTitle, section, programme, vuCode, vuTitle, hasHandout,
    chapters: counts.chapters, notes: counts.notes, questions: counts.mcqsWithAnswer, starter: hasStarterPractice(courseId),
  }));

  return (
    <main id="main" tabIndex={-1} className="home-page site-width outline-none">
      <section className="atlas-cover" aria-labelledby="atlas-title">
        <div className="cover-copy">
          <h1 id="atlas-title">The NSCT<br /><em>study atlas.</em></h1>
          <p>Read a chapter, practise past papers, or sit a timed mock for the 2027 National Skill Competency Test.</p>
          <div className="cover-actions">
            <a className="cover-primary" href="#course-library">Browse courses <ArrowDown aria-hidden="true" /></a>
            <Link className="cover-secondary" href="/syllabus">Exam blueprint <ArrowRight aria-hidden="true" /></Link>
          </div>
        </div>
        <figure className="cover-art">
          <Image src={terrace} alt="An open notebook on a sunlit terrace overlooking the Margalla foothills, painted in strokes of blue, violet and gold." preload sizes="(max-width: 47.99rem) 100vw, (max-width: 84rem) 52vw, 660px" />
          <figcaption><span className="pigment-sample" aria-hidden="true"><i /><i /><i /></span> Margalla foothills</figcaption>
        </figure>
      </section>

      <ul className="atlas-facts" aria-label="Inside the atlas">
        <li><BookOpen aria-hidden="true" /><span><strong>{manifest.courseCount}</strong> courses</span></li>
        <li><Layers3 aria-hidden="true" /><span><strong>{programmes.length}</strong> programmes</span></li>
        <li><ListChecks aria-hidden="true" /><span><strong>{manifest.totals.mcqsWithAnswer.toLocaleString('en-US')}</strong> verified questions</span></li>
      </ul>

      <div className="atlas-index" id="course-library" tabIndex={-1}>
        <CourseLibrary courses={courses} />
        <StudyDesk starterId={courses.find(course => course.starter)?.id} />
      </div>
      <footer className="atlas-footer"><span>NSCT Prep · 2027 edition</span><a className="text-link" href="#atlas-title">Back to the cover <ArrowDown className="rotate-180" aria-hidden="true" /></a></footer>
    </main>
  );
}
