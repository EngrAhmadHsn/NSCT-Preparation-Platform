import assert from 'node:assert/strict';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = (process.env.APP_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
const context = await browser.newContext();
const page = await context.newPage();
const diagnostics = [];
page.on('pageerror', err => diagnostics.push(err.message));
page.on('console', msg => { if (['warning', 'error'].includes(msg.type())) diagnostics.push(`${msg.text()} (${msg.location().url})`); });
const external = [];
page.on('request', req => { if (new URL(req.url()).origin !== new URL(base).origin) external.push(req.url()); });

async function rows(store) {
  return page.evaluate(async name => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('nsct-prep');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const req = db.transaction(name).objectStore(name).getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    } finally { db.close(); }
  }, store);
}

const button = (name) => page.getByRole('button', { name, exact: true });
const answers = page.locator('main fieldset button[aria-pressed]');
const latest = async () => (await rows('mockDrafts'))[0];

try {
  await page.clock.setFixedTime('2026-01-14T12:00:00.000Z');
  await page.goto(`${base}/mock/`);
  await page.getByRole('combobox', { name: 'Section II programme' }).selectOption('BS Computer Science');
  await button('Start past-paper drill').click();
  await button('Submit mock').waitFor();
  const first = await latest();
  const [correct, wrong] = first.session.questions;
  await answers.nth(correct.answerIndex).click();
  await button('Question 1, answered').waitFor();
  const firstOptions = await answers.allTextContents();
  await button('Next').click();
  await button('Previous').click();
  assert.deepEqual(await answers.allTextContents(), firstOptions);
  await button('Next').click();
  await page.locator('legend').filter({ hasText: 'Question 2 of' }).waitFor();
  await answers.nth((wrong.answerIndex + 1) % 4).click();
  await button('Flag for review').click();
  await button('Question 2, answered, flagged').waitFor();
  const before = await latest();
  await page.clock.setFixedTime(before.deadline - 15 * 60_000);
  await page.reload();
  await page.getByText(/15:00 left/).waitFor();
  await button('Resume mock').click();
  await button('Question 2, answered, flagged').waitFor();
  assert.deepEqual(await latest(), before);
  assert.equal(await button('Question 2, answered, flagged').getAttribute('aria-current'), 'true');
  assert.equal(await answers.nth(before.answers[wrong.id]).getAttribute('aria-pressed'), 'true');
  console.log('Reload restored the same paper, options, answers, flags, current question and original deadline.');

  await button('Submit mock').click();
  await button('Yes, submit mock').click();
  await page.getByText('Saved to this device.', { exact: true }).waitFor();
  const [attempt] = await rows('quizAttempts');
  assert.equal(attempt.correct, 1);
  assert.equal(attempt.total, first.session.questions.length);
  assert.equal(attempt.items.filter(i => i.chosen == null).length, attempt.total - 2);
  assert.equal((await rows('reviewDeck')).length, 0);
  await button(`Add missed and skipped to review (${attempt.total - 1})`).click();
  await page.getByRole('link', { name: 'Open review' }).waitFor();
  await page.reload();
  await page.getByRole('link', { name: 'Open review' }).click();
  await page.getByRole('button', { name: /^Start review/ }).click();
  await page.locator('fieldset button').first().click();
  await page.getByRole('button', { name: /^Good ·/ }).click();
  const cards = await rows('reviewDeck');
  assert.deepEqual(cards.map(c => c.mcqId).sort(), first.session.questions.slice(1).map(q => q.id).sort());
  assert.deepEqual(await rows('quizAttempts'), [attempt]);
  console.log(`Sent ${cards.length} wrong/blank questions to review once; revising left the original score unchanged.`);

  await page.getByRole('link', { name: 'Mock exam', exact: true }).click();
  await button('Back to mock setup').click();
  await button('Start past-paper drill').click();
  await button('Submit mock').waitFor();
  const second = await latest();
  assert.notEqual(second.session.sessionNonce, first.session.sessionNonce);
  await page.goto(`${base}/review/`);
  await page.clock.setFixedTime(second.deadline + 30_000);
  const otherTab = await context.newPage();
  await Promise.all([otherTab.goto(`${base}/mock/`), page.getByRole('link', { name: 'Mock exam', exact: true }).click()]);
  await Promise.all([page, otherTab].map(tab => tab.getByText('Saved to this device.', { exact: true }).waitFor()));
  await otherTab.close();
  await page.reload();
  await page.getByText('Saved to this device.', { exact: true }).waitFor();
  const attempts = await rows('quizAttempts');
  assert.equal(attempts.length, 2);
  assert.equal(attempts[1].correct, 0);
  assert.equal(attempts[1].finishedAt, new Date(second.deadline).toISOString());
  assert.ok(attempts[1].items.every(i => i.chosen === null));
  await button('Back to mock setup').click();
  await button('Start past-paper drill').waitFor();
  assert.equal(await latest(), undefined);

  await button('Start past-paper drill').click();
  await button('Submit mock').waitFor();
  await page.goto(`${base}/settings/`);
  await button('Erase everything').click();
  await button('Yes, erase everything').click();
  await page.getByText('All local data erased.').waitFor();
  assert.equal(await latest(), undefined);
  await page.getByRole('link', { name: 'Mock exam', exact: true }).click();
  await button('Start past-paper drill').waitFor();
  assert.equal(await button('Start past-paper drill').isDisabled(), true);
  assert.deepEqual(external, []);
  assert.deepEqual([...new Set(diagnostics)], []);
  console.log('Expired sitting was scored once at its original deadline. No external requests or console warnings/errors.');
} finally { await browser.close(); }
