'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Menu, SlidersHorizontal, X } from 'lucide-react';
import { AuthButton } from './AuthButton';

const NAV = [
  { href: '/', label: 'Courses' },
  { href: '/syllabus', label: 'Syllabus' },
  { href: '/review', label: 'Review' },
  { href: '/mock', label: 'Mock exam' },
  { href: '/leaderboard', label: 'Leaderboard' },
  { href: '/part-b', label: 'Part B' },
  { href: '/settings', label: 'Settings & data' },
] as const;

export function AppHeader({ programmes }: { programmes: string[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);

  return (
    <header className="atlas-header" onKeyDown={event => {
      if (open && event.key === 'Escape') { setOpen(false); menu.current?.focus(); }
    }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <div className="site-width header-inner">
        <Link href="/" className="atlas-brand" aria-label="NSCT Prep 2027 home" onClick={() => setOpen(false)}>
          <span className="brand-mark"><BookOpen aria-hidden="true" /></span>
          <span>NSCT Prep</span><span className="brand-edition">2027</span>
        </Link>
        <button ref={menu} type="button" className="menu-trigger" aria-label="Menu" aria-expanded={open} aria-controls="primary-nav" onClick={() => setOpen(!open)}>
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />} <span>Menu</span>
        </button>
        <nav id="primary-nav" aria-label="Primary" className="atlas-nav" data-open={open}>
          {NAV.map(item => {
            const active = item.href === '/' ? pathname === '/' || pathname.startsWith('/courses/') : pathname.replace(/\/$/, '') === item.href;
            return <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined} className={item.href === '/settings' ? 'nav-settings' : undefined} onClick={() => setOpen(false)}>
              {item.href === '/settings' && <SlidersHorizontal aria-hidden="true" />}{item.label}
            </Link>;
          })}
        </nav>
        <div className="shrink-0"><AuthButton programmes={programmes} /></div>
      </div>
    </header>
  );
}
