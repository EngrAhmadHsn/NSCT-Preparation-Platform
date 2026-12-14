'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';

export function PdfViewer({ url, title, initialPage = 1 }: { url: string; title: string; initialPage?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const docRef = useRef<PDFDocumentProxy | null>(null);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);
  const [page, setPage] = useState(initialPage);
  const [pageInput, setPageInput] = useState(String(initialPage));
  const [numPages, setNumPages] = useState<number | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState(1.4);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: { promise: Promise<PDFDocumentProxy>; destroy: () => Promise<void> } | null = null;
    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          'pdfjs-dist/build/pdf.worker.min.mjs',
          import.meta.url,
        ).toString();
        loadingTask = pdfjs.getDocument({ url });
        const doc = await loadingTask.promise;
        if (cancelled) return;
        docRef.current = doc;
        setNumPages(doc.numPages);
        setStatus('ready');
      } catch (err) {
        if (!cancelled) {
          setStatus('error');
          setError(err instanceof Error ? err.message : 'Could not load this PDF.');
        }
      }
    })();
    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
      renderTaskRef.current = null;
      void loadingTask?.destroy();
      docRef.current = null;
    };
  }, [url]);

  useEffect(() => {
    if (status !== 'ready' || !docRef.current || !canvasRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const pdfPage: PDFPageProxy = await docRef.current!.getPage(page);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = pdfPage.getViewport({ scale });
        const canvas = canvasRef.current!;
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderTaskRef.current?.cancel();
        const task = pdfPage.render({ canvasContext: ctx, canvas, viewport });
        renderTaskRef.current = task;
        await task.promise;
        if (renderTaskRef.current === task) renderTaskRef.current = null;
      } catch (err) {
        const name = err instanceof Error ? err.name : '';
        if (!cancelled && name !== 'RenderingCancelledException') {
          setError('Could not render this page. Try the original file link below.');
        }
      }
    })();
    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
      renderTaskRef.current = null;
    };
  }, [page, scale, status]);

  function goTo(next: number): void {
    const clamped = Math.max(1, Math.min(numPages ?? next, next));
    setPage(clamped);
    setPageInput(String(clamped));
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1 || status !== 'ready'} onClick={() => goTo(page - 1)} aria-label="Previous page">
          <ChevronLeft /> Prev
        </Button>
        <Label htmlFor="pdf-page" className="sr-only">Page</Label>
        <Input
          id="pdf-page"
          className="w-20 tabular-nums"
          inputMode="numeric"
          value={pageInput}
          onChange={(e) => setPageInput(e.target.value)}
          onBlur={() => {
            const n = Number(pageInput);
            if (Number.isFinite(n)) goTo(Math.round(n));
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              const n = Number(pageInput);
              if (Number.isFinite(n)) goTo(Math.round(n));
              (e.target as HTMLInputElement).blur();
            }
          }}
        />
        <span className="text-sm text-muted-foreground tabular-nums" role="status">Page {page} of {numPages ?? '…'} — {title}</span>
        <Button variant="outline" size="sm" disabled={!numPages || page >= numPages || status !== 'ready'} onClick={() => goTo(page + 1)} aria-label="Next page">
          Next <ChevronRight />
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setScale((s) => Math.max(0.7, Math.round((s - 0.2) * 10) / 10))}>Zoom −</Button>
        <Button variant="ghost" size="sm" onClick={() => setScale((s) => Math.min(3, Math.round((s + 0.2) * 10) / 10))}>Zoom +</Button>
        <a className="ml-auto inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline" href={url} target="_blank" rel="noreferrer" aria-label={`Open original PDF: ${title} (opens in a new tab)`}>
          Open original <ExternalLink className="size-3.5" aria-hidden />
        </a>
      </div>
      {status === 'loading' ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status" aria-busy="true">
          <Loader2 className="animate-spin" /> Loading PDF pages…
        </p>
      ) : null}
      {status === 'error' || error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <div className="overflow-auto rounded-lg border border-border bg-muted/40 p-2">
        <canvas ref={canvasRef} className="mx-auto block min-h-[50dvh] w-full max-w-full" aria-label={`PDF page ${page} of ${title}. Use Open original for an accessible text version.`} />
      </div>
    </div>
  );
}
