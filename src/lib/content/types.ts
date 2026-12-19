export type NoteKind = 'missing_topics' | 'updated_content' | 'legacy_idioms' | 'playlists';

export type SupplementTerm = 'midterm' | 'final-term';

export type SupplementCategory = 'quizzes-mcqs' | 'short-notes' | 'past-papers' | string;

export type SourceType = 'chapter' | 'handout' | 'note' | 'supplement' | 'syllabus';

export type AnswerConfidence = 'reviewed' | 'marker' | 'answer-key' | 'page-ref' | 'unknown';

export interface CourseClosingOutcome {
  id: string;
  text: string;
  taxonomy: string | null;
}

export interface ChapterEntry {
  n: number;
  lecture: number;
  file: string;
  url: string;
  bytes: number;
  pages: number;
  preview?: string;
}

export interface NoteEntry {
  slug: string;
  kind: NoteKind;
  title: string;
  path: string;
  sourceRef: string;
  bytes: number;
  priority: 'high' | 'normal';
}

export interface SupplementEntry {
  term: SupplementTerm;
  category: SupplementCategory;
  file: string;
  url: string;
  bytes: number;
  ext: string;
  indexed: boolean;
}

export interface CourseIndex {
  courseId: string;
  nsctTitle: string;
  programme: string;
  section: 'I' | 'II';
  appendix: string;
  creditHours: string;
  prerequisites: string;
  clos: CourseClosingOutcome[];
  outline: string;
  outlineTopics: string[];
  vuCode: string;
  vuTitle: string;
  folder: string;
  rawBaseUrl: string;
  handout: null | {
    kind: 'chapters' | 'full';
    file: string;
    url: string;
    bytes: number;
    pages: number;
  };
  chapters: ChapterEntry[];
  notes: NoteEntry[];
  supplements: SupplementEntry[];
  counts: {
    chapters: number;
    notes: number;
    supplements: number;
    mcqs: number;
    mcqsWithAnswer: number;
    chunks: number;
  };
}

export interface Chunk {
  id: string;
  text: string;
  sourceType: SourceType;
  sourceRef: string;
  page?: number;
  heading?: string;
}

export interface Mcq {
  id: string;
  tags?: import('../quiz/types').QuizTags;
  stem: string;
  options: [string, string, string, string];
  answerIndex: number | null;
  explanation?: string;
  source: string;
  term: SupplementTerm;
  answerConfidence: AnswerConfidence;
}

export interface CourseSummary {
  courseId: string;
  nsctTitle: string;
  programme: string;
  section: 'I' | 'II';
  vuCode: string;
  vuTitle: string;
  folder: string;
  hasHandout: boolean;
  counts: CourseIndex['counts'];
}

export interface ContentManifest {
  generatedAt: string;
  sourceRepo: string;
  rawBaseUrl: string;
  courseCount: number;
  totals: {
    chapters: number;
    notes: number;
    supplements: number;
    mcqs: number;
    mcqsWithAnswer: number;
    chunks: number;
    bytes: number;
  };
  courses: CourseSummary[];
}

export interface BuildReport {
  generatedAt: string;
  durationMs: number;
  extractor: 'pdftotext' | 'unpdf' | 'none';
  courses: Array<{
    courseId: string;
    chunks: number;
    mcqs: number;
    mcqsWithAnswer: number;
    unparsedPdfs: string[];
    rejectedMcqBlocks: number;
  }>;
  totals: {
    pdfsScanned: number;
    pdfsWithoutText: number;
    mcqBlocksSeen: number;
    mcqsKept: number;
    mcqsWithAnswer: number;
    mcqBlocksRejected: number;
  };
}
