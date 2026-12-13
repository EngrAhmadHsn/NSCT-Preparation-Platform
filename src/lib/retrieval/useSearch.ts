'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchChunks } from '@/lib/content/client';
import type { Chunk } from '@/lib/content/types';
import type { CitedChunk, WorkerRequest, WorkerResponse } from './types';
import { applyTokenBudget } from './types';

export type SearchStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface CourseSearch {
  status: SearchStatus;
  error: string | null;
  searchCount: number;
  ensureIndex: () => Promise<void>;
  search: (query: string, opts?: { sourceRef?: string; tokenBudget?: number; limit?: number }) => Promise<CitedChunk[]>;
  fallbackSearch: (query: string, opts?: { sourceRef?: string; tokenBudget?: number; limit?: number }) => Promise<CitedChunk[]>;
}

export function useCourseSearch(courseId: string): CourseSearch {
  const workerRef = useRef<Worker | null>(null);
  const pendingRef = useRef(new Map<number, (results: CitedChunk[]) => void>());
  const nextIdRef = useRef(1);
  const chunksRef = useRef<Chunk[]>([]);
  const readyCourseRef = useRef<string | null>(null);
  const [status, setStatus] = useState<SearchStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [searchCount, setSearchCount] = useState(0);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
      readyCourseRef.current = null;
    };
  }, [courseId]);

  const ensureIndex = useCallback(async (): Promise<void> => {
    if (readyCourseRef.current === courseId && workerRef.current) return;
    setStatus('loading');
    setError(null);
    try {
      const chunks = await fetchChunks(courseId);
      chunksRef.current = chunks;
      if (!workerRef.current) {
        const worker = new Worker(new URL('./search.worker.ts', import.meta.url), { type: 'module' });
        worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
          const data = event.data;
          if (data.type === 'result') {
            const resolve = pendingRef.current.get(data.id);
            if (resolve) {
              pendingRef.current.delete(data.id);
              resolve(data.results);
            }
          } else if (data.type === 'error') {
            setError(data.message);
            setStatus('error');
          } else if (data.type === 'ready') {
            readyCourseRef.current = data.courseId;
            setStatus('ready');
          }
        };
        worker.onerror = () => {
          setError('Search worker failed to start.');
          setStatus('error');
        };
        workerRef.current = worker;
      }
      const msg: WorkerRequest = { type: 'init', courseId, chunks };
      workerRef.current.postMessage(msg);
      await new Promise<void>((resolve, reject) => {
        const started = Date.now();
        const tick = () => {
          if (readyCourseRef.current === courseId) resolve();
          else if (Date.now() - started > 30000) reject(new Error('Search index timed out.'));
          else setTimeout(tick, 60);
        };
        tick();
      });
      setStatus('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build the search index.');
      setStatus('error');
      throw err instanceof Error ? err : new Error('Search index failed.');
    }
  }, [courseId]);

  const search = useCallback(
    async (query: string, opts?: { sourceRef?: string; tokenBudget?: number; limit?: number }): Promise<CitedChunk[]> => {
      const worker = workerRef.current;
      if (!worker || readyCourseRef.current !== courseId) return [];
      const id = nextIdRef.current++;
      setSearchCount((n) => n + 1);
      return new Promise<CitedChunk[]>((resolve) => {
        pendingRef.current.set(id, resolve);
        const msg: WorkerRequest = {
          type: 'search',
          id,
          query,
          sourceRef: opts?.sourceRef,
          tokenBudget: opts?.tokenBudget ?? 6000,
          limit: opts?.limit ?? 6,
        };
        worker.postMessage(msg);
        setTimeout(() => {
          if (pendingRef.current.delete(id)) resolve([]);
        }, 15000);
      });
    },
    [courseId],
  );

  const fallbackSearch = useCallback(
    async (query: string, opts?: { sourceRef?: string; tokenBudget?: number; limit?: number }): Promise<CitedChunk[]> => {
      if (chunksRef.current.length === 0) chunksRef.current = await fetchChunks(courseId);
      const MiniSearch = (await import('minisearch')).default;
      const ms = new MiniSearch<Chunk>({
        fields: ['text', 'heading', 'sourceRef'],
        storeFields: ['id'],
        searchOptions: { boost: { heading: 2 }, prefix: true, fuzzy: 0.15 },
      });
      ms.addAll(chunksRef.current);
      const byId = new Map(chunksRef.current.map((c) => [c.id, c]));
      let results: CitedChunk[] = ms
        .search(query)
        .slice(0, 30)
        .map((h) => ({ chunk: byId.get(String(h.id)) as Chunk, score: h.score }))
        .filter((r) => r.chunk);
      if (opts?.sourceRef) results = results.filter((r) => r.chunk.sourceRef === opts.sourceRef);
      setSearchCount((n) => n + 1);
      return applyTokenBudget(results, opts?.tokenBudget ?? 6000).slice(0, opts?.limit ?? 6);
    },
    [courseId],
  );

  return { status, error, searchCount, ensureIndex, search, fallbackSearch };
}
