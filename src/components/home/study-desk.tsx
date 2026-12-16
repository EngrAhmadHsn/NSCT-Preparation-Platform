'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Bookmark, BookMarked, Feather, Timer, Waypoints } from 'lucide-react';
import { useDueReviewCount } from '@/lib/db/queries';
import { useSettings } from '@/lib/settings/store';

export function StudyDesk({ starterId }: { starterId?: string }) {
  const { examProfile } = useSettings();
  const due = useDueReviewCount(null);

  return (
    <aside className="desk" aria-labelledby="desk-h">
      <div className="desk-heading"><h2 id="desk-h">Study desk</h2><Bookmark aria-hidden="true" /></div>
      <ul className="desk-actions">
        {starterId && <li><Link href={`/courses/${starterId}#course-practice`}><Waypoints aria-hidden="true" /><span><strong>Starter practice</strong><small>Six questions · No key needed</small></span><ArrowUpRight aria-hidden="true" /></Link></li>}
        <li><Link href="/review"><BookMarked aria-hidden="true" /><span><strong>Review deck</strong><small>{due > 0 ? `${due} due today` : 'Nothing due today'}</small></span><ArrowUpRight aria-hidden="true" /></Link></li>
        <li><Link href="/mock"><Timer aria-hidden="true" /><span><strong>Part A mock</strong><small>Timed multiple choice · 2 hours</small></span><ArrowUpRight aria-hidden="true" /></Link></li>
        <li><Link href="/part-b"><Feather aria-hidden="true" /><span><strong>Part B writing</strong><small>One prompt · 30 minutes</small></span><ArrowUpRight aria-hidden="true" /></Link></li>
      </ul>
      <div className="desk-programme">
        <h3>{examProfile.programme || 'Your programme'}</h3>
        <p>{examProfile.programme ? 'Your mock uses these Domain Core courses.' : 'Choose the three Domain Core courses for your mock by selecting your programme.'}</p>
        {examProfile.programme && <p>{examProfile.courseIds.join(' · ')}</p>}
        <Link className="text-link" href="/settings#exam-profile-h">{examProfile.programme ? 'Change programme' : 'Choose programme'} <ArrowRight aria-hidden="true" /></Link>
      </div>
    </aside>
  );
}
