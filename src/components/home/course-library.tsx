'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, BookOpen, Boxes, Braces, BrainCircuit, Cable, Cpu, Database, FileStack, GitFork, Network, Search, ShieldCheck } from 'lucide-react';

interface LibraryCourse {
  id: string;
  title: string;
  section: 'I' | 'II';
  programme: string;
  vuCode: string | null;
  vuTitle: string | null;
  hasHandout: boolean;
  chapters: number;
  notes: number;
  questions: number;
  starter: boolean;
}

const coreIcons = { CORE01: Braces, CORE02: Boxes, CORE03: Database, CORE04: GitFork, CORE05: ShieldCheck, CORE06: BrainCircuit, CORE07: Cable, CORE08: FileStack, CORE09: Cpu, CORE10: Network };
const sections = [
  { id: 'I', label: 'Computing Core', detail: 'Common to every candidate', weight: '75%' },
  { id: 'II', label: 'Domain Core', detail: 'Three courses for your programme', weight: '25%' },
] as const;

function CourseRow({ course }: { course: LibraryCourse }) {
  const Icon = coreIcons[course.id as keyof typeof coreIcons] ?? BookOpen;
  return (
    <li>
      <Link href={`/courses/${course.id}`} prefetch={false} className="course-row" aria-label={`${course.id} · ${course.title}`}>
        <span className="course-swatch" aria-hidden="true"><Icon /></span>
        <span className="course-entry">
          <span className="course-code">{course.id}{course.vuCode && <> · {course.vuCode}</>}{course.section === 'II' && <> · {course.programme}</>}</span>
          <span className="course-name">{course.title}</span>
          <span className="course-counts">
            {course.hasHandout ? `${course.chapters} chapters` : 'No handout'} · {course.notes} notes · {course.questions} verified questions{course.starter && ' · Starter practice available'}
          </span>
        </span>
        <ArrowUpRight className="course-arrow" aria-hidden="true" />
      </Link>
    </li>
  );
}

export function CourseLibrary({ courses }: { courses: LibraryCourse[] }) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'all' | LibraryCourse['section']>('all');
  const term = query.trim().toLowerCase();
  const matches = courses.filter(c => (scope === 'all' || c.section === scope) &&
    [c.title, c.id, c.programme, c.vuCode, c.vuTitle].some(value => value?.toLowerCase().includes(term)));

  return (
    <section className="course-library" aria-labelledby="library-h">
      <div className="library-heading">
        <h2 id="library-h">Course library</h2>
        <span className="library-total" role="status" aria-atomic="true">{matches.length === courses.length ? `${courses.length} courses` : `${matches.length} of ${courses.length} courses`}</span>
      </div>
      <search className="course-search">
        <Search aria-hidden="true" />
        <label className="sr-only" htmlFor="find-course">Find a course by title, code, or programme</label>
        <input id="find-course" type="search" placeholder="Find a course, code or programme…" value={query} onChange={event => setQuery(event.target.value)} />
      </search>
      <div className="library-filters" role="group" aria-label="Filter by exam section">
        <button type="button" aria-pressed={scope === 'all'} onClick={() => setScope('all')}>All courses</button>
        {sections.map(s => <button key={s.id} type="button" aria-pressed={scope === s.id} onClick={() => setScope(s.id)}>{s.label}</button>)}
      </div>
      {sections.map(s => {
        const list = matches.filter(c => c.section === s.id);
        return list.length > 0 && (
          <section key={s.id} className="library-group" aria-labelledby={`section-${s.id}`}>
            <div className="group-heading">
              <div><h3 id={`section-${s.id}`}>{s.label}</h3><p>Section {s.id} · {s.detail}</p></div>
              <span>{s.weight} of Part A</span>
            </div>
            <ul className="course-list">{list.map(course => <CourseRow course={course} key={course.id} />)}</ul>
          </section>
        );
      })}
      {matches.length === 0 && (
        <div className="empty-library">
          <h3>No courses match your filters.</h3>
          <p>Try a different title or code, or search across both exam sections.</p>
          <button type="button" className="text-link" onClick={() => { setQuery(''); setScope('all'); document.getElementById('find-course')?.focus(); }}>Clear filters <ArrowUpRight aria-hidden="true" /></button>
        </div>
      )}
    </section>
  );
}
