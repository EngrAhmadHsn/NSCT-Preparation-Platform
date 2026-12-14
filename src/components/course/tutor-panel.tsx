'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import { KeyRound, Loader2, Send, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { createChatTransport } from '@/lib/ai/client';
import { hasByok, useSettings } from '@/lib/settings/store';
import { tutorSystemPrompt } from '@/lib/ai/tutor';
import { recordUsage } from '@/lib/ai/usage';
import { useCourseSearch } from '@/lib/retrieval/useSearch';
import { buildContext, estimateTokens, type CitedChunk } from '@/lib/retrieval/types';
import { saveChatThread, deleteChatThread } from '@/lib/db/mutations';
import { ByokDialog } from '@/components/settings/byok-dialog';
import { useChatThreads } from '@/lib/db/queries';
import type { CourseIndex } from '@/lib/content/types';
import type { TutorMessage } from '@/lib/ai/chat';
import { Markdown } from '@/components/markdown';

const ACTIONS = [
  'Summarize the key formulas and concepts I must know',
  'Explain legacy vs. updated syllabus for this topic',
  'Quiz me on this lecture one question at a time',
] as const;

export function TutorPanel({ course, scopeRef, scopeLabel }: { course: CourseIndex; scopeRef?: string; scopeLabel: string }) {
  const ready = hasByok(useSettings().byok);
  const search = useCourseSearch(course.courseId);
  const threads = useChatThreads(course.courseId);
  const [input, setInput] = useState('');
  const [lastResults, setLastResults] = useState<CitedChunk[]>([]);
  const [prepError, setPrepError] = useState<string | null>(null);
  const [threadId, setThreadId] = useState<number | undefined>(undefined);
  const [showPreview, setShowPreview] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | undefined>(undefined);
  const logRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);

  const transport = useMemo(() => createChatTransport(), []);

  const chat = useChat<TutorMessage>({
    transport,
    onFinish: ({ message, isError }) => {
      const usage = message.metadata?.totalUsage;
      if (usage && !isError) void recordUsage('tutor', usage);
      void persist(message);
    },
  });

  async function persist(last: TutorMessage): Promise<void> {
    const messages = [...chat.messages.filter((m) => m.id !== last.id), last];
    if (messages.length === 0) return;
    const title = messages.find((m) => m.role === 'user')?.parts.map((p) => ('text' in p ? p.text : '')).join(' ').slice(0, 60) || 'Tutor chat';
    const id = await saveChatThread({ id: threadId, courseId: course.courseId, scope: scopeLabel, title, messages: messages as TutorMessage[], updatedAt: new Date().toISOString() });
    setThreadId(id);
  }

  function openThread(id: number | undefined, messages: TutorMessage[]): void {
    if (chat.status === 'streaming' || chat.status === 'submitted') return;
    chat.setMessages(messages);
    setThreadId(id);
    setConfirmDeleteId(undefined);
    setLastResults([]);
    stickRef.current = true;
  }

  function newChat(): void {
    if (chat.status === 'streaming' || chat.status === 'submitted') return;
    chat.setMessages([]);
    setThreadId(undefined);
    setLastResults([]);
    setInput('');
    setConfirmDeleteId(undefined);
    stickRef.current = true;
  }

  async function removeThread(id: number | undefined): Promise<void> {
    if (id === undefined) return;
    await deleteChatThread(id);
    setConfirmDeleteId(undefined);
    if (id === threadId) newChat();
  }

  const messageCount = chat.messages.length;
  const lastTextLength = chat.messages.length > 0 ? chat.messages[chat.messages.length - 1].parts.reduce((n, part) => n + ('text' in part ? part.text.length : 0), 0) : 0;

  useEffect(() => {
    const el = logRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  }, [messageCount, lastTextLength, chat.status]);

  useEffect(() => {
    const el = logRef.current;
    if (!el) return;
    const onScroll = (): void => {
      stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  async function send(text: string): Promise<void> {
    const clean = text.trim();
    if (!clean || chat.status === 'submitted' || chat.status === 'streaming') return;
    setPrepError(null);
    let results: CitedChunk[] = [];
    try {
      await search.ensureIndex();
      results = await search.search(clean, { sourceRef: scopeRef, tokenBudget: 6000, limit: 6 });
      if (results.length === 0) results = await search.fallbackSearch(clean, { sourceRef: scopeRef, tokenBudget: 6000, limit: 6 });
    } catch {
      try {
        results = await search.fallbackSearch(clean, { sourceRef: scopeRef });
      } catch {
        results = [];
      }
    }
    setLastResults(results);
    setInput('');
    await chat.sendMessage(
      { text: clean },
      { body: { system: tutorSystemPrompt(course.nsctTitle, results, scopeLabel) } },
    );
  }

  const contextText = buildContext(lastResults);
  const contextTokens = lastResults.reduce((sum, r) => sum + estimateTokens(r.chunk.text), 0);

  return (
    <section aria-labelledby="tutor-h" className="grid gap-3 rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="tutor-h" className="font-semibold">AI tutor</h2>
        <Badge variant="secondary">Scope: {scopeLabel}</Badge>
        {!ready ? <Badge variant="warning">Add an API key to chat</Badge> : null}
      </div>
      <p className="text-sm text-muted-foreground">
        Answers come only from this course’s chapters and notes. If nothing matches, the tutor says <em>Not in your sources.</em>
      </p>

      <div className="flex flex-wrap gap-2">
        {ACTIONS.map((label) => (
          <Button key={label} size="sm" variant="outline" disabled={!ready || chat.status === 'streaming'} onClick={() => { setInput(label); document.getElementById('tutor-input')?.focus(); }}>
            <Sparkles /> {label}
          </Button>
        ))}
      </div>

      <div ref={logRef} className="grid max-h-96 gap-3 overflow-y-auto rounded-md bg-muted/40 p-3" role="log" aria-live="polite" aria-label="Tutor conversation">
        {chat.messages.length === 0 ? <p className="text-sm text-muted-foreground">Ask a question about {scopeLabel}. The tutor will ask a guiding question first instead of giving the answer away.</p> : null}
        {chat.messages.map((m) => (
          <div key={m.id} className={m.role === 'user' ? 'justify-self-end' : 'justify-self-start'}>
            <p className="mb-0.5 text-xs font-medium text-muted-foreground">{m.role === 'user' ? 'You' : 'Tutor'}</p>
            <div className={m.role === 'user' ? 'rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground' : 'rounded-lg bg-card px-3 py-2 text-sm shadow-none'}>
              {m.parts.map((part, i) =>
                part.type === 'text' ? (
                  <span key={i}><Markdown>{part.text}</Markdown></span>
                ) : null,
              )}
            </div>
          </div>
        ))}
        {chat.status === 'streaming' || chat.status === 'submitted' ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="animate-spin" /> Thinking…</p>
        ) : null}
        {chat.error ? <p role="alert" className="text-sm text-destructive">{chat.error.message}</p> : null}
      </div>

      {lastResults.length > 0 ? (
        <div className="grid gap-1">
          <p className="text-xs font-medium text-muted-foreground">Sources used for the last answer</p>
          <ul className="flex flex-wrap gap-1.5">
            {lastResults.map((r, i) => (
              <li key={r.chunk.id}>
                <Badge variant="outline">[{i + 1}] {r.chunk.sourceRef}{r.chunk.page ? ` p.${r.chunk.page}` : ''}</Badge>
              </li>
            ))}
          </ul>
          <button type="button" className="inline-flex min-h-11 items-center justify-self-start text-sm text-primary underline-offset-4 hover:underline" onClick={() => setShowPreview((v) => !v)} aria-expanded={showPreview}>
            {showPreview ? 'Hide' : 'Show'} context preview (~{contextTokens} tokens sent)
          </button>
          {showPreview ? <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-md bg-muted p-3 text-xs">{contextText}</pre> : null}
        </div>
      ) : null}

      {prepError ? <p role="alert" className="text-sm text-destructive">{prepError}</p> : null}
      {search.status === 'error' && search.error ? <p className="text-xs text-muted-foreground">Local search fell back to on-device keyword matching. ({search.error})</p> : null}

      <form
        className="grid gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
      >
        <Label htmlFor="tutor-input">Ask the tutor</Label>
        <div className="flex gap-2">
          <Textarea
            id="tutor-input"
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send(input);
              }
            }}
            placeholder={ready ? `e.g. Explain loops in ${course.nsctTitle}…` : 'Add your API key to enable the tutor'}
            disabled={!ready}
            aria-describedby={!ready ? 'tutor-needs-key' : undefined}
          />
          <Button type="submit" disabled={!ready || !input.trim() || chat.status === 'streaming'} aria-label="Send message">
            <Send /> Send
          </Button>
        </div>
        {!ready ? (
          <p id="tutor-needs-key" className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <KeyRound className="size-4" aria-hidden /> Tutor needs your API key.
            <ByokDialog triggerLabel="Add API key" />
          </p>
        ) : null}
      </form>

      {threads.length > 0 ? (
        <div className="grid gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-muted-foreground">Saved chats on this device</p>
            <Button size="sm" variant="outline" onClick={newChat} disabled={chat.status === 'streaming'}>New chat</Button>
          </div>
          <ul className="grid gap-1">
            {threads.slice(0, 5).map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-2 text-sm">
                <button
                  type="button"
                  className="min-h-11 min-w-0 flex-1 cursor-pointer text-left hover:underline"
                  onClick={() => openThread(t.id, t.messages as TutorMessage[])}
                  aria-current={t.id !== undefined && t.id === threadId ? 'true' : undefined}
                >
                  <span className="block truncate">{t.title} <span className="text-muted-foreground">· {new Date(t.updatedAt).toLocaleDateString()}</span></span>
                </button>
                {confirmDeleteId === t.id ? (
                  <>
                    <span role="alert" className="text-sm text-destructive">Delete this chat?</span>
                    <Button size="sm" variant="destructive" onClick={() => void removeThread(t.id)}>Yes, delete</Button>
                    <Button size="sm" variant="outline" onClick={() => setConfirmDeleteId(undefined)}>Keep</Button>
                  </>
                ) : (
                  <Button size="sm" variant="ghost" onClick={() => setConfirmDeleteId(t.id)} aria-label={`Delete chat: ${t.title}`}>Delete</Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
