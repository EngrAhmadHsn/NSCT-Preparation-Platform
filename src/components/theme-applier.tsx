'use client';
import { useEffect } from 'react';
import { useSettings } from '@/lib/settings/store';

export function ThemeApplier() {
  const settings = useSettings();
  const theme = settings.ui.theme;
  const reduceMotion = settings.ui.reduceMotion;

  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', dark);
      root.classList.toggle('reduce-motion', reduceMotion);
    };
    apply();
    if (theme !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme, reduceMotion]);

  return null;
}
