'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Flag, MessageSquareWarning } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { hasCloudConfig, submitFeedbackReport, trackEvent, type FeedbackSubmission } from '@/lib/supabase';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';

type Category = FeedbackSubmission['category'];
type ReportContext = { courseCode?: string; questionId?: string; number?: number };
type FeedbackContextValue = { open: (trigger: HTMLElement, context?: ReportContext) => void };
const FeedbackContext = createContext<FeedbackContextValue | null>(null);
const categories: Array<{ value: Category; label: string }> = [
  { value: 'wrong_answer', label: 'Wrong answer' },
  { value: 'broken_ui', label: 'Broken UI' },
  { value: 'too_easy_or_out_of_scope', label: 'Too easy / out of scope' },
  { value: 'other', label: 'Other bug' },
];

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [report, setReport] = useState<{ trigger: HTMLElement; context?: ReportContext }>();
  const [cooldown, setCooldown] = useState(false);
  const submitting = useRef(false);
  const open = useCallback((trigger: HTMLElement, context?: ReportContext) => setReport({ trigger, context }), []);
  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown(false), 10_000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);
  return <FeedbackContext.Provider value={{ open }}>
    {children}
    {report && <FeedbackDialog context={report.context} cooldown={cooldown} close={() => setReport(undefined)}
      restoreFocus={() => report.trigger.focus()} send={async payload => {
        if (submitting.current || cooldown) return false;
        submitting.current = true;
        try {
          await submitFeedbackReport(payload);
          setCooldown(true);
          void trackEvent('feedback_submitted');
          return true;
        } finally {
          submitting.current = false;
        }
      }} />}
  </FeedbackContext.Provider>;
}

function useFeedback(): FeedbackContextValue {
  const value = useContext(FeedbackContext);
  if (!value) throw new Error('useFeedback must be used inside FeedbackProvider.');
  return value;
}

export function FeedbackTrigger() {
  const { open } = useFeedback();
  if (!hasCloudConfig) return null;
  return <Button size="sm" variant="ghost" onClick={event => open(event.currentTarget)}><MessageSquareWarning /> Report a problem</Button>;
}

export function ReportQuestion({ courseCode, questionId, number }: ReportContext) {
  const { open } = useFeedback();
  if (!hasCloudConfig) return null;
  return <Button type="button" size="icon" variant="ghost" aria-label={`Report question ${number ?? ''}`}
    onClick={event => open(event.currentTarget, { courseCode, questionId, number })}><Flag /></Button>;
}

function FeedbackDialog({ context, cooldown, close, restoreFocus, send }: {
  context?: ReportContext; cooldown: boolean; close: () => void; restoreFocus: () => void;
  send: (payload: FeedbackSubmission) => Promise<boolean>;
}) {
  const { user } = useAuth();
  const [category, setCategory] = useState<Category>(context ? 'wrong_answer' : 'other');
  const [notes, setNotes] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'thanks' | 'error'>('idle');

  async function submit() {
    setState('sending');
    try {
      const sent = await send({
        user_id: user?.id ?? null,
        category,
        course_code: context?.courseCode ?? null,
        question_id: context?.questionId ?? null,
        question_preview: context?.number ? `Question ${context.number}` : null,
        page_url: window.location.origin + window.location.pathname,
        notes: notes.trim() || null,
        device_info: `${window.innerWidth}x${window.innerHeight} ${navigator.userAgent}`,
      });
      setState(sent ? 'thanks' : 'idle');
    } catch {
      setState('error');
    }
  }

  return <Dialog open onOpenChange={open => { if (!open) close(); }}>
    <DialogContent className="grid-cols-[minmax(0,1fr)]" onCloseAutoFocus={event => { event.preventDefault(); restoreFocus(); }}>
      {state === 'thanks' ? <>
        <DialogHeader className="pr-8"><DialogTitle>Thanks! Report logged.</DialogTitle><DialogDescription>You can return to your study session.</DialogDescription></DialogHeader>
        <Button onClick={close}>Done</Button>
      </> : <>
        <DialogHeader className="pr-8">
          <DialogTitle>Report a problem</DialogTitle>
          <DialogDescription>We include this page’s address and browser details. Leave out question text, answers and private information.</DialogDescription>
        </DialogHeader>
        {context && <p className="text-sm font-semibold wrap-anywhere">{context.courseCode} · Question {context.number ?? context.questionId}</p>}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Report category">
          {categories.map(item => <Button key={item.value} type="button" size="sm" variant={category === item.value ? 'default' : 'outline'}
            className="rounded-full" aria-pressed={category === item.value} onClick={() => setCategory(item.value)}>{item.label}</Button>)}
        </div>
        <div className="grid gap-1">
          <Label htmlFor="feedback-notes">Details (optional)</Label>
          <Textarea id="feedback-notes" maxLength={1000} placeholder="Describe what happened…" value={notes} onChange={event => setNotes(event.target.value)} />
        </div>
        {state === 'error' && <p role="alert" className="text-sm text-destructive">Could not send the report. Check your connection and try again.</p>}
        {cooldown && <p role="status" className="text-sm">Please wait 10 seconds between reports.</p>}
        <Button onClick={() => void submit()} disabled={cooldown || state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Submit report'}</Button>
      </>}
    </DialogContent>
  </Dialog>;
}
