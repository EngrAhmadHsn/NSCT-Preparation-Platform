import type * as React from 'react';
import { cn } from '@/lib/utils';
export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn('flex min-h-20 w-full rounded-md border border-input bg-card px-3 py-2 text-base shadow-none transition-colors placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50', className)} {...props} />;
}
