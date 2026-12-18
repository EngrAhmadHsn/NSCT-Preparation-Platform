import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chapterPlan, mockPlan } from '../src/lib/quiz/plan.ts';
import { partA } from '../src/lib/quiz/nsct-blueprint.ts';
import { courseCatalogue } from '../src/lib/quiz/appendix.ts';
import { SeenStems, stemKey } from '../src/lib/quiz/novelty.ts';
import { mcqGenerationSchema } from '../src/lib/ai/schemas.ts';
import { generateQuestions, samplePassages } from '../src/lib/quiz/generate.ts';
import { shuffleAnswers } from '../src/lib/quiz/shuffle.ts';
import { scoreProfile } from '../src/lib/quiz/score.ts';
import { fixtureResponse } from './lib/quiz-fixture.ts';
import type { Chunk } from '../src/lib/content/types';
import { readFileSync } from 'node:fs';

const programme = 'BS Computer Science';
const chapter = 'chapters/Chapter_01_Lecture_01.pdf';
const courseChunks = async (id: string): Promise<Chunk[]> => JSON.parse(readFileSync(new URL(`../public/content/courses/${id}/chunks.json`, import.meta.url), 'utf8'));

for (const kind of ['chapter', 'mock'] as const) {
  test(`two consecutive ${kind} generations exclude all previous stems, even when the provider repeats one`, async () => {
    const plan = () => kind === 'mock' ? mockPlan(programme, 60) : chapterPlan('CORE01', 'Mixed');
    const scope = kind === 'mock' ? null : chapter;
    const first = await generateQuestions(plan(), scope, crypto.randomUUID(), [], { chunks: courseChunks, request: async ({ prompt }) => fixtureResponse(prompt) });
    const previous = first.map(q => ({ stem: q.stem, courseId: q.courseId, sourceRef: scope }));
    let retries = 0;
    const second = await generateQuestions(plan(), scope, crypto.randomUUID(), previous, { chunks: courseChunks, request: async ({ prompt }) => {
      const p = JSON.parse(prompt);
      assert.ok(!('avoidStems' in p) && !('coveredScenarios' in p));
      assert.ok(previous.every(q => !prompt.includes(q.stem)), 'previous questions must stay on-device even on retries');
      if (scope) assert.ok(p.passages.every((v: { sourceRef: string }) => v.sourceRef === scope));
      const output = fixtureResponse(prompt);
      if (p.attempt === 1) output.questions[0].questionStem = previous.find(q => q.courseId === p.slots[0].id.split('-')[1])!.stem;
      else { retries++; assert.equal(p.slots.length, 1); }
      return output;
    } });
    assert.equal(retries, kind === 'mock' ? 13 : 1);
    assert.equal(second.length, kind === 'mock' ? 60 : 5);
    assert.equal(new Set([...first, ...second].map(q => stemKey(q.stem))).size, first.length + second.length);
    const shown = shuffleAnswers(second);
    assert.ok(shown.every(q => q.options[q.answerIndex] === 'Check the retained record'));
    const bins = Object.values(counts(shown.map(q => String(q.answerIndex))));
    assert.ok(Math.max(...bins) - Math.min(...bins) <= 1);
    const profile = scoreProfile(shown, { [shown[0].id]: shown[0].answerIndex });
    assert.equal(profile.total.correct, 1);
    assert.equal(profile.graduateAttributes.length, 4);
    assert.equal(profile.competencies.length, 10);
    assert.equal(profile.courses.length, kind === 'mock' ? 13 : 1);
    for (const rows of [profile.sections, profile.courses, profile.graduateAttributes, profile.competencies]) {
      assert.equal(rows.reduce((n, r) => n + r.total, 0), shown.length);
      assert.equal(rows.reduce((n, r) => n + r.correct, 0), 1);
    }
  });
}

test('invalid responses and exhausted sources fail closed without returning partial sets', async () => {
  const plan = chapterPlan('CORE01', 'Mixed');
  for (const defect of ['extraKey', 'options', 'code', 'dialect', 'clo', 'refusal']) {
    let calls = 0;
    await assert.rejects(generateQuestions(plan, chapter, crypto.randomUUID(), [], { chunks: courseChunks, request: async ({ prompt }) => {
      calls++;
      const output = fixtureResponse(prompt);
      if (defect === 'refusal') return { refusal: 'declined' };
      for (const q of output.questions) {
        if (defect === 'extraKey') Object.assign(q, { extra: 'no' });
        if (defect === 'options') q.options[1] = '  ' + q.options[0].toUpperCase();
        if (defect === 'code') q.questionStem += '\n```javascript\nconsole.log(4);\n```';
        if (defect === 'dialect') q.questionStem += '\n```sql\nSELECT name FROM orders LIMIT 2;\n```';
        if (defect === 'clo') q.cloCode = 'CLO-999';
      }
      if (defect === 'extraKey' || defect === 'options') assert.equal(mcqGenerationSchema.safeParse(output).success, false);
      return output;
    } }), /No partial quiz/);
    assert.equal(calls, 3);
  }
  assert.throws(() => samplePassages([], chapter), /No indexed passages/);
});

test('untagged drill items are not attributed to any GA or competency', () => {
  const profile = scoreProfile([{ id: 'a', courseId: 'CORE01', courseName: 'Programming Fundamentals', section: 'I', stem: 'Sample', options: ['1','2','3','4'], answerIndex: 0 }], {});
  assert.equal(profile.untagged, 1);
  assert.equal(profile.total.total, 1);
  assert.equal(profile.total.correct, 0);
  assert.ok(profile.graduateAttributes.concat(profile.competencies).every(r => r.total === 0));
});
const counts = (values: string[]) => Object.fromEntries([...new Set(values)].map(v => [v, values.filter(x => x === v).length]));

test('all legal lengths and programmes allocate the full paper in official course order', () => {
  const programmes = [...new Set(courseCatalogue.filter(c => c.section === 'II').map(c => c.programme))];
  assert.equal(programmes.length, 10);
  for (const p of programmes) for (let n = partA.min; n <= partA.max; n++) {
    const plan = mockPlan(p, n);
    assert.equal(plan.length, n);
    const core = plan.filter(s => s.course.section === 'I');
    assert.equal(core.length, Math.round(n * 0.75));
    for (const group of [core, plan.slice(core.length)]) {
      const quotas = Object.values(counts(group.map(s => s.course.courseId)));
      assert.equal(quotas.length, group === core ? 10 : 3);
      assert.ok(Math.max(...quotas) - Math.min(...quotas) <= 1);
      for (const [bloom, weight] of Object.entries({ Understand: 0.25, Apply: 0.3, Analyze: 0.25, Evaluate: 0.2 })) {
        const actual = group.filter(s => s.bloomLevel === bloom).length;
        assert.ok(Math.abs(actual - group.length * weight) <= 1, `${p} ${n}: ${bloom} section mix`);
      }
    }
    const courseOrder = courseCatalogue.filter(c => c.section === 'I' || c.programme === p).map(c => c.courseId);
    assert.deepEqual([...new Set(plan.map(s => s.course.courseId))], courseOrder);
  }
  assert.throws(() => mockPlan('unknown programme', 60));
  for (const size of [49, 71, 50.5, NaN]) assert.throws(() => mockPlan(programme, size));
});

test('default 60 matches Bloom and GA cross-table, including AI review; chapter focus never switches courses', () => {
  const plan = mockPlan(programme, 60);
  assert.deepEqual(counts(plan.map(s => s.bloomLevel)), { Understand: 15, Apply: 18, Analyze: 15, Evaluate: 12 });
  assert.deepEqual(counts(plan.map(s => s.gaTag)), { GA2: 24, GA3: 15, GA4: 10, GA5: 11 });
  assert.ok(plan.some(s => s.isAiArtifactReview));
  const slots = chapterPlan('CORE03', 'Analyze');
  assert.equal(slots.length, 5);
  assert.ok(slots.every(s => s.course.courseId === 'CORE03' && s.gaTag === 'GA3' && s.bloomLevel === 'Analyze'));
});

test('content, not randomly assigned IDs or option order, identifies repeats', () => {
  const stem = 'A warehouse team measures daily traffic before choosing its backup link. Which estimate fits the observed peak?';
  const history = new SeenStems([stem]);
  assert.ok(history.has('Question 9: ' + stem.toUpperCase().replace('?', '!')));
  assert.ok(history.has(stem.replace('warehouse', 'logistics')));
  assert.notEqual(stemKey(stem), stemKey('Which invoice rows are lost after the join?'));
});
