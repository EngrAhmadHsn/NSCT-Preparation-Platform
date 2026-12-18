'use client';

import { useRef, useState } from 'react';
import { Copy, Download, MessageCircle } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { Button } from '@/components/ui/button';
import { withBase } from '@/lib/content/client';
import type { MockMode } from '@/lib/quiz/types';
import { trackEvent } from '@/lib/supabase';

type ShareScoreCardProps = {
  mode: MockMode;
  source: 'ai' | 'bank';
  programme: string;
  score: number;
  total: number;
  fallbackQuestions: number;
};

const paper = '#e7edf4';

export function ShareScoreCard({ mode, source, programme, score, total, fallbackQuestions }: ShareScoreCardProps) {
  const { profile } = useAuth();
  const capture = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<'download' | 'copy' | null>(null);
  const [message, setMessage] = useState('');
  const [manualCopy, setManualCopy] = useState('');
  const initials = profile?.full_name.trim().split(/\s+/).slice(0, 2)
    .map(part => Array.from(part)[0]?.toUpperCase()).join('') || 'NC';
  const exam = mode === 'mini_20' ? 'Mini-Mock' : 'Full Mock';
  const origin = source === 'ai' ? 'AI blueprint' : 'Verified bank';
  const result = `${score}/${total}`;
  const percentage = `${Math.round(score / total * 100)}%`;
  const fallback = fallbackQuestions > 0 ? ` · ${fallbackQuestions} Computing Core ${fallbackQuestions === 1 ? 'fallback' : 'fallbacks'}` : '';

  function shareText() {
    return `I scored ${result} (${percentage}) on the NSCT 2027 ${exam} for ${programme}. ${origin}${fallback}\n${window.location.origin}${withBase('/')}`;
  }

  async function save(action: 'download' | 'copy') {
    setBusy(action);
    setMessage('');
    setManualCopy('');
    try {
      if (action === 'copy') {
        await navigator.clipboard.writeText(shareText());
        setMessage('Score and link copied.');
      } else {
        const { toPng } = await import('html-to-image');
        if (!capture.current) return;
        const png = await toPng(capture.current, { backgroundColor: paper, pixelRatio: 2, skipFonts: true });
        if (!png.startsWith('data:image/png;base64,')) throw new Error('Invalid PNG');
        const link = document.createElement('a');
        link.download = 'nsct-2027-score.png';
        link.href = png;
        link.click();
        setMessage('Score card download started.');
      }
      void trackEvent('card_shared', { source });
    } catch {
      if (action === 'copy') {
        setManualCopy(shareText());
        setMessage('Couldn’t access the clipboard. Select and copy the text below.');
      } else {
        setMessage('Couldn’t create the PNG. Try again or copy your score as text.');
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-label="Share your score" className="grid min-w-0 items-center gap-4 border-t border-border pt-4 md:grid-cols-[1.2fr_1fr]">
      <div ref={capture} className="grid min-w-0 gap-4 rounded-lg p-5 text-[#1c313a] sm:p-6" style={{ backgroundColor: paper }}>
        <div className="flex items-center justify-between gap-2 border-b border-[#254a68] pb-3 text-[#254a68]">
          <p className="font-[Georgia,serif] text-xl font-bold">NSCT Prep 2027</p>
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#254a68] text-sm font-bold text-white">{initials}</span>
        </div>
        <div>
          <p className="font-semibold">{exam}</p>
          <p className="text-sm">{programme}</p>
        </div>
        <p className="flex flex-wrap items-baseline gap-x-4 font-semibold tabular-nums">
          <span className="text-4xl tracking-tight text-[#254a68] sm:text-5xl">{result}</span>
          <span className="border-b-4 border-[#e9be6c] text-xl">{percentage}</span>
        </p>
        <p className="text-sm">{origin}{fallback}</p>
      </div>
      <div className="grid min-w-0 gap-3">
        <h3 className="font-semibold">Share your score</h3>
        <p className="text-sm text-muted-foreground">The image uses initials only. WhatsApp and copied text include your score and a link to NSCT Prep.</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={busy !== null} onClick={() => void save('download')}>
            <Download aria-hidden="true" />{busy === 'download' ? 'Creating PNG…' : 'Download PNG'}
          </Button>
          <Button type="button" variant="outline" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(shareText())}`, '_blank', 'noopener,noreferrer')}>
            <MessageCircle aria-hidden="true" />WhatsApp<span className="sr-only"> (opens in a new tab)</span>
          </Button>
          <Button type="button" variant="outline" disabled={busy !== null} onClick={() => void save('copy')}>
            <Copy aria-hidden="true" />{busy === 'copy' ? 'Copying…' : 'Copy text'}
          </Button>
        </div>
        <p role="status" className="text-sm text-muted-foreground empty:hidden">{message}</p>
        {manualCopy && <textarea aria-label="Score and link to copy" readOnly value={manualCopy} rows={4} onFocus={event => event.target.select()} className="w-full rounded-md border border-input bg-card p-2" />}
      </div>
    </section>
  );
}
