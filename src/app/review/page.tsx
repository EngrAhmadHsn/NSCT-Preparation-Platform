import { ReviewPanel } from '@/components/review/review-panel';

export const dynamic = 'force-static';

export default function ReviewPage() {
  return (
    <main id="main" tabIndex={-1} className="study-page study-page--narrow">
      <header className="study-intro">
        <h1>Review deck</h1>
        <p>Revisit the questions you missed or marked for another look. Your next review depends on how well you remembered each answer.</p>
      </header>
      <ReviewPanel courseId={null} />
    </main>
  );
}
