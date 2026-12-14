'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/** Move focus to <main> on navigation so keyboard and screen-reader users land on the new page. */
export function RouteFocus() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const main = document.getElementById('main');
    if (main) {
      main.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    }
  }, [pathname]);

  return null;
}
