import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isReviewedMcq } from '../../src/lib/content/client.ts';
import type { Mcq } from '../../src/lib/content/types';

type Review = {
  sourceHash: string;
  answer: string;
  stem?: string;
  options?: Mcq['options'];
};

const reviews: Record<string, Review> = JSON.parse(
  readFileSync(new URL('../../content-src/reviewed-answers.json', import.meta.url), 'utf8'),
);

export function questionHash({ stem, options }: Pick<Mcq, 'stem' | 'options'>) {
  return createHash('sha256').update(JSON.stringify([stem, ...options])).digest('base64url');
}

// PDF annotations are extraction hints, not permission to grade a question.
export function applyReview(item: Mcq): Mcq {
  const review = reviews[item.id];
  if (!review) return { ...item, answerIndex: null, answerConfidence: 'unknown' };
  if (questionHash(item) !== review.sourceHash) {
    throw new Error(`${item.id}: source stem or options changed; review this question again`);
  }
  const options = review.options ?? item.options;
  const result: Mcq = {
    ...item, stem: review.stem ?? item.stem, options,
    answerIndex: options.indexOf(review.answer), answerConfidence: 'reviewed',
  };
  if (!isReviewedMcq(result)) throw new Error(`${item.id}: invalid reviewed question or missing answer text`);
  return result;
}

export function verifyReviewedBank(courseId: string, items: Mcq[], fail: (message: string) => void) {
  const ids = new Set<string>();
  const answers = new Map<string, string>();
  const normalize = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');
  for (const item of items) {
    if (!item.id.startsWith(`${courseId}:`) || ids.has(item.id)) fail(`${item.id}: wrong course or duplicate ID`);
    ids.add(item.id);
    const review = reviews[item.id];
    if (!review) {
      if (item.answerIndex !== null || item.answerConfidence !== 'unknown') fail(`${item.id}: unreviewed answer`);
      continue;
    }
    const expectedHash = review.stem && review.options ? questionHash({ stem: review.stem, options: review.options }) : review.sourceHash;
    if (!isReviewedMcq(item) || questionHash(item) !== expectedHash || item.options[item.answerIndex] !== review.answer) {
      fail(`${item.id}: published question or key differs from review`);
      continue;
    }
    const key = JSON.stringify([normalize(item.stem), ...item.options.map(normalize).sort()]);
    const answer = normalize(review.answer);
    if (answers.has(key) && answers.get(key) !== answer) fail(`${item.id}: conflicting answers for equivalent choices`);
    answers.set(key, answer);
  }
  for (const id of Object.keys(reviews)) {
    if (id.startsWith(`${courseId}:`) && !ids.has(id)) fail(`${id}: reviewed question missing from bank`);
  }
}
