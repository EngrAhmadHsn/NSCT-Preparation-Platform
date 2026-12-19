import type { Chunk, CourseIndex, Mcq } from './types';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** Prefixes a root-absolute app path (e.g. /content/...) with the Pages basePath. */
export function withBase(pathname: string): string {
  if (!pathname.startsWith('/') || !BASE) return pathname;
  if (pathname === BASE || pathname.startsWith(`${BASE}/`)) return pathname;
  return `${BASE}${pathname}`;
}

async function fetchJson<T>(url: string, signal?: AbortSignal, cache: RequestCache = 'default'): Promise<T> {
  const res = await fetch(withBase(url), { signal, cache });
  if (!res.ok) throw new Error(`Failed to load ${url} (${res.status})`);
  return (await res.json()) as T;
}
export function fetchCourseIndex(courseId: string): Promise<CourseIndex> {
  return fetchJson(`/content/courses/${courseId}/index.json`);
}
export function fetchChunks(courseId: string, signal?: AbortSignal): Promise<Chunk[]> {
  return fetchJson(`/content/courses/${courseId}/chunks.json`, signal);
}
export function fetchMcqs(courseId: string, signal?: AbortSignal): Promise<Mcq[]> {
  return fetchJson(`/content/courses/${courseId}/mcqs.json`, signal, 'no-cache');
}
export async function fetchNoteText(pathname: string): Promise<string> {
  const res = await fetch(withBase(pathname));
  if (!res.ok) throw new Error(`Failed to load note (${res.status})`);
  return res.text();
}
export async function fetchText(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url} (${res.status})`);
  return res.text();
}
export type ReviewedMcq = Mcq & { answerIndex: number; answerConfidence: 'reviewed' };

export function isReviewedMcq(item: Mcq): item is ReviewedMcq {
  if (item.answerConfidence !== 'reviewed' || item.answerIndex === null || !Number.isInteger(item.answerIndex) || item.answerIndex < 0 || item.answerIndex > 3) return false;
  if (!Array.isArray(item.options) || item.options.length !== 4 || item.options.some(o => typeof o !== 'string')) return false;
  const choices = item.options.map(o => o.trim().toLowerCase().replace(/\s+/g, ' '));
  const positional = /\b(?:all|none|both) (?:of )?(?:the )?(?:above|below)\b|\b(?:both|either) [a-d] (?:and|or) [a-d]\b/i;
  if (new Set(choices).size !== 4 || choices.some(o => !o || positional.test(o))) return false;
  return typeof item.stem === 'string' && item.stem.trim().length >= 8 && item.stem.trim().length <= 600;
}

export function usableMcqs(mcqs: Mcq[]): ReviewedMcq[] {
  const seen = new Set<string>();
  return mcqs.filter(isReviewedMcq).filter(({ stem }) => {
    const key = stem.trim().toLowerCase().replace(/\s+/g, ' ');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
