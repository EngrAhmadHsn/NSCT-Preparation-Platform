import { getFramework, getManifest } from '@/lib/content/server';
import { MockExam } from '@/components/mock/mock-exam';
import { MockProgrammeGate } from '@/components/mock/mock-gate';

export const dynamic = 'force-static';

export default function MockPage() {
  const framework = getFramework();
  const manifest = getManifest();
  const sectionI = framework.sectionI.courses.map((c) => c.courseId);
  void manifest;

  return (
    <main id="main" tabIndex={-1} className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 outline-none">
      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Mock exam</h1>
        <p className="text-muted-foreground">Timed Part A, built to the blueprint. Pick your programme first if you have not already.</p>
      </div>
      <MockProgrammeGate programmes={framework.sectionII.programmes} />
      <MockExam sectionICourses={sectionI} programmeCourseIds={[]} programmeName={framework.sectionII.programmes[0]?.name ?? ''} />
    </main>
  );
}
