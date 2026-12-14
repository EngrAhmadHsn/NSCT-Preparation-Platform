'use client';

import { useCallback, useRef, useState } from 'react';
import { BookOpen, FileText, StickyNote } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { fetchNoteText } from '@/lib/content/client';
import type { CourseIndex } from '@/lib/content/types';
import { useChapterScope } from './course-selection';
import { PdfViewer } from '@/components/pdf-viewer';
import { Markdown } from '@/components/markdown';
import { ChapterToggle, NoteToggle } from './progress-toggles';
import { useCourseProgress } from '@/lib/db/queries';

type Selection =
  | { kind: 'chapter'; file: string; url: string; title: string; sourceRef: string; page?: number }
  | { kind: 'handout'; url: string; title: string; page?: number; key: string }
  | { kind: 'note'; path: string; title: string; sourceRef: string };

export function Reader({ course }: { course: CourseIndex }) {
  const [, selectChapter] = useChapterScope();
  const progress = useCourseProgress(course.courseId);
  const chaptersDone = new Set(progress?.chaptersDone ?? []);
  const notesRead = new Set(progress?.notesRead ?? []);
  const [sel, setSel] = useState<Selection | null>(null);
  const [noteText, setNoteText] = useState<string | null>(null);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [noteLoading, setNoteLoading] = useState(false);
  const viewerRef = useRef<HTMLDivElement>(null);

  const scrollToViewer = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      viewerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  async function openNote(path: string, title: string, sourceRef: string): Promise<void> {
    selectChapter(null);
    setSel({ kind: 'note', path, title, sourceRef });
    scrollToViewer();
    setNoteText(null);
    setNoteError(null);
    setNoteLoading(true);
    try {
      setNoteText(await fetchNoteText(path));
    } catch (err) {
      setNoteError(err instanceof Error ? err.message : 'Could not load this note.');
    } finally {
      setNoteLoading(false);
    }
  }

  const doneCount = chaptersDone.size + notesRead.size;
  const totalCount = course.chapters.length + course.notes.length;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="grid content-start gap-6">
        <p role="status" className="rounded-md border border-border bg-card px-3 py-2 text-sm">
          <span className="font-medium tabular-nums">{doneCount} of {totalCount} done</span>
          <span className="text-muted-foreground"> — mark chapters and notes as you finish them.</span>
        </p>
        {course.handout ? (
          <section aria-labelledby="handout-h">
            <h2 id="handout-h" className="mb-2 flex items-center gap-2 font-semibold">
              <BookOpen className="size-4" /> Full handout
            </h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="min-h-11 cursor-pointer rounded-md border border-border bg-card px-3 py-2 text-left text-sm hover:bg-accent"
                onClick={() => { selectChapter(null); setSel({ kind: 'handout', url: course.handout!.url, title: `${course.vuCode} handout`, key: course.courseId }); scrollToViewer(); }}
              >
                Open handout ({course.handout.pages} pages)
              </button>
            </div>
          </section>
        ) : (
          <p className="rounded-md border border-border bg-card p-3 text-sm text-muted-foreground">
            No VU handout for this course — use the study notes and supplements below.
          </p>
        )}

        {course.chapters.length > 0 ? (
          <section aria-labelledby="chapters-h">
            <h2 id="chapters-h" className="mb-2 font-semibold">Chapters ({course.chapters.length})</h2>
            <ol className="grid gap-1.5">
              {course.chapters.map((ch) => (
                <li key={ch.file} className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2">
                  <button
                    type="button"
                    className="min-h-11 min-w-0 flex-1 cursor-pointer text-left text-sm hover:underline"
                    onClick={() => { selectChapter(ch.file); setSel({ kind: 'chapter', file: ch.file, url: ch.url, title: `Chapter ${ch.n} (Lecture ${ch.lecture})`, sourceRef: ch.file }); scrollToViewer(); }}
                  >
                    <span className="font-medium">Ch. {ch.n}</span>
                    <span className="text-muted-foreground"> · Lecture {ch.lecture}{ch.pages ? ` · ${ch.pages} pp.` : ''}{ch.preview ? ` · ${ch.preview}` : ''}</span>
                  </button>
                  <ChapterToggle courseId={course.courseId} sourceRef={ch.file} done={chaptersDone.has(ch.file)} />
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {course.notes.length > 0 ? (
          <section aria-labelledby="notes-h">
            <h2 id="notes-h" className="mb-2 font-semibold">Study notes ({course.notes.length})</h2>
            <ul className="grid gap-1.5">
              {course.notes.map((n) => (
                <li key={n.slug} className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2">
                  <button
                    type="button"
                    className="min-h-11 min-w-0 flex-1 cursor-pointer text-left text-sm hover:underline"
                    onClick={() => void openNote(n.path, n.title, n.sourceRef)}
                  >
                    <span className="flex flex-wrap items-center gap-1.5">
                      {n.priority === 'high' ? <Badge variant="warning">High priority</Badge> : null}
                      <Badge variant="outline">{n.kind.replaceAll('_', ' ')}</Badge>
                    </span>
                    <span className="mt-0.5 block">{n.title}</span>
                  </button>
                  <NoteToggle courseId={course.courseId} notePath={n.path} read={notesRead.has(n.path)} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      <div ref={viewerRef} className="grid scroll-mt-32 content-start gap-3">
        {sel === null ? (
          <div className="rounded-lg border border-dashed border-border p-6 text-sm text-muted-foreground">
            <FileText className="mb-2 size-5" aria-hidden />
            Pick a chapter, the full handout, or a study note to read it here. PDFs stream from the course repository; notes render as Markdown.
          </div>
        ) : sel.kind === 'note' ? (
          <article className="rounded-lg border border-border bg-card p-5">
            <h3 className="mb-3 flex items-center gap-2 font-semibold"><StickyNote className="size-4" /> {sel.title}</h3>
            {noteLoading ? (
              <div role="status" aria-label="Loading note" className="grid gap-2" aria-busy="true">
                <span className="sr-only">Loading note…</span>
                <span aria-hidden className="h-4 w-3/4 animate-pulse rounded bg-muted" />
                <span aria-hidden className="h-4 w-full animate-pulse rounded bg-muted" />
                <span aria-hidden className="h-4 w-5/6 animate-pulse rounded bg-muted" />
                <span aria-hidden className="h-4 w-2/3 animate-pulse rounded bg-muted" />
              </div>
            ) : null}
            {noteError ? <p role="alert" className="text-sm text-destructive">{noteError}</p> : null}
            {noteText ? <Markdown>{noteText}</Markdown> : null}
          </article>
        ) : (
          <PdfViewer key={sel.kind === 'handout' ? sel.key : sel.file} url={sel.url} title={sel.title} initialPage={sel.page ?? 1} />
        )}
      </div>
    </div>
  );
}
