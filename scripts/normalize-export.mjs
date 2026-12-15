import { copyFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The Windows exporter leaves path separators inside segment names that the browser requests with dots.
async function normalizeSegments(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === '_next' || entry.name === 'content') continue;
    const child = path.join(directory, entry.name);
    if (!entry.name.startsWith('__next.')) {
      await normalizeSegments(child);
      continue;
    }
    for (const file of await readdir(child, { recursive: true })) {
      if (file.endsWith('.txt')) await copyFile(path.join(child, file), path.join(directory, `${entry.name}.${file.split(path.sep).join('.')}`));
    }
  }
}

if (process.platform === 'win32') await normalizeSegments(fileURLToPath(new URL('../out/', import.meta.url)));
