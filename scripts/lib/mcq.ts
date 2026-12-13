import type { AnswerConfidence, Mcq, SupplementTerm } from '../../src/lib/content/types.ts';

export interface McqParseOptions {
  source: string;
  term: SupplementTerm;
  idPrefix: string;
}

export interface McqParseResult {
  items: Mcq[];
  blocksSeen: number;
  rejected: number;
}

const NOISE_LINE = [
  /^\s*(for more visit|visit any more|get more solved|subscribe our channel|remember in your)/i,
  /^\s*(vuanswer\.com|vustudents\.pk|vu answer|vu students)/i,
  /^\s*https?:\/\//i,
  /^\s*www\./i,
  /^\s*page\s+\d+\s*$/i,
  /^\s*[\.\-_*=~]{3,}\s*$/,
  /^\s*regard\b/i,
  /^\s*whatsapp\b/i,
  /^\s*the end\s*$/i,
  /^\s*made with\b/i,
  /^\s*generated with\b/i,
  /^\s*paid services\b/i,
  /^\s*click me for\b/i,
  /^\s*mid\s*&\s*final exam preparation/i,
  /^\s*if any link\b/i,
  /^\s*subject\s*:/i,
  /^\s*date\s*:/i,
];

const INLINE_NOISE = [
  /\(?\s*for more visit[^)]*\)?/gi,
  /\(\s*vu\s*students[^)]*\)/gi,
  /\s*\.{4,}\s*$/,
  /^\s*[✓✔*]\s*/,
];

const QUESTION_PREFIXED =
  /^\s*(?:question\s*(?:no\.?|number|#)?|q)\s*[.#:]?\s*(\d{1,3})\s*(?:[.):\-]\s*|\s+)(.*)$/i;
const NUMBERED = /^\s*(\d{1,3})\s*[.)]\s+(.+)$/;
const OPTION_LABELLED = /^\s*\(?([a-dA-D1-4])\s*[.)]\)?\s*(.+)$/;
const OPTION_LETTERED = /^\s*\(?[a-dA-D]\s*[.)]\)?\s*\S/;
const OPTION_NUMBERED = /^\s*\(?[1-4]\s*[.)]\)?\s*\S/;
const SELECT_MARKER = /^\s*select\s+(the\s+)?correct\s+option\s*:?\s*$/i;
const INLINE_ANSWER =
  /^\s*(?:correct\s+(?:answer|option)|answer|ans)\s*(?:is)?\s*(?:[:\-–=]\s*)?\(?([a-dA-D1-4])(?:\)|[.:]|\s*$)(?:\s.*)?$/i;
const ANSWER_KEY_HEADING = /^\s*answers?\s*(key)?\s*:?\s*$/i;
const ANSWER_KEY_ENTRY = /^\s*(?:q(?:uestion)?\s*)?(\d{1,3})\s*[.):\-]?\s*\(?([a-dA-D])\)?\s*$/;
const OPTION_MARKER = /\.{4,}|^\s*[✓✔*]|\(\s*correct\s*\)/i;
const ANNOTATION = /\b(?:page|lecture|lect|ref|reference|topic|slide)\s*[-.#:]?\s*\d+\b/i;
const ANNOTATION_TRAILING =
  /\s*\(?\s*\b(?:page|lecture|lect|ref|reference|topic|slide)\s*[-.#:]?\s*\d+\s*\)?\s*$/i;
const BULLET_OPTION = /^\s*[►•●▪◦‣⁃\-–—*]\s+(\S.*)$/;

function stripNoise(line: string): string {
  let out = line;
  for (const pattern of INLINE_NOISE) out = out.replace(pattern, '');
  return out.replace(/\s{2,}/g, ' ').trim();
}

function isNoiseLine(line: string): boolean {
  return NOISE_LINE.some((pattern) => pattern.test(line));
}

/** Drops blank lines, known spam lines and headers/footers repeated across pages. */
function cleanLines(pages: string[]): string[] {
  const raw = pages
    .join('\n')
    .split('\n')
    .map((line) => line.replace(/\s+$/g, ''))
    .filter((line) => line.trim().length > 0)
    .filter((line) => !isNoiseLine(line));

  const counts = new Map<string, number>();
  for (const line of raw) {
    const key = line.trim();
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return raw.filter((line) => {
    const key = line.trim();
    const repeated = (counts.get(key) ?? 0) >= 3 && key.length <= 120;
    if (!repeated) return true;
    if (OPTION_LABELLED.test(line) || QUESTION_PREFIXED.test(line) || NUMBERED.test(line)) return true;
    if (SELECT_MARKER.test(line) || INLINE_ANSWER.test(line) || ANSWER_KEY_HEADING.test(line)) return true;
    return false;
  });
}

function letterToIndex(letter: string): number | null {
  const normalized = letter.toLowerCase();
  if (normalized >= 'a' && normalized <= 'd') return normalized.charCodeAt(0) - 97;
  if (normalized >= '1' && normalized <= '4') return Number(normalized) - 1;
  return null;
}

function collectAnswerKey(lines: string[]): { key: Map<number, number>; body: string[] } {
  const key = new Map<number, number>();
  const body: string[] = [];
  let inKey = false;

  for (const line of lines) {
    if (ANSWER_KEY_HEADING.test(line)) {
      inKey = true;
      continue;
    }
    if (inKey) {
      const match = ANSWER_KEY_ENTRY.exec(line);
      if (match) {
        const index = letterToIndex(match[2]);
        if (index !== null) key.set(Number(match[1]), index);
        continue;
      }
      // A long non-entry line ends the key section.
      if (line.trim().length > 40) inKey = false;
    }
    body.push(line);
  }

  return { key, body };
}

type QuestionPattern = 'prefixed' | 'numbered' | 'numbered-options';

function detectQuestionPattern(lines: string[]): QuestionPattern {
  const prefixed = lines.filter((line) => QUESTION_PREFIXED.test(line)).length;
  if (prefixed >= 3) return 'prefixed';

  const lettered = lines.filter((line) => OPTION_LETTERED.test(line)).length;
  const numbered = lines.filter((line) => OPTION_NUMBERED.test(line)).length;
  return lettered >= numbered ? 'numbered' : 'numbered-options';
}

interface Block {
  number: number | null;
  lines: string[];
}

function splitBlocks(lines: string[]): Block[] {
  const pattern = detectQuestionPattern(lines);
  const blocks: Block[] = [];
  let currentLines: string[] = [];
  let currentNumber: number | null = null;
  let open = false;

  for (const line of lines) {
    const prefixed = QUESTION_PREFIXED.exec(line);
    const numbered = pattern === 'prefixed' ? null : NUMBERED.exec(line);
    const startsBlock =
      prefixed !== null ||
      (numbered !== null && (pattern === 'numbered' || numbered[1] === '1'));

    if (startsBlock) {
      if (open && currentLines.length > 0) blocks.push({ number: currentNumber, lines: currentLines });
      const rest = (prefixed ?? (numbered as RegExpExecArray))[2].trim();
      currentNumber = Number((prefixed ?? (numbered as RegExpExecArray))[1]);
      currentLines = rest.length > 0 ? [rest] : [];
      open = true;
      continue;
    }

    if (open) currentLines.push(line);
  }
  if (open && currentLines.length > 0) blocks.push({ number: currentNumber, lines: currentLines });

  if (blocks.length < 3) {
    const markerCount = lines.filter((line) => SELECT_MARKER.test(line)).length;
    if (markerCount >= 3) return splitBlocksByMarker(lines);
    if (pattern !== 'numbered') return splitBlocksNumbered(lines);
  }
  return blocks;
}

/** Handles documents that separate each question with a "Select correct option:" line. */
function splitBlocksByMarker(lines: string[]): Block[] {
  const blocks: Block[] = [];
  let stem: string[] = [];
  let position = 0;

  while (position < lines.length) {
    const line = lines[position];
    if (!SELECT_MARKER.test(line)) {
      stem.push(line);
      position += 1;
      continue;
    }

    const optionLines: string[] = [];
    position += 1;
    while (position < lines.length && optionLines.length < 4 && !SELECT_MARKER.test(lines[position])) {
      optionLines.push(lines[position]);
      position += 1;
    }

    blocks.push({ number: null, lines: [...stem, line, ...optionLines] });
    stem = [];
  }

  return blocks;
}

function splitBlocksNumbered(lines: string[]): Block[] {
  const blocks: Block[] = [];
  let current: Block | null = null;

  for (const line of lines) {
    const numbered = NUMBERED.exec(line);
    if (numbered) {
      if (current && current.lines.length > 0) blocks.push(current);
      current = { number: Number(numbered[1]), lines: [numbered[2].trim()] };
      continue;
    }
    if (current) current.lines.push(line);
  }
  if (current && current.lines.length > 0) blocks.push(current);
  return blocks;
}

interface ParsedOptions {
  options: string[];
  markedIndex: number | null;
  ambiguousMarker: boolean;
  annotatedIndex: number | null;
  ambiguousAnnotation: boolean;
  bodyLines: string[];
}

function optionText(text: string): string {
  return stripNoise(text.replace(ANNOTATION_TRAILING, ''));
}

function hasLabelledOption(lines: string[]): boolean {
  return lines.some((line) => {
    const match = OPTION_LABELLED.exec(line);
    return match !== null && letterToIndex(match[1]) !== null;
  });
}

function parseOptions(blockLines: string[]): ParsedOptions {
  const options: string[] = [];
  const marked: number[] = [];
  const annotated: number[] = [];
  const bodyLines: string[] = [];
  const unlabelled: string[] = [];
  let inOptions = false;
  let lastIndex: number | null = null;

  const register = (index: number, raw: string, text: string): void => {
    options[index] = optionText(text);
    if (OPTION_MARKER.test(raw)) marked.push(index);
    if (ANNOTATION.test(raw)) annotated.push(index);
  };

  if (!hasLabelledOption(blockLines) && !blockLines.some((line) => SELECT_MARKER.test(line))) {
    const bullets = blockLines
      .map((line, position) => ({ position, match: BULLET_OPTION.exec(line) }))
      .filter((entry) => entry.match !== null);

    if (bullets.length >= 4) {
      bullets.slice(0, 4).forEach((entry, index) => {
        register(index, blockLines[entry.position], (entry.match as RegExpExecArray)[1]);
      });
      return {
        options: options.slice(0, 4) as string[],
        markedIndex: marked.length === 1 ? marked[0] : null,
        ambiguousMarker: marked.length > 1,
        annotatedIndex: annotated.length === 1 ? annotated[0] : null,
        ambiguousAnnotation: annotated.length > 1,
        bodyLines: blockLines.slice(0, bullets[0].position),
      };
    }
  }

  for (const line of blockLines) {
    if (INLINE_ANSWER.test(line) || ANSWER_KEY_HEADING.test(line)) continue;
    if (SELECT_MARKER.test(line)) {
      inOptions = true;
      continue;
    }

    const match = OPTION_LABELLED.exec(line);
    const index = match ? letterToIndex(match[1]) : null;

    if (match && index !== null) {
      inOptions = true;
      register(index, line, match[2]);
      lastIndex = index;
      continue;
    }

    if (!inOptions) {
      bodyLines.push(line);
      continue;
    }

    if (lastIndex !== null && typeof options[lastIndex] === 'string') {
      options[lastIndex] = `${options[lastIndex]} ${optionText(line)}`.trim();
      if (OPTION_MARKER.test(line)) marked.push(lastIndex);
      if (ANNOTATION.test(line)) annotated.push(lastIndex);
    } else {
      unlabelled.push(line);
    }
  }

  const complete = [0, 1, 2, 3].every(
    (position) => typeof options[position] === 'string' && options[position].length > 0,
  );

  if (!complete && unlabelled.length >= 4) {
    marked.length = 0;
    annotated.length = 0;
    unlabelled.slice(0, 4).forEach((line, position) => register(position, line, line));
  }

  const filled = [0, 1, 2, 3].every(
    (position) => typeof options[position] === 'string' && options[position].length > 0,
  );

  return {
    options: filled ? (options.slice(0, 4) as string[]) : [],
    markedIndex: marked.length === 1 ? marked[0] : null,
    ambiguousMarker: marked.length > 1,
    annotatedIndex: annotated.length === 1 ? annotated[0] : null,
    ambiguousAnnotation: annotated.length > 1,
    bodyLines,
  };
}

function normalizeStem(lines: string[]): string {
  return lines
    .map((line) => stripNoise(line))
    .filter((line) => line.length > 0)
    .join(' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function stemKey(stem: string): string {
  return stem.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 120);
}

/**
 * Parses MCQ items out of extracted quiz-PDF text.
 * Only items with four distinct options and a usable stem are kept; the answer is
 * recorded only when the source marks it in a way that survives text extraction.
 */
export function parseMcqsFromPages(pages: string[], options: McqParseOptions): McqParseResult {
  const cleaned = cleanLines(pages);
  const { key: answerKey, body } = collectAnswerKey(cleaned);
  const blocks = splitBlocks(body);

  const items: Mcq[] = [];
  const seen = new Set<string>();
  let rejected = 0;

  for (const block of blocks) {
    if (block.lines.length < 3) {
      rejected += 1;
      continue;
    }

    const parsed = parseOptions(block.lines);
    if (parsed.options.length !== 4) {
      rejected += 1;
      continue;
    }

    const stem = normalizeStem(parsed.bodyLines);
    if (stem.length < 15) {
      rejected += 1;
      continue;
    }

    const distinct = new Set(parsed.options.map((option) => option.toLowerCase()));
    if (distinct.size !== 4) {
      rejected += 1;
      continue;
    }

    const key = stemKey(stem);
    if (seen.has(key)) {
      rejected += 1;
      continue;
    }
    seen.add(key);

    let answerIndex: number | null = null;
    let confidence: AnswerConfidence = 'unknown';

    if (parsed.markedIndex !== null) {
      answerIndex = parsed.markedIndex;
      confidence = 'marker';
    } else if (!parsed.ambiguousMarker) {
      const inline = block.lines.map((line) => INLINE_ANSWER.exec(line)).find(Boolean);
      const inlineIndex = inline ? letterToIndex(inline[1]) : null;
      const keyIndex = block.number !== null ? (answerKey.get(block.number) ?? null) : null;

      if (inlineIndex !== null) {
        answerIndex = inlineIndex;
        confidence = 'answer-key';
      } else if (keyIndex !== null) {
        answerIndex = keyIndex;
        confidence = 'answer-key';
      } else if (parsed.annotatedIndex !== null && !parsed.ambiguousAnnotation) {
        answerIndex = parsed.annotatedIndex;
        confidence = 'page-ref';
      }
    }

    items.push({
      id: `${options.idPrefix}:${items.length + 1}`,
      stem,
      options: parsed.options as [string, string, string, string],
      answerIndex,
      source: options.source,
      term: options.term,
      answerConfidence: confidence,
    });
  }

  return { items, blocksSeen: blocks.length, rejected };
}
