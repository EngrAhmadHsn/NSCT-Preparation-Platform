export interface TextChunk {
  text: string;
  page?: number;
  heading?: string;
}

export interface ChunkOptions {
  size: number;
  overlap: number;
  minSize: number;
}

export const DEFAULT_CHUNK_OPTIONS: ChunkOptions = {
  size: 900,
  overlap: 120,
  minSize: 160,
};

/** Collapses whitespace and strips characters that break JSON or indexing. */
export function normalizeText(input: string): string {
  return input
    .replace(/\r/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function splitLines(text: string): string[] {
  return normalizeText(text)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function tailOverlap(text: string, overlap: number): string {
  if (overlap <= 0 || text.length <= overlap) return text;
  const tail = text.slice(-overlap);
  const firstSpace = tail.indexOf(' ');
  return firstSpace >= 0 ? tail.slice(firstSpace + 1) : tail;
}

function packLines(lines: string[], options: ChunkOptions): string[] {
  const out: string[] = [];
  let buffer: string[] = [];
  let length = 0;

  const flush = (): void => {
    if (buffer.length === 0) return;
    const joined = buffer.join('\n').trim();
    if (joined.length > 0) out.push(joined);
    const carry = tailOverlap(joined, options.overlap);
    buffer = carry.length > 0 ? [carry] : [];
    length = carry.length;
  };

  for (const line of lines) {
    if (length + line.length + 1 > options.size && buffer.length > 0) flush();
    buffer.push(line);
    length += line.length + 1;
  }
  flush();

  // Fold a too-small trailing chunk into its predecessor instead of dropping it.
  if (out.length >= 2 && out[out.length - 1].length < options.minSize) {
    const last = out.pop() as string;
    out[out.length - 1] = `${out[out.length - 1]}\n${last}`.trim();
  }

  return out.filter((chunk) => chunk.length >= Math.min(options.minSize, 40));
}

/** Chunks one page of PDF text, preserving the page number for citations. */
export function chunkPageText(text: string, page: number, options = DEFAULT_CHUNK_OPTIONS): TextChunk[] {
  const lines = splitLines(text);
  if (lines.length === 0) return [];
  return packLines(lines, options).map((chunk) => ({ text: chunk, page }));
}

/** Chunks Markdown by heading, carrying the nearest heading into each chunk. */
export function chunkMarkdown(markdown: string, options = DEFAULT_CHUNK_OPTIONS): TextChunk[] {
  const rawLines = normalizeText(markdown).split('\n');
  const sections: Array<{ heading: string; lines: string[] }> = [];
  let heading = '';
  let lines: string[] = [];

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    const match = /^(#{1,6})\s+(.*)$/.exec(line);
    if (match) {
      if (lines.length > 0) sections.push({ heading, lines });
      heading = match[2].trim();
      lines = [line];
    } else if (line.length > 0) {
      lines.push(line);
    }
  }
  if (lines.length > 0) sections.push({ heading, lines });

  const out: TextChunk[] = [];
  for (const section of sections) {
    for (const chunk of packLines(section.lines, options)) {
      out.push({ text: chunk, heading: section.heading || undefined });
    }
  }
  return out;
}

/** Chunks a whole document that has no page structure (plain text, syllabus blocks). */
export function chunkPlainText(text: string, options = DEFAULT_CHUNK_OPTIONS): TextChunk[] {
  const lines = splitLines(text);
  if (lines.length === 0) return [];
  return packLines(lines, options).map((chunk) => ({ text: chunk }));
}
