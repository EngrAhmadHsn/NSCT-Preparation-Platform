import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { ContentManifest, CourseIndex } from './types';

const cache = new Map<string, unknown>();

function readJson<T>(rel: string): T {
  const hit = cache.get(rel);
  if (hit) return hit as T;
  const raw = readFileSync(path.join(process.cwd(), 'public', 'content', rel), 'utf8');
  const parsed = JSON.parse(raw) as T;
  cache.set(rel, parsed);
  return parsed;
}

export function getManifest(): ContentManifest {
  return readJson('manifest.json');
}
export function getCourseIndex(courseId: string): CourseIndex {
  return readJson(`courses/${courseId}/index.json`);
}

export type Framework = {
  source: string;
  exam: {
    name: string;
    totalMinutes: number;
    parts: Array<{
      id: string;
      title: string;
      minutes: number;
      questionCount?: { min: number; max: number };
      wordRange?: [number, number];
      marks?: number;
      scoring?: string;
      mode?: string;
    }>;
    codeLanguages: string[];
    standardAssumptions: string[];
    notAssessed: string[];
    resultReporting: string[];
  };
  sectionI: {
    title: string;
    weightOfPartA: number;
    courseWeightEach: number;
    courseCount: number;
    courses: Array<{ courseId: string; title: string; vuCode: string | null }>;
  };
  sectionII: {
    title: string;
    weightOfPartA: number;
    courseWeightEach: number;
    courseCount: number;
    programmes: Array<{
      name: string;
      paperCode: string;
      courseIds: string[];
      courses: Array<{ courseId: string; title: string; vuCode: string | null }>;
    }>;
  };
  cognitiveLevels: Array<{ level: string; share: number; typicalStem: string }>;
  graduateAttributes: Array<{
    id: string;
    attribute: string;
    mappedPlo: string;
    assessedMainlyThrough: string;
    share: number;
  }>;
  blueprintMatrix: Array<Record<string, number | string>>;
  competencies: string[];
  questionStructure: Record<string, string>;
  questionWritingGuidelines: string[];
  questionTags: string[];
  partB: {
    title: string;
    marks: number;
    wordRange: [number, number];
    gaAttainmentLevel: number;
    criteria: Array<{
      id: string;
      title: string;
      ga: string;
      weight: number;
      indicators: Array<{ id: string; text: string }>;
    }>;
    bands: Array<{ min: number; max: number; name: string }>;
    levelRules: Record<string, unknown>;
  };
};

export function getFramework(): Framework {
  return readJson('framework.json');
}
export function getPartBText(name: string): string {
  return readFileSync(path.join(process.cwd(), 'public', 'content', 'part-b', name), 'utf8');
}
