import assert from 'node:assert/strict';
import { test } from 'node:test';
import { learningRecords, learningPayload } from '../src/lib/db/evidence.ts';
import type { QuizAttemptRecord } from '../src/lib/db/database';

const legacy: QuizAttemptRecord = {
  id: 1, mode: 'practice', courseId: 'CORE01', startedAt: '2026-12-01T12:00:00Z', finishedAt: '2026-12-01T12:01:00Z',
  total: 1, correct: 1, items: [{ mcqId: 'q1', correct: true, chosen: 2, ms: 80 }],
};

test('legacy practice preserves unknown tags and excludes both types of mock', () => {
  assert.equal(learningRecords({ ...legacy, mode: 'mock' }), null);
  assert.equal(learningRecords({ ...legacy, mode: 'mock', courseId: 'CORE01' }), null);
  assert.equal(learningRecords({ ...legacy, courseId: ' MOCK ' }), null);
  assert.equal(learningRecords({ ...legacy, mockMode: 'mini_20' }), null);
  const { attempt, items } = learningRecords(legacy)!;
  assert.equal(attempt.clientAttemptId, learningRecords(legacy)!.attempt.clientAttemptId);
  assert.equal(attempt.ownerId, null);
  assert.equal(items[0].dimensions.difficulty, 'unknown');
  assert.equal(items[0].dimensions.section, 'unknown');
  assert.equal(attempt.percentage, 100);
});

test('only owned practice can sync and the serialized evidence omits private fields', () => {
  const { attempt, items } = learningRecords(legacy)!;
  assert.throws(() => learningPayload('a', attempt, items));
  const owned = { ...attempt, ownerId: 'a', imported: true, importBatchId: 'batch' };
  assert.throws(() => learningPayload('b', owned, items));
  assert.throws(() => learningPayload('a', owned, []));
  assert.throws(() => learningPayload('a', { ...owned, mode: 'review' }, items));
  assert.throws(() => learningPayload('a', owned, [{ ...items[0], dimensions: { ...items[0].dimensions, courseId: ' MOCK ' } }]));
  const extra = { ...items[0], stem: 'private', options: ['private'], correct_index: 2, apiKey: 'private', prompt: 'private' };
  const payload = learningPayload('a', owned, [extra]);
  assert.equal(payload.attempt.import_batch_id, 'batch');
  assert.equal(payload.items[0].correct, true);
  assert.doesNotMatch(JSON.stringify(payload), /private|chosen|stem|options|correct_index|apiKey|prompt/);
});
