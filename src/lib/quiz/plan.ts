import { shuffle } from '../content/client.ts';
import { bloomLevels, matrix, mockModes, partA } from './nsct-blueprint.ts';
import { courseCatalogue, programmeCourses, type BlueprintCourse } from './appendix.ts';
import type { MockComposition, MockMode, QuizQuestion } from './types';
import { SeenStems } from './novelty.ts';

export interface Slot {
  course: BlueprintCourse;
  bloomLevel: string;
  gaTag: string;
  isAiArtifactReview: boolean;
}

export interface MockPlan {
  slots: Slot[];
  composition: MockComposition;
}

// Largest remainders conserve the integer total; random ties do not always favour the first course.
function apportion(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  const quotas = weights.map(w => total * w / sum);
  const counts = quotas.map(Math.floor);
  const order = shuffle(quotas.map((_, i) => i)).sort((a, b) => (quotas[b] - counts[b]) - (quotas[a] - counts[a]));
  const left = total - counts.reduce((a, b) => a + b, 0);
  for (const index of order.slice(0, left)) counts[index]++;
  return counts;
}

function distribute(courses: BlueprintCourse[], size: number) {
  const counts = apportion(size, courses.map(() => 1));
  return courses.flatMap((course, i) => Array<BlueprintCourse>(counts[i]).fill(course));
}

// Round both sections jointly: a seat assigned to I must also leave II within its rounding bounds.
function splitLevels(core: number, domain: number, totals: number[], weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  const shares = weights.map(w => w / sum);
  const floor = (n: number) => Math.floor(n + 1e-9);
  const ceil = (n: number) => Math.ceil(n - 1e-9);
  const counts = shares.map((w, i) => Math.max(floor(core * w), totals[i] - ceil(domain * w)));
  const limits = shares.map((w, i) => Math.min(ceil(core * w), totals[i] - floor(domain * w)));
  const candidates = shuffle(counts.map((_, i) => i)).filter(i => counts[i] < limits[i])
    .sort((a, b) => (core * shares[b] - counts[b]) - (core * shares[a] - counts[a]));
  for (const i of candidates.slice(0, core - counts.reduce((a, b) => a + b, 0))) counts[i]++;
  return counts;
}

function tagSlots(courses: BlueprintCourse[], levels: string[]): Slot[] {
  const rows = levels.map(level => matrix.filter(cell => cell.bloomLevel === level));
  const weights = rows.map(cells => cells.reduce((n, c) => n + c.share, 0));
  const levelCounts = apportion(courses.length, weights);
  const firstSectionSize = courses.filter(c => c.section === 'I').length;
  const firstLevelCounts = splitLevels(firstSectionSize, courses.length - firstSectionSize, levelCounts, weights);
  const coreTags: typeof matrix = [];
  const domainTags: typeof matrix = [];
  for (const [i, cells] of rows.entries()) {
    if (!levelCounts[i]) continue;
    const counts = apportion(levelCounts[i], cells.map(c => c.share));
    const coreCounts = apportion(firstLevelCounts[i], counts);
    for (const [j, cell] of cells.entries()) {
      coreTags.push(...Array<typeof cell>(coreCounts[j]).fill(cell));
      domainTags.push(...Array<typeof cell>(counts[j] - coreCounts[j]).fill(cell));
    }
  }
  const tags = [...shuffle(coreTags), ...shuffle(domainTags)];
  // The framework says “some”; the numeric review frequency is a practice setting.
  const reviews = shuffle(courses.map((_, i) => i)).slice(0, Math.max(1, Math.round(courses.length / partA.questionsPerReview)));
  const reviewSlots = new Set(reviews);
  return courses.map((course, i) => ({ course, bloomLevel: tags[i].bloomLevel, gaTag: tags[i].gaTag, isAiArtifactReview: reviewSlots.has(i) }));
}

export function mockPlan(programme: string, total: number): Slot[] {
  if (!Number.isInteger(total) || total < partA.min || total > partA.max) {
    throw new Error(`Choose a whole number of questions from ${partA.min} to ${partA.max}.`);
  }
  const { core, domain } = programmeCourses(programme);
  const n = Math.round(total * partA.sectionIShare);
  return tagSlots([...distribute(core, n), ...distribute(domain, total - n)], bloomLevels);
}

function targetSlots(programme: string, mode: MockMode): Slot[] {
  const { core, domain } = programmeCourses(programme);
  const config = mockModes[mode];
  return tagSlots([...distribute(core, config.coreCount), ...distribute(domain, config.domainCount)], bloomLevels);
}

export function modeMockPlan(programme: string, mode: MockMode): MockPlan {
  const slots = targetSlots(programme, mode);
  const config = mockModes[mode];
  return {
    slots,
    composition: {
      targetCoreQuestions: config.coreCount,
      targetDomainQuestions: config.domainCount,
      coreQuestions: config.coreCount,
      domainQuestions: config.domainCount,
      fallbackQuestions: 0,
      fallbackReason: null,
    },
  };
}

export function drawBankPaper(programme: string, mode: MockMode, pools: ReadonlyMap<string, QuizQuestion[]>, prior: (string | Pick<QuizQuestion, 'id' | 'stem'>)[], total = mockModes[mode].count) {
  const { core, domain } = programmeCourses(programme);
  if (mode === 'mini_20' ? total !== mockModes.mini_20.count : !Number.isInteger(total) || total < partA.min || total > partA.max) {
    throw new Error('Invalid paper length.');
  }
  const targetCoreQuestions = mode === 'mini_20' ? mockModes.mini_20.coreCount : Math.round(total * partA.sectionIShare);
  const targetDomainQuestions = total - targetCoreQuestions;
  const seen = new SeenStems(prior.map(row => typeof row === 'string' ? row : row.stem));
  const ids = new Set(prior.flatMap(row => typeof row === 'string' ? [] : [row.id]));

  function draw(courses: BlueprintCourse[], count: number) {
    const queues = shuffle(courses).map(course => ({ course, pool: shuffle(pools.get(course.courseId) ?? []) }));
    const picked: QuizQuestion[] = [];
    // Give each course one turn per round until its unseen pool runs out.
    while (queues.length && picked.length < count) {
      const queue = queues.shift()!;
      const { course, pool } = queue;
      while (pool.length) {
        const q = pool.pop()!;
        if (q.courseId !== course.courseId || q.section !== course.section || ids.has(q.id) || seen.has(q.stem)) continue;
        seen.add(q.stem);
        ids.add(q.id);
        picked.push(q);
        break;
      }
      if (pool.length) queues.push(queue);
    }
    return picked;
  }

  const domainItems = draw(domain, targetDomainQuestions);
  const coreItems = draw(core, total - domainItems.length);
  if (coreItems.length + domainItems.length !== total) {
    throw new Error(`Not enough distinct unseen verified questions for this ${total}-question paper. Try course practice or AI generation. No questions were reserved.`);
  }
  const fallbackIds = coreItems.slice(targetCoreQuestions).map(q => q.id);
  return {
    questions: [...shuffle(coreItems), ...shuffle(domainItems)],
    composition: {
      targetCoreQuestions, targetDomainQuestions,
      coreQuestions: coreItems.length, domainQuestions: domainItems.length,
      fallbackQuestions: fallbackIds.length, fallbackIds,
      fallbackReason: fallbackIds.length
        ? `Computing Core replaced ${fallbackIds.length} Domain Core question${fallbackIds.length === 1 ? '' : 's'} because the programme had too few unseen bank questions.`
        : null,
    },
  };
}

export function chapterPlan(courseId: string, level: string): Slot[] {
  const course = courseCatalogue.find(c => c.courseId === courseId);
  if (!course || (level !== 'Mixed' && !bloomLevels.includes(level))) throw new Error('Choose a listed course and cognitive level.');
  return tagSlots(Array<BlueprintCourse>(5).fill(course), level === 'Mixed' ? bloomLevels : [level]);
}
