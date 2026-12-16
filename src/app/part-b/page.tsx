import { getFramework, getPartBText } from '@/lib/content/server';
import { PartBSimulator } from '@/components/partb/partb-simulator';

export const dynamic = 'force-static';

export default function PartBPage() {
  const framework = getFramework();
  return (
    <main id="main" tabIndex={-1} className="study-page">
      <header className="study-intro">
        <h1>Part B writing studio</h1>
        <p>Read the scenario, then write one prompt for your technical partner. Write without a key, or use your own AI connection for rubric feedback. Marks and attainment are calculated on this device.</p>
        <p className="study-meta">30 minutes · 300–600 words · 100 marks</p>
        <a className="text-link" href="#draft-h">Go to your draft</a>
      </header>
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
