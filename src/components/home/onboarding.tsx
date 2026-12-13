'use client';

import Link from 'next/link';
import { KeyRound, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ByokDialog } from '@/components/settings/byok-dialog';
import { useSettings } from '@/lib/settings/store';
import { useDueReviewCount } from '@/lib/db/queries';

export function Onboarding({ programmeCount }: { programmeCount: number }) {
  const settings = useSettings();
  const due = useDueReviewCount(null);
  const hasKey = Boolean(settings.keys[settings.provider]) && Boolean(settings.models[settings.provider]);
  const hasProgramme = Boolean(settings.examProfile.programme);

  if (hasKey && hasProgramme && due === 0) return null;

  return (
    <section className="grid gap-3 rounded-lg border border-border bg-card p-5" aria-labelledby="start-h">
      <h2 id="start-h" className="font-semibold">Get started in two minutes</h2>
      <ol className="grid gap-2 text-sm">
        <li className="flex flex-wrap items-center gap-2">
          <KeyRound className="size-4" aria-hidden />
          <span><strong>1. Add your own API key.</strong> It stays in this browser; the server only forwards each request.</span>
          {hasKey ? <Badge>Done</Badge> : <ByokDialog triggerLabel="Add key & pick model" />}
        </li>
        <li className="flex flex-wrap items-center gap-2">
          <MapPin className="size-4" aria-hidden />
          <span><strong>2. Pick your Section II programme</strong> ({programmeCount} options) so mock exams weight your 3 papers correctly.</span>
          {hasProgramme ? <Badge>{settings.examProfile.programme}</Badge> : <Link className="text-primary underline-offset-4 hover:underline" href="/settings">Choose programme</Link>}
        </li>
        <li><strong>3. Open a course, read a chapter, ask the tutor.</strong> Quiz mode works even without a key.</li>
      </ol>
      {due > 0 ? (
        <p className="text-sm"><Badge variant="warning">{due} due today</Badge> <Link className="ml-2 text-primary underline-offset-4 hover:underline" href="/review">Review now</Link></p>
      ) : null}
    </section>
  );
}
