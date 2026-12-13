'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { KeyRound } from 'lucide-react';
import { ByokDialog } from '@/components/settings/byok-dialog';
import { UsageMeter } from '@/components/settings/usage-meter';
import { Badge } from '@/components/ui/badge';
import { PROVIDERS } from '@/lib/ai/providers';
import { useSettings } from '@/lib/settings/store';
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
  const ready = Boolean(settings.keys[settings.provider]) && Boolean(settings.models[settings.provider]);

  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="rounded-md bg-primary px-2 py-1 text-xs text-primary-foreground">NSCT</span>
          Prep 2027
        </Link>

        <nav aria-label="Primary" className="order-3 flex w-full flex-wrap gap-1 lg:order-none lg:w-auto">
          {NAV.map((item) => {
            const active = item.href === '/' ? pathname === '/' || pathname.startsWith('/courses') : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'rounded-md px-3 py-1.5 text-sm font-medium hover:bg-accent',
                  active && 'bg-accent text-foreground underline underline-offset-4',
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
              {PROVIDERS[settings.provider].label} · {settings.models[settings.provider]}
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
