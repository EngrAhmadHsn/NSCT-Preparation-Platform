import { competencies, gaTags } from './nsct-blueprint.ts';
import type { QuizQuestion } from './types';

export interface ScoreRow { label: string; correct: number; total: number }
interface CourseRow extends ScoreRow { courseId?: string }
export interface ScoreProfile {
  total: ScoreRow;
  sections: ScoreRow[];
  courses: CourseRow[];
  graduateAttributes: ScoreRow[];
  competencies: ScoreRow[];
  untagged: number;
}

export function scoreProfile(questions: QuizQuestion[], answers: Record<string, number | null>): ScoreProfile {
  const row = (label: string): ScoreRow => ({ label, correct: 0, total: 0 });
  const group = (labels: string[]) => new Map(labels.map(label => [label, row(label)]));
  const total = row('Total score');
  const sections = group(['I', 'II']);
  const courses = new Map<string, CourseRow>();
  const gas = group(gaTags);
  const skills = group(competencies);
  let untagged = 0;
  for (const q of questions) {
    const course = courses.get(q.courseId) ?? { ...row(`${q.courseId} · ${q.courseName}`), courseId: q.courseId };
    courses.set(q.courseId, course);
    const rows = [total, sections.get(q.section)!, course];
    const ga = q.tags && gas.get(q.tags.gaTag);
    const skill = q.tags && skills.get(q.tags.competencyTag);
    if (ga && skill) rows.push(ga, skill); else untagged++;
    for (const r of rows) {
      r.total++;
      if (answers[q.id] === q.answerIndex) r.correct++;
    }
  }
  return { total, sections: [...sections.values()], courses: [...courses.values()], graduateAttributes: [...gas.values()], competencies: [...skills.values()], untagged };
}
