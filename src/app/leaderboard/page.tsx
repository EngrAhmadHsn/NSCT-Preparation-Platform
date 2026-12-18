import { Leaderboard, MockHistory } from '@/components/Leaderboard';
import { getFramework } from '@/lib/content/server';

export default function LeaderboardPage() {
  const programmes = getFramework().sectionII.programmes.map(({ name }) => name);

  return (
    <main id="main" tabIndex={-1} className="study-page study-page--narrow">
      <header className="study-intro">
        <h1>Leaderboard</h1>
        <p>Compare each candidate’s best public score per mock mode. Scores are self-reported, not official NSCT results.</p>
        <a className="text-link" href="#device-history">View mock history on this device</a>
      </header>
      <Leaderboard programmes={programmes} />
      <section id="device-history" aria-labelledby="history-heading" className="grid gap-3 border-t border-border pt-5">
        <h2 id="history-heading">Mock history on this device</h2>
        <p className="text-sm text-muted-foreground">All completed mocks saved in this browser, including attempts that aren’t on the leaderboard.</p>
        <MockHistory />
      </section>
    </main>
  );
}
