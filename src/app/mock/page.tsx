import { getFramework } from '@/lib/content/server';
import { MockExam } from '@/components/mock/mock-exam';

export const dynamic = 'force-static';

export default function MockPage() {
  const programmes = getFramework().sectionII.programmes.map(({ name, courseIds }) => ({ name, courseIds }));

  return (
    <main id="main" tabIndex={-1} className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 outline-none">
      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Mock exam</h1>
        <p className="text-muted-foreground">Timed Part A, built to the blueprint. Pick your programme first if you have not already.</p>
      </div>
      <MockExam programmes={programmes} />
    </main>
  );
}
