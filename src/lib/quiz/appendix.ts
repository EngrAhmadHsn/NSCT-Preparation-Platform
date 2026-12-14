import appendix from '../../../content-src/nsct-courses.json' with { type: 'json' };
import { partA } from './nsct-blueprint.ts';

export interface BlueprintCourse {
  courseId: string;
  courseName: string;
  section: 'I' | 'II';
  programme: string;
  sourcePage: number;
  clos: { id: string; text: string; taxonomy: string | null }[];
}

export const courseCatalogue: BlueprintCourse[] = appendix.courses.map(c => ({
  courseId: c.courseId, courseName: c.nsctTitle, section: c.section === 'I' ? 'I' : 'II',
  programme: c.programme, sourcePage: c.sourcePage, clos: c.clos,
}));

export function programmeCourses(name: string) {
  const core = courseCatalogue.filter(c => c.section === 'I');
  const domain = courseCatalogue.filter(c => c.section === 'II' && c.programme === name);
  if (core.length !== partA.coreCount || domain.length !== partA.domainCount) {
    throw new Error('Select an NSCT programme with three Domain Core courses.');
  }
  return { core, domain };
}
