'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/** Move focus to <main> on navigation so keyboard and screen-reader users land on the new page. */
export function RouteFocus() {
  const pathname = usePathname();
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (window.location.hash) {
      const target = document.getElementById(window.location.hash.slice(1));
      if (target) {
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'start' });
        return;
      }
    }
    const main = document.getElementById('main');
    if (main) {
      main.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    }
  }, [pathname]);

  return null;
}
