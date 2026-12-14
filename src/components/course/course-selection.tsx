'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

const ChapterScope = createContext<readonly [string | null, (sourceRef: string | null) => void] | null>(null);

export function CourseSelectionProvider({ children }: { children: ReactNode }) {
  const scope = useState<string | null>(null);
  return <ChapterScope.Provider value={scope}>{children}</ChapterScope.Provider>;
}

export function useChapterScope() {
  const scope = useContext(ChapterScope);
  if (!scope) throw new Error('Chapter selection requires a course page.');
  return scope;
}
