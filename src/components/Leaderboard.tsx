'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import * as Tabs from '@radix-ui/react-tabs';
import { useLiveQuery } from 'dexie-react-hooks';
import { Button } from '@/components/ui/button';
import { db } from '@/lib/db/database';
import { isMockAttempt } from '@/lib/db/evidence';
import { fetchLeaderboard, hasCloudConfig, type LeaderboardEntry } from '@/lib/supabase';

const modes = { mini_20: 'Mini-Mock', full: 'Full Mock' } as const;
const options = ['mini_20', 'full'] as const;
type Mode = LeaderboardEntry['mode'];
type Scores = 'loading' | 'offline' | 'error' | { entries: LeaderboardEntry[]; asOf: number };

// Scope live data to one mounted filter. Neither the export nor persistent storage holds public profiles.
function scoreStore(mode: Mode, programme: string | null) {
  let snapshot: Scores = 'loading';
  let pending: Promise<LeaderboardEntry[]> | undefined;
  const listeners = new Set<() => void>();

  function publish(next: Scores) {
    snapshot = next;
    listeners.forEach(notify => notify());
  }

  function refresh() {
    if (!navigator.onLine) {
      pending = undefined;
      publish('offline');
      return;
    }
    if (pending) return;
    publish('loading');
    const request = fetchLeaderboard(mode, programme);
    pending = request;
    function finish(next: Scores) {
      if (pending !== request) return;
      pending = undefined;
      publish(next);
    }
    void request.then(entries => finish({ entries, asOf: Date.now() }), () => finish('error'));
  }

  function subscribe(notify: () => void) {
    listeners.add(notify);
    if (listeners.size === 1) {
      window.addEventListener('online', refresh);
      window.addEventListener('offline', refresh);
      refresh();
    }
    return () => {
      listeners.delete(notify);
      if (!listeners.size) {
        window.removeEventListener('online', refresh);
        window.removeEventListener('offline', refresh);
      }
    };
  }

  return { subscribe, getSnapshot: () => snapshot, refresh };
}

const relativeTime = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

function relativeDate(iso: string, asOf: number) {
  const minutes = Math.floor((asOf - Date.parse(iso)) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return relativeTime.format(-minutes, 'minute');
  if (minutes < 1440) return relativeTime.format(-Math.floor(minutes / 60), 'hour');
  return relativeTime.format(-Math.floor(minutes / 1440), 'day');
}

function Rankings({ mode, programme }: { mode: Mode; programme: string | null }) {
  const store = useMemo(() => scoreStore(mode, programme), [mode, programme]);
  const scores = useSyncExternalStore(store.subscribe, store.getSnapshot, () => 'loading' as const);

  if (scores === 'loading') return <p role="status">Loading public scores…</p>;
  if (scores === 'offline' || scores === 'error') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted p-4">
        <p role="status">{scores === 'offline' ? 'You’re offline. Reconnect to see public scores.' : 'Couldn’t load public scores. Check your connection and try again.'}</p>
        <Button type="button" variant="outline" onClick={store.refresh}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3 text-sm text-muted-foreground">
        <p role="status">{scores.entries.length ? `${scores.entries.length} public ${scores.entries.length === 1 ? 'score' : 'scores'}` : `No public ${modes[mode]} scores yet${programme ? ` for ${programme}` : ''}.`}</p>
        <Button type="button" variant="link" className="px-0" onClick={store.refresh}>Refresh scores</Button>
      </div>
      {scores.entries.length > 0 && (
        <ol aria-label={`${modes[mode]} rankings`} className="divide-y divide-border rounded-lg border border-border bg-card wrap-anywhere">
          {scores.entries.map((entry, index) => (
            <li key={entry.user_id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 gap-y-1 px-3 py-4 first:rounded-t-lg first:bg-[var(--sky)] last:rounded-b-lg sm:grid-cols-[auto_1fr_1fr_auto] sm:items-center sm:gap-x-5 sm:px-5">
              <span className="min-w-7 text-center font-semibold text-primary tabular-nums"><span className="sr-only">Rank </span>{index + 1}</span>
              <div>
                <p className="font-semibold"><bdi>{entry.display_name}</bdi></p>
                {entry.roll_no && <p className="text-sm text-muted-foreground">Roll no. <bdi>{entry.roll_no}</bdi></p>}
                <p className="text-sm text-muted-foreground">{entry.programme}</p>
              </div>
              <div className="col-span-2 col-start-2 row-start-2 text-sm text-muted-foreground sm:col-span-1 sm:col-start-3 sm:row-start-1">
                <p>{entry.source === 'ai' ? 'AI blueprint' : 'Verified bank'} · <time dateTime={entry.achieved_at} title={new Date(entry.achieved_at).toLocaleString()}>{relativeDate(entry.achieved_at, scores.asOf)}</time></p>
                {entry.fallback_questions > 0 && <p>{entry.fallback_questions} Computing Core fallback {entry.fallback_questions === 1 ? 'question' : 'questions'}</p>}
              </div>
              <p className="col-start-3 row-start-1 text-right font-semibold tabular-nums sm:col-start-4 sm:min-w-20">
                {entry.score}/{entry.total} <span className="block text-sm text-muted-foreground">{entry.percentage}%</span>
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function Leaderboard({ programmes }: { programmes: string[] }) {
  const [programme, setProgramme] = useState('');

  if (!hasCloudConfig) {
    return <p className="rounded-lg bg-muted p-4" role="status">Public scores aren’t configured on this site. You can still view your device history below.</p>;
  }

  return (
    <Tabs.Root defaultValue="mini_20" className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Tabs.List aria-label="Mock mode" className="grid w-full grid-cols-2 gap-1 rounded-lg bg-muted p-1 sm:w-auto">
          {options.map(mode => (
            <Tabs.Trigger key={mode} value={mode} className="min-h-11 rounded-md px-4 text-sm font-semibold hover:bg-accent data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              {modes[mode]}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <label className="grid w-full min-w-0 gap-1 text-sm font-medium sm:w-auto">
          Programme
          <select className="min-h-11 w-full rounded-md border border-input bg-card px-2 font-normal" value={programme} onChange={event => setProgramme(event.target.value)}>
            <option value="">All programmes</option>
            {programmes.map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
      </div>
      {options.map(mode => (
        <Tabs.Content key={mode} value={mode}>
          <Rankings mode={mode} programme={programme || null} />
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}

export function MockHistory() {
  const attempts = useLiveQuery(
    () => db.quizAttempts.toCollection().filter(isMockAttempt).toArray()
      .then(rows => rows.sort((a, b) => b.finishedAt.localeCompare(a.finishedAt)))
      .catch(() => 'unavailable' as const),
    [],
  );

  if (attempts === undefined) return <p role="status">Loading this device’s mock history…</p>;
  if (attempts === 'unavailable') return <p role="alert">Couldn’t read this device’s history. Allow site storage and reload the page.</p>;
  if (!attempts.length) return <p>No completed mocks on this device yet. <Link href="/mock/" className="text-link">Start a mock</Link></p>;

  return (
    <ol id="mock-history-h" className="grid gap-3" aria-label="Completed mocks on this device">
      {attempts.map((attempt, index) => (
        <li key={attempt.clientAttemptId ?? attempt.id ?? index} className="grid gap-2 rounded-lg border border-border bg-card p-4 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="min-w-0">
            <h3 className="font-semibold">{modes[attempt.mockMode ?? 'full']} · {attempt.programme ?? 'Programme not recorded'}</h3>
            <p className="text-sm text-muted-foreground"><time dateTime={attempt.finishedAt}>{attempt.finishedAt.slice(0, 16).replace('T', ' ')} UTC</time> · {attempt.source === 'ai' ? 'AI blueprint' : 'Verified bank'}</p>
            {attempt.composition?.fallbackQuestions ? <p className="text-sm text-muted-foreground">{attempt.composition.fallbackQuestions} Computing Core fallback questions</p> : null}
          </div>
          <p className="whitespace-nowrap text-lg font-semibold tabular-nums">{attempt.correct}/{attempt.total} <span className="text-sm text-muted-foreground">({Math.round(attempt.correct / attempt.total * 100)}%)</span></p>
        </li>
      ))}
    </ol>
  );
}
