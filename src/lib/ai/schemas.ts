import { z } from 'zod';
import { bloomLevels, competencies, gaTags } from '../quiz/nsct-blueprint.ts';

const text = z.string().trim().min(1);
const choiceKey = (value: string) => value.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
export const mcqSchema = z.strictObject({
  id: text.describe('The exact id of the requested question slot.'),
  section: z.enum(['I', 'II']).describe('The requested computing core (I) or programme domain (II) section.'),
  courseName: text.describe('Official course title supplied with the slot.'),
  questionStem: text.describe('A concrete workplace scenario or artifact followed by one standalone question.'),
  options: z.array(text).length(4).refine(a => new Set(a.map(choiceKey)).size === 4, 'Four distinct options required')
    .describe('Four distinct, unlettered choices, with one best answer and three plausible distractors.'),
  correctOptionIndex: z.number().int().min(0).max(3).describe('Zero-based index of the single best answer before shuffling.'),
  bloomLevel: z.enum(bloomLevels).describe('Assigned cognitive level of the item.'),
  gaTag: z.enum(gaTags).describe('Single assigned Seoul Accord graduate attribute.'),
  competencyTag: z.enum(competencies).describe('One official industry competency actually tested by this scenario.'),
  cloCode: text.describe('Exact code of the most relevant learning outcome from this course appendix.'),
  expectedDifficulty: z.enum(['easy', 'medium', 'hard']).describe('Setter estimate of the difficulty, not a measured pilot result.'),
  isAiArtifactReview: z.boolean().describe('True only when the student inspects a concrete AI-produced artifact.'),
  explanation: text.describe('Briefly justify the key and reject the distractors by content, never by option letter or position.'),
});
export const mcqGenerationSchema = z.strictObject({
  questions: z.array(mcqSchema).min(1).max(8).describe('One question per requested slot, each slot id used once.'),
});

export class InvalidQuizBatchError extends Error {}

export const partBJudgeSchema = z.object({
  student_id: z.string(),
  discipline_stated: z.string().nullable(),
  criteria: z.array(
    z.object({
      id: z.string(),
      indicators: z.array(
        z.object({
          id: z.string(),
          present: z.boolean(),
          evidence: z.string(),
        }),
      ),
      technical_error: z.string().nullable(),
      level: z.number().int().min(0).max(4),
      marks: z.number(),
      feedback: z.string(),
    }),
  ),
  total: z.number(),
  band: z.string(),
  ga_attained: z.object({
    GA1: z.boolean(),
    GA2: z.boolean(),
    GA3: z.boolean(),
    GA4: z.boolean(),
  }),
  flags: z.object({
    off_topic: z.boolean(),
    examiner_directed: z.boolean(),
    copied_share_pct: z.number(),
    low_confidence: z.boolean(),
  }),
});

export const OBJECT_SCHEMAS = {
  mcq: mcqGenerationSchema,
  'partb-judge': partBJudgeSchema,
} as const;

export type ObjectKind = keyof typeof OBJECT_SCHEMAS;

export function isObjectKind(value: string): value is ObjectKind {
  return Object.hasOwn(OBJECT_SCHEMAS, value);
}

export type McqGeneration = z.infer<typeof mcqGenerationSchema>;
export type PartBJudge = z.infer<typeof partBJudgeSchema>;
