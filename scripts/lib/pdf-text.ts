import { execFile, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export type ExtractorName = 'pdftotext' | 'unpdf' | 'none';

let extractorCache: ExtractorName | null = null;

export function detectExtractor(): ExtractorName {
  if (extractorCache) return extractorCache;

  try {
    const probe = spawnSync('pdftotext', ['-v'], { encoding: 'utf8' });
    const combined = `${probe.stdout ?? ''}${probe.stderr ?? ''}`.toLowerCase();
    if (probe.status === 0 || combined.includes('pdftotext')) {
      extractorCache = 'pdftotext';
      return extractorCache;
    }
  } catch {
    // fall through
  }

  extractorCache = 'none';
  return extractorCache;
}

function cacheKey(relPath: string, stat: fs.Stats): string {
  return createHash('sha1')
    .update(`${relPath}:${stat.size}:${Math.round(stat.mtimeMs)}`)
    .digest('hex');
}

async function readCache(cacheDir: string, key: string): Promise<string[] | null> {
  const file = path.join(cacheDir, `${key}.json`);
  try {
    const raw = await fsp.readFile(file, 'utf8');
    const parsed = JSON.parse(raw) as { pages?: unknown };
    if (Array.isArray(parsed.pages)) return parsed.pages as string[];
    return null;
  } catch {
    return null;
  }
}

async function writeCache(cacheDir: string, key: string, pages: string[]): Promise<void> {
  await fsp.mkdir(cacheDir, { recursive: true });
  const file = path.join(cacheDir, `${key}.json`);
  const tmp = `${file}.tmp`;
  await fsp.writeFile(tmp, JSON.stringify({ pages }), 'utf8');
  await fsp.rename(tmp, file);
}

async function runPdftotext(file: string): Promise<string[]> {
  const { stdout } = await execFileAsync(
    'pdftotext',
    ['-layout', '-enc', 'UTF-8', file, '-'],
    { maxBuffer: 256 * 1024 * 1024, encoding: 'buffer' },
  );
  const text = Buffer.from(stdout as unknown as Buffer).toString('utf8');
  return text.split('\f');
}

/**
 * Extracts per-page text from a PDF. Pages are 1-based in the returned array.
 * Returns an empty array when the PDF has no usable text layer.
 */
export async function extractPages(
  file: string,
  relPath: string,
  cacheDir: string,
  extractor: ExtractorName,
): Promise<string[]> {
  if (extractor === 'none') return [];

  let stat: fs.Stats;
  try {
    stat = await fsp.stat(file);
  } catch {
    return [];
  }

  const key = cacheKey(relPath, stat);
  const cached = await readCache(cacheDir, key);
  if (cached) return cached;

  let pages: string[] = [];
  try {
    pages = extractor === 'pdftotext' ? await runPdftotext(file) : [];
  } catch {
    pages = [];
  }

  await writeCache(cacheDir, key, pages);
  return pages;
}

export async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;

  async function runner(): Promise<void> {
    for (;;) {
      const index = next++;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, runner));
  return results;
}
