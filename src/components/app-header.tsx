'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { KeyRound } from 'lucide-react';
import { ByokDialog } from '@/components/settings/byok-dialog';
import { UsageMeter } from '@/components/settings/usage-meter';
import { Badge } from '@/components/ui/badge';
import { hasByok, useSettings } from '@/lib/settings/store';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/', label: 'Courses' },
  { href: '/syllabus', label: 'Syllabus' },
  { href: '/review', label: 'Review' },
  { href: '/mock', label: 'Mock exam' },
  { href: '/part-b', label: 'Part B' },
  { href: '/settings', label: 'Settings & data' },
] as const;

export function AppHeader() {
  const settings = useSettings();
  const pathname = usePathname();
  const ready = hasByok(settings.byok);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2">
        <Link href="/" className="flex min-h-11 items-center gap-2 font-semibold" aria-label="NSCT Prep 2027 home">
          <span className="rounded-md bg-primary px-2 py-1 text-xs text-primary-foreground">NSCT</span>
          Prep 2027
        </Link>

        <nav aria-label="Primary" className="order-3 -mb-1 flex w-full gap-1 overflow-x-auto pb-1 lg:order-none lg:mb-0 lg:w-auto lg:overflow-visible lg:pb-0">
          {NAV.map((item) => {
            const active = item.href === '/' ? pathname === '/' || pathname.startsWith('/courses') : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-md px-3 text-sm font-medium hover:bg-accent',
                  active && 'bg-accent font-semibold text-foreground underline underline-offset-4',
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-3">
          <UsageMeter />
          {ready ? (
            <Badge variant="secondary">
              {settings.byok.label || 'Custom'} · {settings.byok.model}
            </Badge>
          ) : (
            <Badge variant="warning">
              <KeyRound className="size-3" />
              No API key yet
            </Badge>
          )}
          <ByokDialog />
        </div>
      </div>
    </header>
  );
}
