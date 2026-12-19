import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chunkMarkdown, chunkPageText, chunkPlainText } from './lib/chunk.ts';
import { parseMcqsFromPages } from './lib/mcq.ts';
import { applyReview } from './lib/reviewed-answers.ts';
import { detectExtractor, extractPages, mapPool } from './lib/pdf-text.ts';
import type {
  BuildReport,
  ChapterEntry,
  Chunk,
  ContentManifest,
  CourseIndex,
  CourseSummary,
  Mcq,
  NoteEntry,
  NoteKind,
  SupplementEntry,
  SupplementTerm,
} from '../src/lib/content/types.ts';

interface SnapshotCourse {
  courseId: string;
  nsctTitle: string;
  programme: string;
  section: 'I' | 'II';
  appendix: string;
  creditHours: string;
  prerequisites: string;
  clos: CourseIndex['clos'];
  outline: string;
  outlineTopics: string[];
  vuCode: string;
  vuTitle: string;
  folder: string;
}

interface Args {
  source: string;
  out: string;
  cacheDir: string;
  rawBase: string;
  only: Set<string> | null;
  concurrency: number;
  supplementText: boolean;
  fresh: boolean;
}

const DEFAULT_RAW_BASE = 'https://raw.githubusercontent.com/EngrAhmadHsn/NSCT-Course-Content/main/';
const SOURCE_REPO = 'EngrAhmadHsn/NSCT-Course-Content';
const TEXT_THRESHOLD = 200;

const NOTE_DIRS: Array<{ dir: string; kind: NoteKind; priority: 'high' | 'normal' }> = [
  { dir: 'missing_topics', kind: 'missing_topics', priority: 'high' },
  { dir: 'updated_content', kind: 'updated_content', priority: 'high' },
];
const NOTE_FILES: Array<{ file: string; kind: NoteKind; priority: 'high' | 'normal' }> = [
  { file: 'legacy_idioms.md', kind: 'legacy_idioms', priority: 'normal' },
  { file: 'youtube_playlists.md', kind: 'playlists', priority: 'normal' },
];
const CHUNKED_SUPPLEMENT_CATEGORIES = new Set(['short-notes', 'past-papers']);
const MCQ_CATEGORY = 'quizzes-mcqs';

function parseArgs(argv: string[]): Args {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const args: Args = {
    source: process.env.NSCT_CONTENT_DIR ?? 'D:/NSCT',
    out: path.join(root, 'public', 'content'),
    cacheDir: path.join(root, '.content-cache', 'text'),
    rawBase: process.env.NSCT_RAW_BASE ?? DEFAULT_RAW_BASE,
    only: null,
    concurrency: 6,
    supplementText: true,
    fresh: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    const value = argv[i + 1];
    switch (flag) {
      case '--source':
        args.source = value;
        i += 1;
        break;
      case '--out':
        args.out = path.resolve(value);
        i += 1;
        break;
      case '--only':
        args.only = new Set(value.split(',').map((id) => id.trim().toUpperCase()).filter(Boolean));
        i += 1;
        break;
      case '--concurrency':
        args.concurrency = Math.max(1, Number(value) || 6);
        i += 1;
        break;
      case '--no-supplement-text':
        args.supplementText = false;
        break;
      case '--fresh':
        args.fresh = true;
        break;
      default:
        throw new Error(`Unknown argument: ${flag}`);
    }
  }

  if (!args.rawBase.endsWith('/')) args.rawBase = `${args.rawBase}/`;
  return args;
}

function encodeUrl(rawBase: string, relPath: string): string {
  return rawBase + relPath.split('/').map((segment) => encodeURIComponent(segment)).join('/');
}

function humanize(slug: string): string {
  const text = slug.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return text.length === 0 ? slug : text.charAt(0).toUpperCase() + text.slice(1);
}

function markdownTitle(markdown: string, fallback: string): string {
  const match = /^#\s+(.+)$/m.exec(markdown);
  return match ? match[1].trim() : humanize(fallback);
}

function refSlug(relPath: string): string {
  return relPath
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseChapterName(file: string): { n: number; lecture: number } {
  const match = /^Chapter_(\d+)_Lecture_(\d+)/i.exec(file);
  if (match) return { n: Number(match[1]), lecture: Number(match[2]) };
  const digits = file.match(/\d+/g);
  if (digits && digits.length >= 2) return { n: Number(digits[0]), lecture: Number(digits[1]) };
  if (digits) return { n: Number(digits[0]), lecture: Number(digits[0]) };
  return { n: 0, lecture: 0 };
}

function firstLine(pages: string[]): string | undefined {
  const lines = pages
    .join('\n')
    .split('\n')
    .map((entry) => entry.replace(/\s{2,}/g, ' ').trim())
    .filter((entry) => entry.length > 3);
  const substantial = lines.find((entry) => entry.length >= 20 && /[a-z]{3}/.test(entry));
  const line = substantial ?? lines[0];
  return line ? line.slice(0, 140) : undefined;
}

function syllabusText(course: SnapshotCourse): string {
  return [
    `${course.nsctTitle} (${course.courseId})`,
    `Programme: ${course.programme}. NSCT Section ${course.section}, Appendix ${course.appendix}.`,
    `Credit hours: ${course.creditHours}. Prerequisites: ${course.prerequisites}.`,
    '',
    'Course learning outcomes:',
    ...course.clos.map((clo) => `- ${clo.id}: ${clo.text}`),
    '',
    'Course outline:',
    course.outline,
    '',
    'Outline topics:',
    ...course.outlineTopics.map((topic) => `- ${topic}`),
  ].join('\n');
}

async function listFiles(dir: string): Promise<string[]> {
  try {
    const entries = await fsp.readdir(dir, { withFileTypes: true });
    return entries.filter((entry) => entry.isFile()).map((entry) => entry.name).sort();
  } catch {
    return [];
  }
}

interface PdfJob {
  rel: string;
  sourceRef: string;
  abs: string;
  role: 'chapter' | 'handout' | 'supplement' | 'quiz';
  term?: SupplementTerm;
  category?: string;
}

interface CourseBuild {
  index: CourseIndex;
  chunks: Chunk[];
  mcqs: Mcq[];
  unparsedPdfs: string[];
  rejectedMcqBlocks: number;
  pdfsScanned: number;
  mcqBlocksSeen: number;
  bytes: number;
}

async function buildCourse(
  course: SnapshotCourse,
  args: Args,
  extractor: ReturnType<typeof detectExtractor>,
): Promise<CourseBuild> {
  const courseDir = path.join(args.source, 'courses', course.folder);
  if (!fs.existsSync(courseDir)) throw new Error(`Missing course folder: ${courseDir}`);

  const rel = (file: string): string => `courses/${course.folder}/${file}`;
  const toPosix = (value: string): string => value.split(path.sep).join('/');

  const chapterFiles = (await listFiles(path.join(courseDir, 'chapters'))).filter((file) =>
    file.toLowerCase().endsWith('.pdf'),
  );
  const chapterEntries = chapterFiles
    .map((file) => ({ file, ...parseChapterName(file) }))
    .sort((a, b) => a.n - b.n || a.lecture - b.lecture || a.file.localeCompare(b.file));

  const handoutFile = 'full_handout.pdf';
  const hasHandout = fs.existsSync(path.join(courseDir, handoutFile));

  const jobs: PdfJob[] = [];
  for (const chapter of chapterEntries) {
    jobs.push({
      rel: rel(`chapters/${chapter.file}`),
      sourceRef: `chapters/${chapter.file}`,
      abs: path.join(courseDir, 'chapters', chapter.file),
      role: 'chapter',
    });
  }
  if (hasHandout && chapterEntries.length === 0) {
    jobs.push({
      rel: rel(handoutFile),
      sourceRef: handoutFile,
      abs: path.join(courseDir, handoutFile),
      role: 'handout',
    });
  }

  const supplementEntries: SupplementEntry[] = [];
  const supplementsDir = path.join(courseDir, 'supplements');
  for (const term of ['midterm', 'final-term'] as SupplementTerm[]) {
    const termDir = path.join(supplementsDir, term);
    let categories: string[] = [];
    try {
      categories = (await fsp.readdir(termDir, { withFileTypes: true }))
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort();
    } catch {
      continue;
    }

    for (const category of categories) {
      const files = await listFiles(path.join(termDir, category));
      for (const file of files) {
        const abs = path.join(termDir, category, file);
        const stat = await fsp.stat(abs);
        const ext = path.extname(file).replace('.', '').toLowerCase();
        const isPdf = ext === 'pdf';
        const chunked = isPdf && CHUNKED_SUPPLEMENT_CATEGORIES.has(category) && args.supplementText;
        const isQuiz = isPdf && category === MCQ_CATEGORY;
        const indexed = chunked || isQuiz;

        const supplementRef = toPosix(path.join('supplements', term, category, file));
        supplementEntries.push({
          term,
          category,
          file: supplementRef,
          url: encodeUrl(args.rawBase, rel(supplementRef)),
          bytes: stat.size,
          ext,
          indexed,
        });

        if (chunked) {
          jobs.push({ rel: rel(supplementRef), sourceRef: supplementRef, abs, role: 'supplement', term, category });
        } else if (isQuiz) {
          jobs.push({ rel: rel(supplementRef), sourceRef: supplementRef, abs, role: 'quiz', term, category });
        }
      }
    }
  }

  const pagesByRel = new Map<string, string[]>();
  const unparsedPdfs: string[] = [];
  await mapPool(jobs, args.concurrency, async (job) => {
    const pages = await extractPages(job.abs, job.rel, args.cacheDir, extractor);
    pagesByRel.set(job.rel, pages);
    const chars = pages.join('').trim().length;
    if (chars < TEXT_THRESHOLD) unparsedPdfs.push(job.rel);
  });

  const chunks: Chunk[] = [];
  const mcqs: Mcq[] = [];
  let rejectedMcqBlocks = 0;
  let mcqBlocksSeen = 0;
  let chapterPages = 0;

  const pushPageChunks = (
    pages: string[],
    sourceType: Chunk['sourceType'],
    sourceRef: string,
  ): void => {
    pages.forEach((pageText, position) => {
      const pageNumber = position + 1;
      chunkPageText(pageText, pageNumber).forEach((chunk, chunkIndex) => {
        chunks.push({
          id: `${course.courseId}:${refSlug(sourceRef)}:${pageNumber}:${chunkIndex}`,
          text: chunk.text,
          sourceType,
          sourceRef,
          page: pageNumber,
        });
      });
    });
  };

  const chapters: ChapterEntry[] = [];
  for (const chapter of chapterEntries) {
    const sourceRef = `chapters/${chapter.file}`;
    const relPath = rel(sourceRef);
    const pages = pagesByRel.get(relPath) ?? [];
    const stat = await fsp.stat(path.join(courseDir, 'chapters', chapter.file));
    chapterPages += pages.length;
    chapters.push({
      n: chapter.n,
      lecture: chapter.lecture,
      file: sourceRef,
      url: encodeUrl(args.rawBase, relPath),
      bytes: stat.size,
      pages: pages.length,
      preview: firstLine(pages),
    });
    pushPageChunks(pages, 'chapter', sourceRef);
  }

  let handout: CourseIndex['handout'] = null;
  if (hasHandout) {
    const stat = await fsp.stat(path.join(courseDir, handoutFile));
    const pages = chapters.length > 0 ? [] : (pagesByRel.get(rel(handoutFile)) ?? []);
    handout = {
      kind: chapters.length > 0 ? 'chapters' : 'full',
      file: handoutFile,
      url: encodeUrl(args.rawBase, rel(handoutFile)),
      bytes: stat.size,
      pages: chapters.length > 0 ? chapterPages : pages.length,
    };
    if (chapters.length === 0) pushPageChunks(pages, 'handout', handoutFile);
  }

  const notes: NoteEntry[] = [];
  const noteSources: Array<{ abs: string; relPath: string; kind: NoteKind; priority: 'high' | 'normal' }> = [];
  for (const entry of NOTE_DIRS) {
    const dir = path.join(courseDir, entry.dir);
    for (const file of await listFiles(dir)) {
      if (!file.toLowerCase().endsWith('.md')) continue;
      noteSources.push({
        abs: path.join(dir, file),
        relPath: `${entry.dir}/${file}`,
        kind: entry.kind,
        priority: entry.priority,
      });
    }
  }
  for (const entry of NOTE_FILES) {
    const abs = path.join(courseDir, entry.file);
    if (fs.existsSync(abs)) {
      noteSources.push({ abs, relPath: entry.file, kind: entry.kind, priority: entry.priority });
    }
  }

  for (const note of noteSources) {
    const markdown = await fsp.readFile(note.abs, 'utf8');
    const slug = path.basename(note.relPath, '.md');
    const publicPath = `/content/courses/${course.courseId}/notes/${note.kind}/${slug}.md`;
    const stat = await fsp.stat(note.abs);
    notes.push({
      slug,
      kind: note.kind,
      title: markdownTitle(markdown, slug),
      path: publicPath,
      sourceRef: note.relPath,
      bytes: stat.size,
      priority: note.priority,
    });

    const outFile = path.join(args.out, 'courses', course.courseId, 'notes', note.kind, `${slug}.md`);
    await fsp.mkdir(path.dirname(outFile), { recursive: true });
    await fsp.writeFile(outFile, markdown, 'utf8');

    chunkMarkdown(markdown).forEach((chunk, chunkIndex) => {
      chunks.push({
        id: `${course.courseId}:${refSlug(note.relPath)}:${chunkIndex}`,
        text: chunk.text,
        sourceType: 'note',
        sourceRef: note.relPath,
        heading: chunk.heading,
      });
    });
  }

  for (const job of jobs) {
    if (job.role !== 'supplement') continue;
    pushPageChunks(pagesByRel.get(job.rel) ?? [], 'supplement', job.sourceRef);
  }

  for (const job of jobs) {
    if (job.role !== 'quiz') continue;
    const parsed = parseMcqsFromPages(pagesByRel.get(job.rel) ?? [], {
      source: job.sourceRef,
      term: job.term ?? 'midterm',
      idPrefix: `${course.courseId}:${refSlug(job.sourceRef)}`,
    });
    mcqBlocksSeen += parsed.blocksSeen;
    rejectedMcqBlocks += parsed.rejected;
    mcqs.push(...parsed.items.map(applyReview));
  }

  chunkPlainText(syllabusText(course)).forEach((chunk, chunkIndex) => {
    chunks.push({
      id: `${course.courseId}:syllabus:${chunkIndex}`,
      text: chunk.text,
      sourceType: 'syllabus',
      sourceRef: 'syllabus',
    });
  });

  const mcqsWithAnswer = mcqs.filter((mcq) => mcq.answerIndex !== null).length;
  const bytes =
    chapters.reduce((sum, chapter) => sum + chapter.bytes, 0) +
    (handout ? handout.bytes : 0) +
    notes.reduce((sum, note) => sum + note.bytes, 0) +
    supplementEntries.reduce((sum, supplement) => sum + supplement.bytes, 0);

  const index: CourseIndex = {
    courseId: course.courseId,
    nsctTitle: course.nsctTitle,
    programme: course.programme,
    section: course.section,
    appendix: course.appendix,
    creditHours: course.creditHours,
    prerequisites: course.prerequisites,
    clos: course.clos,
    outline: course.outline,
    outlineTopics: course.outlineTopics,
    vuCode: course.vuCode,
    vuTitle: course.vuTitle,
    folder: course.folder,
    rawBaseUrl: args.rawBase,
    handout,
    chapters,
    notes,
    supplements: supplementEntries,
    counts: {
      chapters: chapters.length,
      notes: notes.length,
      supplements: supplementEntries.length,
      mcqs: mcqs.length,
      mcqsWithAnswer,
      chunks: chunks.length,
    },
  };

  return {
    index,
    chunks,
    mcqs,
    unparsedPdfs,
    rejectedMcqBlocks,
    pdfsScanned: jobs.length,
    mcqBlocksSeen,
    bytes,
  };
}

function buildFramework(blueprint: Record<string, unknown>, courses: SnapshotCourse[]): Record<string, unknown> {
  const sectionI = courses.filter((course) => course.section === 'I');
  const programmes = new Map<string, SnapshotCourse[]>();
  for (const course of courses.filter((entry) => entry.section === 'II')) {
    const list = programmes.get(course.programme) ?? [];
    list.push(course);
    programmes.set(course.programme, list);
  }

  const blueprintSectionI = (blueprint.sectionI ?? {}) as Record<string, unknown>;
  const blueprintSectionII = (blueprint.sectionII ?? {}) as Record<string, unknown>;
  const blueprintProgrammes = (blueprintSectionII.programmes ?? []) as Array<Record<string, unknown>>;

  return {
    ...blueprint,
    sectionI: {
      ...blueprintSectionI,
      courses: sectionI.map((course) => ({
        courseId: course.courseId,
        title: course.nsctTitle,
        vuCode: course.vuCode,
      })),
    },
    sectionII: {
      ...blueprintSectionII,
      programmes: blueprintProgrammes.map((programme) => {
        const name = String(programme.name ?? '');
        const matched = programmes.get(name) ?? [];
        return {
          ...programme,
          courseIds: matched.map((course) => course.courseId),
          courses: matched.map((course) => ({
            courseId: course.courseId,
            title: course.nsctTitle,
            vuCode: course.vuCode,
          })),
        };
      }),
    },
  };
}

async function main(): Promise<void> {
  const started = Date.now();
  const args = parseArgs(process.argv.slice(2));
  const extractor = detectExtractor();

  const snapshot = JSON.parse(
    await fsp.readFile(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'content-src', 'nsct-courses.json'), 'utf8'),
  ) as { courseCount: number; courses: SnapshotCourse[] };
  const blueprint = JSON.parse(
    await fsp.readFile(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'content-src', 'exam-blueprint.json'), 'utf8'),
  ) as Record<string, unknown>;

  const seenFolders = new Set<string>();
  for (const course of snapshot.courses) {
    if (seenFolders.has(course.folder)) throw new Error(`Duplicate folder mapping: ${course.folder}`);
    seenFolders.add(course.folder);
  }

  if (args.fresh) await fsp.rm(args.cacheDir, { recursive: true, force: true });
  await fsp.mkdir(path.join(args.out, 'courses'), { recursive: true });

  console.log(`source=${args.source}`);
  console.log(`out=${args.out}`);
  console.log(`extractor=${extractor} concurrency=${args.concurrency} supplementText=${args.supplementText}`);
  if (extractor === 'none') {
    console.warn('No PDF text extractor available (pdftotext not found). PDFs will be listed but not indexed.');
  }

  const selected = args.only
    ? snapshot.courses.filter((course) => args.only?.has(course.courseId.toUpperCase()))
    : snapshot.courses;
  if (args.only && selected.length !== args.only.size) {
    const found = new Set(selected.map((course) => course.courseId.toUpperCase()));
    const unknown = [...args.only].filter((id) => !found.has(id));
    throw new Error(`Unknown course id(s): ${unknown.join(', ')}`);
  }

  const reportCourses: BuildReport['courses'] = [];
  const summaries = new Map<string, { summary: CourseSummary; bytes: number }>();
  let pdfsScanned = 0;
  let pdfsWithoutText = 0;
  let mcqBlocksSeen = 0;
  let mcqsKept = 0;
  let mcqsWithAnswer = 0;
  let mcqBlocksRejected = 0;

  for (const course of selected) {
    const build = await buildCourse(course, args, extractor);
    const courseOut = path.join(args.out, 'courses', course.courseId);
    await fsp.mkdir(courseOut, { recursive: true });
    await fsp.writeFile(path.join(courseOut, 'index.json'), JSON.stringify(build.index, null, 2), 'utf8');
    await fsp.writeFile(path.join(courseOut, 'chunks.json'), JSON.stringify(build.chunks), 'utf8');
    await fsp.writeFile(path.join(courseOut, 'mcqs.json'), JSON.stringify(build.mcqs), 'utf8');

    const { counts } = build.index;
    summaries.set(course.courseId, {
      summary: {
        courseId: course.courseId,
        nsctTitle: course.nsctTitle,
        programme: course.programme,
        section: course.section,
        vuCode: course.vuCode,
        vuTitle: course.vuTitle,
        folder: course.folder,
        hasHandout: build.index.handout !== null,
        counts,
      },
      bytes: build.bytes,
    });

    reportCourses.push({
      courseId: course.courseId,
      chunks: counts.chunks,
      mcqs: counts.mcqs,
      mcqsWithAnswer: counts.mcqsWithAnswer,
      unparsedPdfs: build.unparsedPdfs,
      rejectedMcqBlocks: build.rejectedMcqBlocks,
    });

    pdfsScanned += build.pdfsScanned;
    pdfsWithoutText += build.unparsedPdfs.length;
    mcqBlocksSeen += build.mcqBlocksSeen;
    mcqsKept += counts.mcqs;
    mcqsWithAnswer += counts.mcqsWithAnswer;
    mcqBlocksRejected += build.rejectedMcqBlocks;

    console.log(
      `${course.courseId.padEnd(8)} chapters=${String(counts.chapters).padStart(3)} notes=${String(counts.notes).padStart(2)} ` +
        `supplements=${String(counts.supplements).padStart(3)} mcqs=${String(counts.mcqs).padStart(4)} ` +
        `answered=${String(counts.mcqsWithAnswer).padStart(4)} chunks=${String(counts.chunks).padStart(5)} ` +
        `unparsed=${build.unparsedPdfs.length}`,
    );
  }

  if (args.only) {
    for (const course of snapshot.courses) {
      if (summaries.has(course.courseId)) continue;
      const indexFile = path.join(args.out, 'courses', course.courseId, 'index.json');
      if (!fs.existsSync(indexFile)) {
        throw new Error(
          `Partial build cannot produce a manifest: ${course.courseId} has no index.json. Run a full build first.`,
        );
      }
      const index = JSON.parse(await fsp.readFile(indexFile, 'utf8')) as CourseIndex;
      summaries.set(course.courseId, {
        summary: {
          courseId: index.courseId,
          nsctTitle: index.nsctTitle,
          programme: index.programme,
          section: index.section,
          vuCode: index.vuCode,
          vuTitle: index.vuTitle,
          folder: index.folder,
          hasHandout: index.handout !== null,
          counts: index.counts,
        },
        bytes: 0,
      });
    }
  }

  const ordered = snapshot.courses
    .map((course) => summaries.get(course.courseId))
    .filter((entry): entry is { summary: CourseSummary; bytes: number } => entry !== undefined);

  const manifest: ContentManifest = {
    generatedAt: new Date().toISOString(),
    sourceRepo: SOURCE_REPO,
    rawBaseUrl: args.rawBase,
    courseCount: ordered.length,
    totals: {
      chapters: ordered.reduce((sum, entry) => sum + entry.summary.counts.chapters, 0),
      notes: ordered.reduce((sum, entry) => sum + entry.summary.counts.notes, 0),
      supplements: ordered.reduce((sum, entry) => sum + entry.summary.counts.supplements, 0),
      mcqs: ordered.reduce((sum, entry) => sum + entry.summary.counts.mcqs, 0),
      mcqsWithAnswer: ordered.reduce((sum, entry) => sum + entry.summary.counts.mcqsWithAnswer, 0),
      chunks: ordered.reduce((sum, entry) => sum + entry.summary.counts.chunks, 0),
      bytes: ordered.reduce((sum, entry) => sum + entry.bytes, 0),
    },
    courses: ordered.map((entry) => entry.summary),
  };

  await fsp.writeFile(path.join(args.out, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  await fsp.writeFile(
    path.join(args.out, 'framework.json'),
    JSON.stringify(buildFramework(blueprint, snapshot.courses), null, 2),
    'utf8',
  );

  const partBOut = path.join(args.out, 'part-b');
  await fsp.mkdir(partBOut, { recursive: true });
  const partBSource = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'content-src', 'part-b');
  for (const file of await listFiles(partBSource)) {
    await fsp.copyFile(path.join(partBSource, file), path.join(partBOut, file));
  }

  const report: BuildReport = {
    generatedAt: manifest.generatedAt,
    durationMs: Date.now() - started,
    extractor,
    courses: reportCourses,
    totals: {
      pdfsScanned,
      pdfsWithoutText,
      mcqBlocksSeen,
      mcqsKept,
      mcqsWithAnswer,
      mcqBlocksRejected,
    },
  };
  await fsp.writeFile(path.join(args.out, 'build-report.json'), JSON.stringify(report, null, 2), 'utf8');

  console.log('');
  console.log(`courses=${manifest.courseCount} chapters=${manifest.totals.chapters} notes=${manifest.totals.notes}`);
  console.log(`supplements=${manifest.totals.supplements} mcqs=${manifest.totals.mcqs} answered=${manifest.totals.mcqsWithAnswer}`);
  console.log(`chunks=${manifest.totals.chunks} pdfsScanned=${pdfsScanned} withoutText=${pdfsWithoutText}`);
  console.log(`mcqBlocksSeen=${mcqBlocksSeen} rejected=${mcqBlocksRejected}`);
  console.log(`duration=${(report.durationMs / 1000).toFixed(1)}s`);
}

await main();
