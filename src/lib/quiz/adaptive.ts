import type { LearningAttemptRecord, LearningItemRecord, LearningMode } from '../db/database.ts';
import type { DifficultyBucket, QuestionDimensions, QuizQuestion } from './types.ts';
import { questionDimensions } from './types.ts';

export type AdaptiveDimensionType = 'course' | 'competency' | 'bloom' | 'clo' | 'programme_section';

export interface AdaptiveRollup {
  dimensionType: AdaptiveDimensionType;
  dimensionKey: string;
  difficulty: DifficultyBucket;
  attempted: number;
  correct: number;
  percentage: number;
  weightedAttempted: number;
  weightedCorrect: number;
  confidence: number;
  lowerBound: number;
  lastSeenAt: string;
}

export interface AdaptiveEvidence {
  attempt: Pick<LearningAttemptRecord, 'mode' | 'finishedAt'> | { mode: LearningMode | 'mock'; finishedAt: string };
  item: Pick<LearningItemRecord, 'dimensions' | 'correct' | 'answerSequence'>;
}

export interface AdaptiveProfile {
  rollups: AdaptiveRollup[];
  attempted: number;
  correct: number;
  percentage: number | null;
  recommendedDifficulty: DifficultyBucket;
  readiness: 'developing' | 'building' | 'ready';
  confidence: number;
  weakDimensions: AdaptiveRollup[];
}

const HALF_LIFE_DAYS = 14;
const MINIMUM_CONFIDENT_ITEMS = 5;
const Z = 1.96;

export function recencyWeight(createdAt: string, now: number, halfLifeDays = HALF_LIFE_DAYS): number {
  const ageDays = Math.max(0, (now - Date.parse(createdAt)) / 86_400_000);
  return 2 ** (-ageDays / halfLifeDays);
}

export function wilsonLowerBound(correct: number, attempted: number): number {
  if (attempted === 0) return 0;
  const p = correct / attempted;
  const denominator = 1 + (Z * Z) / attempted;
  const centre = p + (Z * Z) / (2 * attempted);
  const margin = Z * Math.sqrt((p * (1 - p) + (Z * Z) / (4 * attempted)) / attempted);
  return Math.max(0, (centre - margin) / denominator);
}

export function dimensionKeys(dimension: QuestionDimensions): Array<[AdaptiveDimensionType, string]> {
  return [
    ['course', dimension.courseId],
    ['competency', dimension.competency === 'unknown' ? 'unknown' : `${dimension.courseId}:${dimension.competency}`],
    ['bloom', dimension.bloomLevel === 'unknown' ? 'unknown' : `${dimension.courseId}:${dimension.bloomLevel}`],
    ['clo', dimension.cloCode === 'unknown' ? 'unknown' : `${dimension.courseId}:${dimension.cloCode}`],
    ['programme_section', dimension.programme && dimension.section !== 'unknown' ? `${dimension.programme}:${dimension.section}` : 'unknown'],
  ].filter(([, key]) => key !== 'unknown') as Array<[AdaptiveDimensionType, string]>;
}

export function buildAdaptiveRollups(evidence: AdaptiveEvidence[], now = Date.now()): AdaptiveRollup[] {
  const grouped = new Map<string, AdaptiveRollup>();
  for (const row of evidence) {
    if (row.item.answerSequence !== 1 || row.attempt.mode === 'review' || row.attempt.mode === 'mock' || row.item.dimensions.courseId === 'MOCK') continue;
    const { difficulty } = row.item.dimensions;
    for (const [dimensionType, dimensionKey] of dimensionKeys(row.item.dimensions)) {
      const key = `${dimensionType}:${dimensionKey}:${difficulty}`;
      const rollup = grouped.get(key) ?? { dimensionType, dimensionKey, difficulty, attempted: 0, correct: 0, percentage: 0, weightedAttempted: 0, weightedCorrect: 0, confidence: 0, lowerBound: 0, lastSeenAt: row.attempt.finishedAt };
      const weight = recencyWeight(row.attempt.finishedAt, now);
      rollup.attempted++;
      if (row.item.correct) rollup.correct++;
      rollup.weightedAttempted += weight;
      if (row.item.correct) rollup.weightedCorrect += weight;
      if (row.attempt.finishedAt > rollup.lastSeenAt) rollup.lastSeenAt = row.attempt.finishedAt;
      grouped.set(key, rollup);
    }
  }
  return [...grouped.values()].map(row => {
    const referenceWeight = recencyWeight(row.lastSeenAt, now);
    return { ...row, weightedAttempted: row.weightedAttempted / referenceWeight, weightedCorrect: row.weightedCorrect / referenceWeight,
      percentage: Math.round(row.correct / row.attempted * 10000) / 100, confidence: Math.min(1, row.attempted / MINIMUM_CONFIDENT_ITEMS),
      lowerBound: wilsonLowerBound(row.correct, row.attempted) };
  });
}

export function adaptiveProfile(evidence: AdaptiveEvidence[], courseId: string, now = Date.now(), cloud: AdaptiveRollup[] = []): AdaptiveProfile {
  const local = buildAdaptiveRollups(evidence, now);
  const relevant = (row: AdaptiveRollup) => row.dimensionType === 'course' ? row.dimensionKey === courseId
    : row.dimensionType === 'programme_section' || row.dimensionKey.startsWith(`${courseId}:`);
  const combined = new Map<string, AdaptiveRollup>();
  for (const row of [...cloud.filter(relevant), ...local.filter(relevant)]) {
    const key = `${row.dimensionType}:${row.dimensionKey}:${row.difficulty}`;
    const existing = combined.get(key);
    if (!existing) {
      const decay = recencyWeight(row.lastSeenAt, now);
      combined.set(key, { ...row, weightedAttempted: row.weightedAttempted * decay, weightedCorrect: row.weightedCorrect * decay });
    } else {
      existing.attempted += row.attempted;
      existing.correct += row.correct;
      const decay = recencyWeight(row.lastSeenAt, now);
      existing.weightedAttempted += row.weightedAttempted * decay;
      existing.weightedCorrect += row.weightedCorrect * decay;
      if (row.lastSeenAt > existing.lastSeenAt) existing.lastSeenAt = row.lastSeenAt;
      existing.percentage = Math.round(existing.correct / existing.attempted * 10000) / 100;
      existing.confidence = Math.min(1, existing.attempted / MINIMUM_CONFIDENT_ITEMS);
      existing.lowerBound = wilsonLowerBound(existing.correct, existing.attempted);
    }
  }
  const rollups = [...combined.values()];
  const course = rollups.filter(row => row.dimensionType === 'course');
  const attempted = course.reduce((sum, row) => sum + row.attempted, 0);
  const correct = course.reduce((sum, row) => sum + row.correct, 0);
  const weightedAttempted = course.reduce((sum, row) => sum + row.weightedAttempted, 0);
  const weightedCorrect = course.reduce((sum, row) => sum + row.weightedCorrect, 0);
  const accuracy = weightedAttempted ? weightedCorrect / weightedAttempted : 0.5;
  const eligible = attempted >= MINIMUM_CONFIDENT_ITEMS;
  const tagged = rollups.filter(row => row.dimensionType !== 'course' && row.dimensionType !== 'programme_section' && row.attempted >= MINIMUM_CONFIDENT_ITEMS);
  return {
    rollups, attempted, correct, percentage: attempted ? Math.round(correct / attempted * 10000) / 100 : null,
    recommendedDifficulty: !eligible ? 'unknown' : accuracy < 0.55 ? 'easy' : accuracy < 0.78 ? 'medium' : 'hard',
    readiness: accuracy < 0.55 ? 'developing' : accuracy < 0.78 ? 'building' : 'ready',
    confidence: eligible ? Math.min(1, weightedAttempted / 15) : 0,
    weakDimensions: tagged.filter(row => row.lowerBound < 0.55).sort((a, b) => a.lowerBound - b.lowerBound),
  };
}

function candidateWeakness(question: QuizQuestion, profile: AdaptiveProfile, programme: string | null): number {
  const keys = dimensionKeys(questionDimensions(question, programme));
  const relevant = profile.weakDimensions.filter(row => keys.some(([type, key]) => row.dimensionType === type && row.dimensionKey === key));
  return relevant.reduce((score, row) => score + 1 - row.lowerBound, 0);
}

function difficultyDistance(candidate: DifficultyBucket, preferred: DifficultyBucket): number {
  if (candidate === 'unknown' || preferred === 'unknown') return 0.25;
  const levels: DifficultyBucket[] = ['easy', 'medium', 'hard'];
  return Math.abs(levels.indexOf(candidate) - levels.indexOf(preferred));
}

export function rankAdaptiveCandidates(questions: QuizQuestion[], profile: AdaptiveProfile, options: { programme?: string | null; seenIds?: ReadonlySet<string>; limit?: number } = {}): QuizQuestion[] {
  const seenIds = options.seenIds ?? new Set<string>();
  return [...questions].sort((a, b) => {
    const aSeen = Number(seenIds.has(a.id));
    const bSeen = Number(seenIds.has(b.id));
    if (aSeen !== bSeen) return aSeen - bSeen;
    const weakness = candidateWeakness(b, profile, options.programme ?? null) - candidateWeakness(a, profile, options.programme ?? null);
    if (weakness) return weakness;
    return difficultyDistance(questionDimensions(a, options.programme ?? null).difficulty, profile.recommendedDifficulty) - difficultyDistance(questionDimensions(b, options.programme ?? null).difficulty, profile.recommendedDifficulty);
  }).slice(0, options.limit ?? questions.length);
}

export function selectPractice(questions: QuizQuestion[], profile?: AdaptiveProfile, options: { programme?: string | null; limit?: number; seenIds?: ReadonlySet<string> } = {}) {
  const tagged = questions.filter(question => dimensionKeys(questionDimensions(question, options.programme ?? null)).some(([type]) => type !== 'course' && type !== 'programme_section'));
  const adapted = Boolean(profile && profile.attempted >= MINIMUM_CONFIDENT_ITEMS && tagged.length >= MINIMUM_CONFIDENT_ITEMS);
  return { questions: adapted ? rankAdaptiveCandidates(tagged, profile!, options).concat(questions.filter(question => !tagged.includes(question))).slice(0, options.limit ?? questions.length) : [...questions].slice(0, options.limit ?? questions.length), adapted };
}

export { MINIMUM_CONFIDENT_ITEMS, HALF_LIFE_DAYS };
