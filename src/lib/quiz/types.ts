import type { SupplementTerm } from '../content/types';

export interface QuizTags {
  bloomLevel: string;
  gaTag: string;
  competencyTag: string;
  cloCode: string;
  isAiArtifactReview: boolean;
  expectedDifficulty?: 'easy' | 'medium' | 'hard';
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
}
