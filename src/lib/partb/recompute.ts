import type { PartBJudge } from '@/lib/ai/schemas';
import type { Framework } from '@/lib/content/server';

export interface RecomputedCriterion {
  id: string;
  title: string;
  weight: number;
  ga: string;
  level: number;
  cappedLevel: number;
  marks: number;
  modelMarks: number;
  modelLevel: number;
  technicalError: string | null;
  discrepancy: boolean;
  feedback: string;
  indicators: Array<{ id: string; present: boolean; evidence: string }>;
}

export interface Recomputed {
  criteria: RecomputedCriterion[];
  total: number;
  modelTotal: number;
  band: string;
  modelBand: string;
  gaAttained: Record<string, boolean>;
  modelGaAttained: Record<string, boolean>;
  gaByCriterion: Record<string, boolean>;
}

export function bandFor(total: number, bands: Framework['partB']['bands']): string {
  const band = bands.find((b) => total >= b.min && total <= b.max);
  return band?.name ?? 'Not yet competent';
}

export function recompute(judge: PartBJudge, framework: Framework): Recomputed {
  const byId = new Map(judge.criteria.map((c) => [c.id, c]));
  const criteria: RecomputedCriterion[] = framework.partB.criteria.map((spec) => {
    const judged = byId.get(spec.id);
    const modelLevel = judged?.level ?? 0;
    const cappedLevel = judged?.technical_error ? Math.min(modelLevel, 3) : modelLevel;
    const marks = Math.round(((spec.weight * cappedLevel) / 4) * 100) / 100;
    return {
      id: spec.id,
      title: spec.title,
      weight: spec.weight,
      ga: spec.ga,
      level: cappedLevel,
      cappedLevel,
      marks,
      modelMarks: judged?.marks ?? 0,
      modelLevel,
      technicalError: judged?.technical_error ?? null,
      discrepancy: Math.abs(marks - (judged?.marks ?? 0)) > 0.01 || cappedLevel !== modelLevel,
      feedback: judged?.feedback ?? '',
      indicators: judged?.indicators ?? [],
    };
  });
  const total = criteria.reduce((sum, c) => sum + c.marks, 0);
  const gaByCriterion: Record<string, boolean> = {};
  for (const c of criteria) {
    if (!c.ga.startsWith('GA')) continue;
    gaByCriterion[c.ga] = (gaByCriterion[c.ga] ?? false) || c.level >= framework.partB.gaAttainmentLevel;
  }
  const gaAttained: Record<string, boolean> = {
    GA1: criteria.find((c) => c.id === 'C1')?.level !== undefined ? (criteria.find((c) => c.id === 'C1')!.level >= framework.partB.gaAttainmentLevel) : false,
    GA2: criteria.find((c) => c.id === 'C2')!.level >= framework.partB.gaAttainmentLevel,
    GA3: criteria.find((c) => c.id === 'C3')!.level >= framework.partB.gaAttainmentLevel,
    GA4: criteria.find((c) => c.id === 'C4')!.level >= framework.partB.gaAttainmentLevel,
  };
  return {
    criteria,
    total: Math.round(total * 100) / 100,
    modelTotal: judge.total,
    band: bandFor(total, framework.partB.bands),
    modelBand: judge.band,
    gaAttained,
    modelGaAttained: judge.ga_attained as unknown as Record<string, boolean>,
    gaByCriterion,
  };
}
