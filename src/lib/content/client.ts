import type { Chunk, CourseIndex, Mcq } from './types';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** Prefixes a root-absolute app path (e.g. /content/...) with the Pages basePath. */
export function withBase(pathname: string): string {
  if (!pathname.startsWith('/') || !BASE) return pathname;
  if (pathname === BASE || pathname.startsWith(`${BASE}/`)) return pathname;
  return `${BASE}${pathname}`;
}

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(withBase(url), { signal });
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
  return fetchJson(`/content/courses/${courseId}/mcqs.json`, signal);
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
export function usableMcqs(mcqs: Mcq[]): Mcq[] {
  const seen = new Set<string>();
  return mcqs.filter((m) => {
    if (m.answerIndex === null || m.answerConfidence === 'unknown') return false;
    if (!m.options || m.options.length !== 4 || !Number.isInteger(m.answerIndex) || m.answerIndex < 0 || m.answerIndex > 3) return false;
    const choices = m.options.map(o => o.trim().toLowerCase().replace(/\s+/g, ' '));
    if (new Set(choices).size !== 4 || choices.some(o => !o || /\b(?:all|none|both) (?:of )?(?:the )?(?:above|below)|\b(?:both|either) [a-d] (?:and|or) [a-d]\b/i.test(o))) return false;
    const stem = m.stem.trim();
    if (stem.length < 8 || stem.length > 600) return false;
    const key = stem.toLowerCase().replace(/\s+/g, ' ');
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
