import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { applyReview, verifyReviewedBank } from './lib/reviewed-answers.ts';
import { isReviewedMcq, usableMcqs } from '../src/lib/content/client.ts';
import type { Mcq } from '../src/lib/content/types';
import { courseCatalogue } from '../src/lib/quiz/appendix.ts';
import { resolveReviewQuestions, toQuestion } from '../src/lib/quiz/bank.ts';
import { scoreProfile } from '../src/lib/quiz/score.ts';
import { shuffleAnswers } from '../src/lib/quiz/shuffle.ts';
import type { QuizQuestion } from '../src/lib/quiz/types';

function bank(courseId: string): Mcq[] {
  const file = new URL(`../public/content/courses/${courseId}/mcqs.json`, import.meta.url);
  return JSON.parse(readFileSync(file, 'utf8'));
}

const arraySource: Mcq = {
  id: 'CORE01:supplements-midterm-quizzes-mcqs-cs201-midterm-solved-quiz-1-fall-2014:1',
  stem: 'What will be the size of following array? int arr[29];',
  options: ['0', '30 PAGE 105-106', '29', '28'], answerIndex: 1, answerConfidence: 'page-ref',
  source: 'supplements/midterm/quizzes-mcqs/CS201_Midterm_Solved_Quiz_1_Fall_2014.pdf', term: 'midterm',
};

test('a page citation is not a key; rebuilding restores 29 elements and rejects shifted source IDs', () => {
  const corrected = applyReview(arraySource);
  assert.deepEqual(corrected, bank('CORE01').find(q => q.id === arraySource.id));
  assert.deepEqual(corrected.options, ['0', '30', '29', '28']);
  assert.equal(corrected.answerIndex, 2);
  assert.throws(() => applyReview({ ...arraySource, stem: 'How many elements are in arr[30]?' }), /review this question again/);
  assert.throws(() => applyReview({ ...arraySource, options: ['0', '30', '28', '29'] }), /review this question again/);
  for (const answerConfidence of ['page-ref', 'marker', 'answer-key'] as const) {
    const fresh = { ...arraySource, id: 'CORE01:new:1', answerConfidence };
    assert.equal(applyReview(fresh).answerIndex, null);
    assert.equal(usableMcqs([fresh]).length, 0);
  }
});

test('a valid-looking but wrong index or an edited distractor fails bank verification', () => {
  const items = bank('CORE01');
  const item = items.find(q => q.id === arraySource.id)!;
  for (const change of [{ answerIndex: 1 }, { answerIndex: 1.5 }, { answerConfidence: 'marker' as const }, { stem: 'An unrelated question' }]) {
    const errors: string[] = [];
    verifyReviewedBank('CORE01', items.map(q => q === item ? { ...q, ...change } : q), message => errors.push(message));
    assert.match(errors.join('\n'), /differs from review/);
  }
  assert.equal(isReviewedMcq({ ...item, options: ['0', '30', '29', ' 29 '] }), false);
  assert.equal(isReviewedMcq({ ...item, options: ['0', '30', '29', 'Both A and C'] }), false);
});

test('all course keys match the reviewed content and score by answer text after shuffling', () => {
  const errors: string[] = [];
  const questions = courseCatalogue.flatMap(course => {
    const items = bank(course.courseId);
    verifyReviewedBank(course.courseId, items, err => errors.push(err));
    return items.filter(isReviewedMcq).map(item => toQuestion(course, item));
  });
  assert.deepEqual(errors, []);
  assert.ok(questions.length > 0);
  const shuffled = shuffleAnswers(questions);
  const answers: Record<string, number> = {};
  for (const [i, q] of shuffled.entries()) {
    const original = questions[i];
    answers[q.id] = q.options.indexOf(original.options[original.answerIndex]);
    assert.equal(answers[q.id], q.answerIndex, q.id);
  }
  assert.equal(scoreProfile(shuffled, answers).total.correct, questions.length);
  for (const q of shuffled) answers[q.id] = (answers[q.id] + 1) % 4;
  assert.equal(scoreProfile(shuffled, answers).total.correct, 0);
});

test('known factual corrections agree across past-paper copies', () => {
  const cases = [
    ['CORE04', 'A queue is a data structure', 'inserted at the back and removed from the front.'],
    ['CORE09', 'Which register indicates the length of the page table', 'Page-table length register (PTLR)'],
    ['CE01', 'every possible octal digit', '3-bit'],
    ['CORE10', 'What is the running time of counting sort', 'O(n+k)'],
  ];
  for (const [courseId, stem, answer] of cases) {
    const copies = bank(courseId).filter(isReviewedMcq).filter(q => q.stem.includes(stem));
    assert.ok(copies.length, stem);
    for (const q of copies) assert.equal(q.options[q.answerIndex], answer, q.id);
  }
  assert.equal(usableMcqs(bank('BI03')).length, 0);
});

test('reviews use the current key even for saved exposures; withdrawn cards cannot reappear', async () => {
  const current = bank('CORE01');
  const old: QuizQuestion = { ...arraySource, courseId: 'CORE01', courseName: 'Programming Fundamentals', section: 'I', answerIndex: 1 };
  const retired = { ...old, id: current.find(q => q.answerIndex === null)!.id };
  const starter = { ...old, id: 'starter-AI01-item', courseId: 'AI01', term: undefined };
  const ai = { ...old, id: 'I-CORE01-session-1', term: undefined };
  const saved = [retired, old, starter, ai];
  const due = saved.map(q => ({ mcqId: q.id, courseId: q.courseId }));
  const loaded: string[] = [];
  const result = await resolveReviewQuestions(due, saved, async id => { loaded.push(id); return current; });
  assert.deepEqual(loaded, ['CORE01']);
  assert.deepEqual(result.map(q => q.id), [old.id, starter.id, ai.id]);
  assert.equal(result[0].options[result[0].answerIndex], '29');
  assert.deepEqual(result.slice(1), [starter, ai]);
  assert.deepEqual(await resolveReviewQuestions(due.slice(0, 1), [retired], async () => current), []);
});
