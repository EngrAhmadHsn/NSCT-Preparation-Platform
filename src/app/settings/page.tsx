import { getFramework } from '@/lib/content/server';
import { SettingsPanel } from '@/components/settings/settings-panel';

export const dynamic = 'force-static';

export default function SettingsPage() {
  const framework = getFramework();
  return (
    <main id="main" tabIndex={-1} className="study-page study-page--narrow">
      <header className="study-intro">
        <h1>Settings &amp; data</h1>
        <p>Choose your programme, adjust the reading view, or back up your progress. These settings apply to this browser.</p>
      </header>
      <SettingsPanel programmes={framework.sectionII.programmes} />
    </main>
  );
}
