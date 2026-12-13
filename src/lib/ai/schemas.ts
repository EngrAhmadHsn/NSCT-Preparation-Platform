import { z } from 'zod';

export const mcqGenerationSchema = z.object({
  questions: z
    .array(
      z.object({
        stem: z.string(),
        options: z.array(z.string()).length(4),
        answerIndex: z.number().int().min(0).max(3),
        explanation: z.string(),
      }),
    )
    .min(1)
    .max(20),
});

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
