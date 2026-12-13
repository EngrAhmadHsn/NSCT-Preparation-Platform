import type { Chunk } from '@/lib/content/types';

export interface CitedChunk {
  chunk: Chunk;
  score: number;
}
export interface SearchRequest {
  type: 'search';
  id: number;
  query: string;
  sourceRef?: string;
  tokenBudget: number;
  limit: number;
}
export type WorkerRequest = { type: 'init'; courseId: string; chunks: Chunk[] } | SearchRequest;
export type WorkerResponse =
  | { type: 'ready'; courseId: string }
  | { type: 'result'; id: number; results: CitedChunk[] }
  | { type: 'error'; message: string };

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}
export function applyTokenBudget(results: CitedChunk[], tokenBudget: number): CitedChunk[] {
  const kept: CitedChunk[] = [];
  let used = 0;
  for (const r of results) {
    const cost = estimateTokens(r.chunk.text) + 24;
    if (used + cost > tokenBudget && kept.length > 0) break;
    kept.push(r);
    used += cost;
  }
  return kept;
}
export function buildContext(results: CitedChunk[]): string {
  return results
    .map((r, i) => {
      const loc = r.chunk.page ? `, page ${r.chunk.page}` : '';
      const head = r.chunk.heading ? ` — ${r.chunk.heading}` : '';
      return `[${i + 1}] ${r.chunk.sourceRef}${loc}${head}\n${r.chunk.text}`;
    })
    .join('\n\n---\n\n');
}
