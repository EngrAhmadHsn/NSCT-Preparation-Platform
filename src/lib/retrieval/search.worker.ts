import MiniSearch from 'minisearch';
import type { Chunk } from '@/lib/content/types';
import { applyTokenBudget, type CitedChunk, type WorkerRequest, type WorkerResponse } from './types';

let index: MiniSearch<Chunk> | null = null;
const chunksById = new Map<string, Chunk>();

function post(msg: WorkerResponse): void {
  postMessage(msg);
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const data = event.data;
  try {
    if (data.type === 'init') {
      chunksById.clear();
      for (const c of data.chunks) chunksById.set(c.id, c);
      index = new MiniSearch<Chunk>({
        fields: ['text', 'heading', 'sourceRef'],
        storeFields: ['id'],
        searchOptions: { boost: { heading: 2, text: 1 }, prefix: true, fuzzy: 0.15 },
      });
      index.addAll(data.chunks);
      post({ type: 'ready', courseId: data.courseId });
      return;
    }
    if (data.type === 'search') {
      if (!index) {
        post({ type: 'result', id: data.id, results: [] });
        return;
      }
      const raw = index.search(data.query).slice(0, Math.max(data.limit * 3, data.limit));
      let results: CitedChunk[] = raw
        .map((hit) => ({ chunk: chunksById.get(String(hit.id)), score: hit.score }))
        .filter((r): r is CitedChunk => Boolean(r.chunk));
      if (data.sourceRef) results = results.filter((r) => r.chunk.sourceRef === data.sourceRef);
      results = applyTokenBudget(results, data.tokenBudget).slice(0, data.limit);
      post({ type: 'result', id: data.id, results });
    }
  } catch (error) {
    post({ type: 'error', message: error instanceof Error ? error.message : 'Search worker failed.' });
  }
};
