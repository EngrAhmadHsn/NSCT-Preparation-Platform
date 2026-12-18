import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adaptiveProfile, buildAdaptiveRollups, rankAdaptiveCandidates, recencyWeight, selectPractice, type AdaptiveEvidence } from '../src/lib/quiz/adaptive.ts';
import { questionDimensions, type QuizQuestion } from '../src/lib/quiz/types.ts';

const now = Date.parse('2026-12-15T00:00:00Z');
const earlier = '2026-12-01T00:00:00Z';
function question(id: string, competencyTag: string, expectedDifficulty: 'easy' | 'hard' = 'easy'): QuizQuestion {
  return { id, courseId: 'CORE01', courseName: 'Programming', section: 'I', stem: id, options: ['a', 'b', 'c', 'd'], answerIndex: 2,
    tags: { bloomLevel: 'Apply', gaTag: 'GA1', competencyTag, cloCode: 'CLO1', isAiArtifactReview: false, expectedDifficulty } };
}
function evidence(q: QuizQuestion, correct: boolean, count: number, finishedAt = new Date(now).toISOString()): AdaptiveEvidence[] {
  return Array.from({ length: count }, () => ({ attempt: { mode: 'practice', finishedAt }, item: { dimensions: questionDimensions(q, 'BS Computer Science'), answerSequence: 1, correct } }));
}
const weak = question('weak', 'Logic');
const strong = question('strong', 'Memory');

test('only confident course evidence can set difficulty, without review, mock or replay leakage', () => {
  const rows = evidence(weak, true, 4);
  const item = rows[0].item;
  for (const mode of ['review', 'mock'] as const) rows.push({ attempt: { mode, finishedAt: earlier }, item });
  rows.push({ attempt: rows[0].attempt, item: { ...item, answerSequence: 2 } });
  const profile = adaptiveProfile(rows, 'CORE01', now);
  assert.equal(profile.recommendedDifficulty, 'unknown');
  assert.equal(profile.rollups.find(row => row.dimensionType === 'course')?.attempted, 4);
  assert.equal(adaptiveProfile([...rows, ...evidence(question('hard', 'Logic', 'hard'), true, 1)], 'CORE01', now).recommendedDifficulty, 'hard');
  assert.equal(adaptiveProfile(evidence(weak, true, 6), 'CORE02', now).recommendedDifficulty, 'unknown');
  const unknown = buildAdaptiveRollups(evidence({ ...weak, tags: undefined }, false, 1), now);
  assert.deepEqual(unknown.map(row => row.dimensionType), ['course', 'programme_section']);
  assert.equal(unknown[0].difficulty, 'unknown');
});

test('local and older cloud counts combine once with recency applied at the same instant', () => {
  assert.equal(recencyWeight(earlier, now), 0.5);
  const cloud = buildAdaptiveRollups(evidence(weak, false, 5, earlier), Date.parse(earlier));
  const local = evidence(weak, true, 5);
  const profile = adaptiveProfile(local, 'CORE01', now, cloud);
  const row = profile.rollups.find(r => r.dimensionType === 'course')!;
  assert.equal(row.percentage, 50);
  assert.equal(row.weightedAttempted, 7.5);
  assert.equal(row.weightedCorrect, 5);
  assert.equal(profile.recommendedDifficulty, 'medium');
  assert.ok(row.lowerBound > 0 && row.lowerBound < 0.5);
  assert.equal(profile.rollups.find(r => r.dimensionType === 'clo')?.dimensionKey, 'CORE01:CLO1');
});

test('unseen weak skills precede strong ones and sparse untagged practice retains fixed order', () => {
  const profile = adaptiveProfile([...evidence(weak, false, 6), ...evidence(strong, true, 5)], 'CORE01', now);
  const hard = question('hard', 'Logic', 'hard');
  const seen = question('seen', 'Logic');
  const input = [strong, hard, seen, weak];
  assert.deepEqual(rankAdaptiveCandidates(input, profile, { seenIds: new Set(['seen']) }).map(q => q.id), ['weak', 'hard', 'strong', 'seen']);
  assert.deepEqual(selectPractice(input, profile).questions, input);
  assert.equal(selectPractice(Array(7).fill({ ...weak, tags: undefined }), profile).adapted, false);
  const pool = [...input, question('extra', 'Memory')];
  assert.equal(selectPractice(pool, profile).adapted, true);
  assert.deepEqual(selectPractice(pool).questions, pool);
});
