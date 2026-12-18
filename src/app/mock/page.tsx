import { Suspense } from 'react';
import { getFramework } from '@/lib/content/server';
import { MockExam } from '@/components/mock/mock-exam';

export const dynamic = 'force-static';

export default function MockPage() {
  const programmes = getFramework().sectionII.programmes.map(({ name, courseIds }) => ({ name, courseIds }));

  return (
    <main id="main" tabIndex={-1} className="study-page study-page--narrow">
      <header className="study-intro">
        <h1>Mock exam</h1>
        <p>Choose your programme, then sit a timed Part A paper. You can return to an unfinished sitting on this device; the clock keeps running.</p>
        <p className="study-meta">Mini-Mock · 20 minutes / Full Mock · 120 minutes</p>
      </header>
      <Suspense fallback={<p role="status">Checking for an unfinished mock…</p>}><MockExam programmes={programmes} /></Suspense>
    </main>
  );
}
