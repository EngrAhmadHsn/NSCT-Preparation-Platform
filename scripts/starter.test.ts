import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { hasStarterPractice, loadStarterItems, unseenStarterQuestions } from '../src/lib/quiz/starter/index.ts';
import { shuffleAnswers } from '../src/lib/quiz/shuffle.ts';
import type { CourseIndex, Mcq } from '../src/lib/content/types';

for (const id of ['AI01', 'AI02', 'AI03']) {
  test(`${id}: six original, sourced items; answer shuffling and exposure history preserve identity`, async () => {
    assert.equal(hasStarterPractice(id), true);
    const items = await loadStarterItems(id);
    assert.equal(items.length, 6);
    assert.equal(new Set(items.map(q => q.id)).size, items.length);
    assert.equal(new Set(items.map(q => q.stem)).size, items.length);
    const root = new URL(`../public/content/courses/${id}/`, import.meta.url);
    const index: CourseIndex = JSON.parse(readFileSync(new URL('index.json', root), 'utf8'));
    const bank: Mcq[] = JSON.parse(readFileSync(new URL('mcqs.json', root), 'utf8'));
    const course = { courseId: id, courseName: index.nsctTitle, section: index.section };
    const delivered = shuffleAnswers(unseenStarterQuestions(course, items, []));
    for (const q of delivered) {
      const item = items.find(item => item.id === q.id)!;
      assert.ok(q.id.startsWith(`starter-${id}-`));
      assert.equal(q.options[q.answerIndex], item.answer);
      assert.equal(new Set(q.options.map(o => o.trim().toLowerCase())).size, 4);
      assert.ok(q.explanation && q.explanation.length > 25);
      assert.equal(q.term, undefined);
      assert.ok(!bank.some(m => m.id === q.id));
      const source = index.notes.find(note => note.sourceRef === item.starterNote.sourceRef);
      assert.equal(source?.title, item.starterNote.title);
      const note = readFileSync(new URL(`notes/${item.starterNote.sourceRef}`, root), 'utf8');
      assert.ok(note.split(/\r?\n/).some(line => line.replace(/^#+\s+/, '') === item.starterNote.heading), item.starterNote.heading);
    }
    assert.throws(() => unseenStarterQuestions(course, items, delivered), /No unseen/i);
    assert.equal(unseenStarterQuestions(course, items, [{ ...delivered[0], stem: 'Earlier wording' }]).length, 5);
  });
}

test('courses outside the pilot do not advertise a starter set', async () => {
  assert.equal(hasStarterPractice('CORE01'), false);
  assert.deepEqual(await loadStarterItems('CORE01'), []);
});
