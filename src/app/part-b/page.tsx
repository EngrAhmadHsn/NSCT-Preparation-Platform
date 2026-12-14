import { getFramework, getPartBText } from '@/lib/content/server';
import { PartBSimulator } from '@/components/partb/partb-simulator';

export const dynamic = 'force-static';

export default function PartBPage() {
  const framework = getFramework();
  return (
    <main id="main" tabIndex={-1} className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 outline-none">
      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Part B — prompt-writing simulator</h1>
        <p className="max-w-3xl text-muted-foreground">
          Thirty minutes, 300–600 words, 100 marks. Your prompt is judged by the framework’s own judge prompt on your API key,
          then marks, band and GA attainment are recomputed locally — model arithmetic is never trusted.
        </p>
      </div>
      <PartBSimulator
        framework={framework}
        scenario={getPartBText('scenario.md')}
        task={getPartBText('task.md')}
        rubric={getPartBText('rubric.md')}
        judgeTemplate={getPartBText('judge-prompt.md')}
      />
    </main>
  );
}
