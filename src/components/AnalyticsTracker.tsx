'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { trackEvent } from '@/lib/supabase';

export function AnalyticsTracker() {
  const pathname = usePathname();
  const lastPage = useRef<string | null>(null);
  useEffect(() => {
    if (lastPage.current === pathname) return;
    lastPage.current = pathname;
    void trackEvent('page_view');
  }, [pathname]);
  return null;
}
