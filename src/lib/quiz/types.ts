import type { SupplementTerm } from '../content/types';

export type DifficultyBucket = 'easy' | 'medium' | 'hard' | 'unknown';

export type MockMode = 'mini_20' | 'full';

export interface MockComposition {
  targetCoreQuestions: number;
  targetDomainQuestions: number;
  coreQuestions: number;
  domainQuestions: number;
  fallbackQuestions: number;
  fallbackReason: string | null;
  fallbackIds?: string[];
}

export interface QuizTags {
  bloomLevel: string;
  gaTag: string;
  competencyTag: string;
  cloCode: string;
  isAiArtifactReview: boolean;
  expectedDifficulty?: Exclude<DifficultyBucket, 'unknown'>;
}

export interface QuestionDimensions {
  courseId: string;
  section: 'I' | 'II' | 'unknown';
  programme: string | null;
  bloomLevel: string;
  competency: string;
  cloCode: string;
  difficulty: DifficultyBucket;
  isArtifactReview: boolean;
}

export function questionDimensions(question: QuizQuestion, programme: string | null = null): QuestionDimensions {
  return {
    courseId: question.courseId,
    section: question.section,
    programme,
    bloomLevel: question.tags?.bloomLevel ?? 'unknown',
    competency: question.tags?.competencyTag ?? 'unknown',
    cloCode: question.tags?.cloCode ?? 'unknown',
    difficulty: question.tags?.expectedDifficulty ?? 'unknown',
    isArtifactReview: question.tags?.isAiArtifactReview ?? false,
  };
}

export interface QuizQuestion {
  id: string;
  courseId: string;
  courseName: string;
  section: 'I' | 'II';
  stem: string;
  options: [string, string, string, string];
  answerIndex: number;
  explanation?: string;
  starterNote?: { title: string; heading: string; sourceRef: string };
  term?: SupplementTerm;
  tags?: QuizTags;
}

export interface QuizSession {
  sessionNonce: string;
  startedAt: string;
  questions: QuizQuestion[];
  mockMode?: MockMode;
  composition?: MockComposition;
}
