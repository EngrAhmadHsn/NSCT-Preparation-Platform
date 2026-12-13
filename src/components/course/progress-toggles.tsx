'use client';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { setChapterDone, setNoteRead } from '@/lib/db/mutations';
import { useCourseProgress } from '@/lib/db/queries';
import { cn } from '@/lib/utils';

export function ChapterToggle({ courseId, sourceRef, done }: { courseId: string; sourceRef: string; done: boolean }) {
  return (
    <Button
      size="sm"
      variant={done ? 'default' : 'outline'}
      aria-pressed={done}
      onClick={() => void setChapterDone(courseId, sourceRef, !done)}
    >
      <Check className={cn('size-4', done ? '' : 'opacity-40')} /> {done ? 'Done' : 'Mark done'}
    </Button>
  );
}

export function NoteToggle({ courseId, notePath, read }: { courseId: string; notePath: string; read: boolean }) {
  return (
    <Button
      size="sm"
      variant={read ? 'default' : 'outline'}
      aria-pressed={read}
      onClick={() => void setNoteRead(courseId, notePath, !read)}
    >
      <Check className={cn('size-4', read ? '' : 'opacity-40')} /> {read ? 'Read' : 'Mark read'}
    </Button>
  );
}

export function useProgress(courseId: string) {
  return useCourseProgress(courseId);
}
