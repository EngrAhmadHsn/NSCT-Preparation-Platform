import type { ReviewCardRecord } from '@/lib/db/database';

export type Rating = 0 | 1 | 2 | 3; // again, hard, good, easy

export function nextIntervalDays(card: ReviewCardRecord | null, rating: Rating): number {
  if (!card || card.intervalDays <= 0) return rating === 0 ? 0 : rating === 1 ? 1 : rating === 2 ? 3 : 7;
  if (rating === 0) return 0;
  if (rating === 1) return Math.max(1, Math.round(card.intervalDays * 1.2));
  if (rating === 2) return Math.max(1, Math.round(card.intervalDays * card.ease));
  return Math.max(1, Math.round(card.intervalDays * card.ease * 1.3));
}

export function formatInterval(days: number): string {
  if (days <= 0) return '10 min';
  if (days === 1) return '1 day';
  if (days < 30) return `${days} days`;
  const months = Math.round((days / 30) * 10) / 10;
  return `${months} mo`;
}

export function applyRating(card: ReviewCardRecord | null, courseId: string, mcqId: string, rating: Rating): ReviewCardRecord {
  const now = new Date();
  const intervalDays = nextIntervalDays(card, rating);
  const ease = card ? Math.max(1.3, card.ease + (rating === 3 ? 0.15 : rating === 1 ? -0.15 : 0)) : 2.5;
  const due = new Date(now);
  if (intervalDays <= 0) due.setMinutes(due.getMinutes() + 10);
  else due.setDate(due.getDate() + intervalDays);
  return {
    mcqId,
    courseId,
    ease,
    intervalDays,
    reps: rating === 0 ? 0 : (card?.reps ?? 0) + 1,
    lapses: rating === 0 ? (card?.lapses ?? 0) + 1 : (card?.lapses ?? 0),
    dueAt: due.toISOString(),
    lastReviewedAt: now.toISOString(),
  };
}
