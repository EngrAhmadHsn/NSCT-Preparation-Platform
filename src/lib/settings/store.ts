'use client';

import { useSyncExternalStore } from 'react';
import { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY, type Settings } from './types';

const listeners = new Set<() => void>();
let cached: Settings | null = null;

function parse(raw: string | null): Settings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      provider: parsed.provider ?? DEFAULT_SETTINGS.provider,
      models: parsed.models ?? {},
      keys: parsed.keys ?? {},
      prices: parsed.prices ?? {},
      examProfile: {
        programme: parsed.examProfile?.programme ?? '',
        courseIds: parsed.examProfile?.courseIds ?? [],
      },
      ui: {
        theme: parsed.ui?.theme ?? DEFAULT_SETTINGS.ui.theme,
        reduceMotion: parsed.ui?.reduceMotion ?? false,
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function getSnapshot(): Settings {
  if (cached) return cached;
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  cached = parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY));
  return cached;
}

function getServerSnapshot(): Settings {
  return DEFAULT_SETTINGS;
}

function handleStorage(event: StorageEvent): void {
  if (event.key !== null && event.key !== SETTINGS_STORAGE_KEY) return;
  cached = null;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  if (listeners.size === 0) window.addEventListener('storage', handleStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('storage', handleStorage);
  };
}

/** Reads settings from localStorage without mirroring them into React state. */
export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function readSettings(): Settings {
  return getSnapshot();
}

export function updateSettings(patch: Partial<Settings> | ((previous: Settings) => Settings)): Settings {
  const previous = getSnapshot();
  if (typeof window === 'undefined') return previous;
  const next = typeof patch === 'function' ? patch(previous) : { ...previous, ...patch };
  cached = next;
  window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
  listeners.forEach((listener) => listener());
  return next;
}

export function clearSettings(): void {
  cached = DEFAULT_SETTINGS;
  if (typeof window !== 'undefined') window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
  listeners.forEach((listener) => listener());
}
