import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyReviewedBank } from './lib/reviewed-answers.ts';
import type { BuildReport, Chunk, ContentManifest, CourseIndex, Mcq } from '../src/lib/content/types.ts';

interface VerifyOptions {
  out: string;
  urlChecks: number;
}

function parseArgs(argv: string[]): VerifyOptions {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const options: VerifyOptions = { out: path.join(root, 'public', 'content'), urlChecks: 20 };

  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--out') {
      options.out = path.resolve(argv[i + 1]);
      i += 1;
    } else if (argv[i] === '--url-checks') {
      options.urlChecks = Number(argv[i + 1]) || 0;
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${argv[i]}`);
    }
  }
  return options;
}

async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await fsp.readFile(file, 'utf8')) as T;
}

async function headOk(url: string): Promise<boolean> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, { method: 'HEAD' });
      if (response.ok) return true;
      if (response.status < 500 && response.status !== 429) return false;
    } catch {
      // retry transient network errors
    }
    await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
  }
  return false;
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const failures: string[] = [];
  const fail = (message: string): void => {
    failures.push(message);
  };

  const manifest = await readJson<ContentManifest>(path.join(options.out, 'manifest.json'));
  const framework = await readJson<Record<string, unknown>>(path.join(options.out, 'framework.json'));
  const report = await readJson<BuildReport>(path.join(options.out, 'build-report.json'));

  if (manifest.courseCount !== manifest.courses.length) fail('manifest courseCount does not match courses length');

  const sectionI = (framework.sectionI as { courses?: unknown[] } | undefined)?.courses ?? [];
  const programmes =
    (framework.sectionII as { programmes?: Array<{ courseIds?: string[] }> } | undefined)?.programmes ?? [];
  if (sectionI.length !== 10) fail(`framework sectionI should list 10 courses, found ${sectionI.length}`);
  if (programmes.length === 0) fail('framework sectionII has no programmes');
  for (const programme of programmes) {
    if (!programme.courseIds || programme.courseIds.length === 0) fail('framework programme without courseIds');
  }

  const urls = new Set<string>();
  let chunksTotal = 0;
  let mcqsTotal = 0;
  let answeredTotal = 0;

  for (const summary of manifest.courses) {
    const courseDir = path.join(options.out, 'courses', summary.courseId);
    const index = await readJson<CourseIndex>(path.join(courseDir, 'index.json'));
    const chunks = await readJson<Chunk[]>(path.join(courseDir, 'chunks.json'));
    const mcqs = await readJson<Mcq[]>(path.join(courseDir, 'mcqs.json'));
    const id = summary.courseId;

    if (index.chapters.length !== index.counts.chapters) fail(`${id}: chapters length mismatch`);
    if (index.notes.length !== index.counts.notes) fail(`${id}: notes length mismatch`);
    if (index.supplements.length !== index.counts.supplements) fail(`${id}: supplements length mismatch`);
    if (chunks.length !== index.counts.chunks) fail(`${id}: chunks length mismatch`);
    if (mcqs.length !== index.counts.mcqs) fail(`${id}: mcqs length mismatch`);
    if (mcqs.filter((mcq) => mcq.answerIndex !== null).length !== index.counts.mcqsWithAnswer) {
      fail(`${id}: mcqsWithAnswer mismatch`);
    }
    if (JSON.stringify(summary.counts) !== JSON.stringify(index.counts)) fail(`${id}: manifest counts differ from index`);

    const refs = new Set<string>(['syllabus']);
    for (const chapter of index.chapters) {
      refs.add(chapter.file);
      urls.add(chapter.url);
    }
    if (index.handout) {
      refs.add(index.handout.file);
      urls.add(index.handout.url);
    }
    for (const supplement of index.supplements) {
      refs.add(supplement.file);
      urls.add(supplement.url);
    }
    for (const note of index.notes) {
      refs.add(note.sourceRef);
      const localPath = path.join(options.out, note.path.replace(/^\/content\//, ''));
      try {
        await fsp.access(localPath);
      } catch {
        fail(`${id}: note file missing at ${note.path}`);
      }
    }

    const chunkIds = new Set<string>();
    for (const chunk of chunks) {
      if (chunkIds.has(chunk.id)) fail(`${id}: duplicate chunk id ${chunk.id}`);
      chunkIds.add(chunk.id);
      if (chunk.text.trim().length === 0) fail(`${id}: empty chunk ${chunk.id}`);
      if (!refs.has(chunk.sourceRef)) fail(`${id}: chunk ${chunk.id} references unknown source ${chunk.sourceRef}`);
    }

    const reported = report.courses.find(course => course.courseId === id);
    if (!reported || reported.mcqs !== mcqs.length || reported.mcqsWithAnswer !== index.counts.mcqsWithAnswer) {
      fail(`${id}: build report counts differ from index`);
    }
    verifyReviewedBank(id, mcqs, fail);
    for (const mcq of mcqs) {
      if (mcq.options.length !== 4) fail(`${id}: mcq ${mcq.id} does not have 4 options`);
      if (new Set(mcq.options.map((option) => option.toLowerCase())).size !== 4) {
        fail(`${id}: mcq ${mcq.id} has duplicate options`);
      }
      if (mcq.answerIndex !== null && (!Number.isInteger(mcq.answerIndex) || mcq.answerIndex < 0 || mcq.answerIndex > 3)) {
        fail(`${id}: mcq ${mcq.id} has out-of-range answerIndex`);
      }
      if ((mcq.answerIndex === null) !== (mcq.answerConfidence === 'unknown')) {
        fail(`${id}: mcq ${mcq.id} answerConfidence disagrees with answerIndex`);
      }
    }

    chunksTotal += chunks.length;
    mcqsTotal += mcqs.length;
    answeredTotal += index.counts.mcqsWithAnswer;
  }

  if (chunksTotal !== manifest.totals.chunks) fail('manifest chunk total mismatch');
  if (mcqsTotal !== manifest.totals.mcqs) fail('manifest mcq total mismatch');
  if (answeredTotal !== report.totals.mcqsWithAnswer) fail('build report answered total mismatch');
  if (answeredTotal !== manifest.totals.mcqsWithAnswer) fail('manifest answered total mismatch');

  for (const url of urls) {
    if (!url.startsWith(manifest.rawBaseUrl)) fail(`url outside raw base: ${url}`);
    if (/\s/.test(url)) fail(`url contains whitespace: ${url}`);
  }

  const ordered = [...urls].sort();
  const step = Math.max(1, Math.floor(ordered.length / Math.max(1, options.urlChecks)));
  const checked = ordered.filter((_, position) => position % step === 0).slice(0, options.urlChecks);
  const unreachable: string[] = [];
  for (const url of checked) {
    if (!(await headOk(url))) unreachable.push(url);
  }
  for (const url of unreachable) fail(`unreachable url: ${url}`);

  console.log(`courses=${manifest.courseCount} chunks=${chunksTotal} mcqs=${mcqsTotal} answered=${answeredTotal}`);
  console.log(`urls=${urls.size} checked=${checked.length} unreachable=${unreachable.length}`);

  if (failures.length > 0) {
    console.error(`\n${failures.length} problem(s):`);
    for (const failure of failures.slice(0, 50)) console.error(`- ${failure}`);
    process.exitCode = 1;
    return;
  }
  console.log('content verification passed');
}

await main();
