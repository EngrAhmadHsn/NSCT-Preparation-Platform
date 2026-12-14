import { ReviewPanel } from '@/components/review/review-panel';

export const dynamic = 'force-static';

export default function ReviewPage() {
  return (
    <main id="main" tabIndex={-1} className="mx-auto grid w-full max-w-4xl gap-6 px-4 py-8 outline-none">
      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Review deck</h1>
        <p className="text-muted-foreground">Spaced repetition for everything you miss. The only number that matters is today’s due count.</p>
      </div>
      <ReviewPanel courseId={null} />
    </main>
  );
}
