import { getFramework } from '@/lib/content/server';
import { SettingsPanel } from '@/components/settings/settings-panel';

export const dynamic = 'force-static';

export default function SettingsPage() {
  const framework = getFramework();
  return (
    <main id="main" tabIndex={-1} className="mx-auto grid w-full max-w-4xl gap-6 px-4 py-8 outline-none">
      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Settings &amp; data</h1>
        <p className="text-muted-foreground">API keys live only in this browser. Backups never contain keys.</p>
      </div>
      <SettingsPanel programmes={framework.sectionII.programmes} />
    </main>
  );
}
