import assert from 'node:assert/strict';

const app = new URL(process.env.APP_URL || 'http://127.0.0.1:3000');
if (!['http:', 'https:'].includes(app.protocol) || !['localhost', '127.0.0.1', '[::1]'].includes(app.hostname) || app.username || app.password || app.search || app.hash) {
  throw new Error('APP_URL must be a loopback URL, optionally including the Pages base path.');
}
const base = app.href.replace(/\/$/, '');
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
const context = await browser.newContext({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });
const unexpected = [];
await context.route('**/*', async route => {
  const req = route.request();
  if (new URL(req.url()).origin === app.origin && ['GET', 'HEAD'].includes(req.method())) return route.continue();
  unexpected.push(`${req.method()} ${new URL(req.url()).pathname}`);
  await route.abort();
});
const diagnostics = [];
context.on('page', tab => {
  tab.on('pageerror', err => diagnostics.push(err.message));
  tab.on('console', msg => { if (['warning', 'error'].includes(msg.type())) diagnostics.push(msg.text()); });
});
const page = await context.newPage();
const button = name => page.getByRole('button', { name, exact: true });
const answers = page.locator('main fieldset button[aria-pressed]');
const bankStart = button('Start Mini-Mock from bank');
async function navigate(name) {
  const link = page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name, exact: true });
  if (!await link.isVisible()) await button('Menu').click();
  await link.click();
}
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
const draft = async () => (await rows('mockDrafts'))[0];
const assertFit = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

async function restoreDuringMock(saved) {
  await navigate('Settings & data');
  const pending = page.waitForEvent('download');
  await button('Export backup (no keys)').click();
  const download = await pending;
  const chunks = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk);
  const buffer = Buffer.concat(chunks);
  const backup = JSON.parse(buffer.toString());
  assert.equal(backup.settings.byok.apiKey, '');
  assert.equal(backup.mockDrafts, undefined);
  assert.equal(backup.mockSubmissions, undefined);
  assert.equal(backup.syncState, undefined);
  assert.ok(!buffer.toString().includes(saved.session.sessionNonce));
  await page.getByLabel('Import backup file').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer });
  await page.getByText(/Backup imported/).waitFor();
  assert.deepEqual(await draft(), saved);
  assert.equal((await rows('exposures')).filter(row => row.sessionNonce === saved.session.sessionNonce).length, 20);
}

async function checkLegacyUpgrade() {
  // The test context is disposable. Create a v3 (Dexie native version 30)
  // database before any application scripts run on this origin.
  await page.route(base + '/legacy-fixture/', route => route.fulfill({ contentType: 'text/html', body: '<title>Migration fixture</title>' }));
  await page.goto(base + '/legacy-fixture/');
  await page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open('nsct-prep', 30);
    request.onupgradeneeded = () => {
      const db = request.result;
      const schema = {
        progress: ['courseId', 'updatedAt'], quizAttempts: ['++id', 'courseId', 'mode', 'startedAt'],
        reviewDeck: ['mcqId', 'dueAt', 'courseId'], chatThreads: ['++id', 'courseId', 'updatedAt'],
        bookmarks: ['++id', 'kind', 'ref', 'courseId', 'createdAt'], usageLog: ['++id', 'startedAt', 'feature'],
        exposures: ['key', 'courseId', '&question.id'], mockDrafts: ['slot'],
      };
      for (const [name, [key, ...indexes]] of Object.entries(schema)) {
        const store = db.createObjectStore(name, { keyPath: key.replace('++', ''), autoIncrement: key.startsWith('++') });
        for (const index of indexes) {
          const path = index.replace('&', '');
          store.createIndex(path, path, { unique: index.startsWith('&') });
        }
      }
      const store = request.transaction.objectStore('quizAttempts');
      store.add({ courseId: 'AI01', mode: 'practice', startedAt: '2026-01-01T11:00:00Z', finishedAt: '2026-01-01T11:00:30Z',
        total: 1, correct: 1, items: [{ mcqId: 'legacy-question', chosen: 1, correct: true, ms: 1400 }] });
    };
    request.onsuccess = () => { request.result.close(); resolve(); };
    request.onerror = () => reject(request.error);
  }));
  await page.goto(`${base}/settings/`);
  await button('Export backup (no keys)').click();
  await page.getByText(/Backup downloaded/).waitFor();
  const [legacy] = await rows('learningItems');
  assert.equal(legacy.questionId, 'legacy-question');
  assert.equal(legacy.dimensions.difficulty, 'unknown');
  assert.equal(legacy.dimensions.bloomLevel, 'unknown');
  assert.equal(legacy.responseMs, 1400);
  assert.equal((await rows('learningAttempts')).length, 1);
  await button('Erase everything').click();
  await button('Yes, erase everything').click();
  await page.getByText('All local data erased.').waitFor();
  console.log('Dexie v3 upgrade retained compact practice data without inventing tags.');
}

async function practiceAsGuest() {
  await page.goto(`${base}/courses/AI01/`);
  await page.locator('#course-tutor').waitFor();
  await button('Fixed unseen').click();
  assert.equal(await button('Fixed unseen').getAttribute('aria-pressed'), 'true');
  await button('Adaptive').click();
  await button('Try starter questions').click();
  for (let i = 1; i <= 6; i++) {
    await page.getByText(`Question ${i} of 6`, { exact: true }).waitFor();
    await page.locator('#course-practice fieldset button[aria-disabled][aria-pressed]').first().click();
    await page.getByRole('button', { name: /^Good ·/ }).click();
  }
  await page.getByRole('heading', { name: 'Session complete' }).waitFor();
  const [attempt] = await rows('learningAttempts');
  assert.equal(attempt.ownerId, null);
  assert.equal(attempt.questionCount, 6);
  assert.equal(attempt.syncedAt, null);
  const evidence = await rows('learningItems');
  assert.equal(evidence.length, 6);
  assert.ok(evidence.every(item => item.answerSequence === 1 && item.dimensions.courseId === 'AI01'));
  await assertFit();
  await navigate('Courses');
  await page.getByRole('link', { name: /Starter practice.*No key needed/i }).first().click();
  await button('Try starter questions').waitFor();
  await assertFit();
}

try {
  await page.clock.setFixedTime('2026-01-14T12:00:00Z');
  await checkLegacyUpgrade();
  await page.goto(`${base}/leaderboard/`);
  await page.getByText(/No completed mocks on this device/).waitFor();
  assert.equal(await button('Sign in').count(), 0);
  assert.equal(await page.locator('script[src*="cloudflareinsights"]').count(), 0);
  await page.getByRole('link', { name: 'Start a mock' }).click();
  await bankStart.waitFor();
  assert.equal(await bankStart.isDisabled(), true);
  assert.equal(await button('Generate Mini-Mock').isDisabled(), true);
  await page.getByRole('combobox', { name: 'Section II programme' }).selectOption('BS Artificial Intelligence');
  await bankStart.click();
  await button('Submit mock').waitFor();
  const first = await draft();
  assert.equal(first.mode, 'mini_20');
  assert.equal(first.session.questions.length, 20);
  assert.equal(first.durationSeconds, 1200);
  assert.equal(first.composition.fallbackQuestions, 5);
  await assertFit();
  await page.getByText('20:00', { exact: true }).waitFor();
  const [correct, wrong] = first.session.questions;
  await answers.nth(correct.answerIndex).click();
  await button('Question 1, answered').waitFor();
  await button('Next').click();
  await page.getByText(/Question 2 of 20/).waitFor();
  await answers.nth((wrong.answerIndex + 1) % 4).click();
  await button('Flag for review').click();
  await button('Question 2, answered, flagged').waitFor();
  const saved = await draft();
  await restoreDuringMock(saved);
  await page.clock.setFixedTime(saved.deadline - 900_000);
  await page.goto(`${base}/mock/?mode=full`);
  await page.getByText(/Finish the saved sitting/).waitFor();
  await page.getByText(/15:00 left/).waitFor();
  await button('Resume mock').click();
  await button('Question 2, answered, flagged').waitFor();
  assert.deepEqual(await draft(), saved);
  await button('Submit mock').click();
  await button('Yes, submit mock').click();
  await page.getByRole('heading', { name: /Mini-Mock results · 1\/20 \(5%\)/ }).waitFor();
  await page.getByText(/Fallback questions:/).waitFor();
  await assertFit();
  const [card] = await Promise.all([
    page.waitForEvent('download'),
    button('Download PNG').click(),
  ]);
  assert.equal(card.suggestedFilename(), 'nsct-2027-score.png');
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.copiedScore = text; } } });
    window.open = url => { window.shareURL = url; };
  });
  await button('Copy text').click();
  await page.getByText('Score and link copied.').waitFor();
  const copied = await page.evaluate(() => window.copiedScore);
  assert.ok(copied.includes('1/20') && copied.endsWith(base + '/'));
  await page.getByRole('button', { name: /^WhatsApp/ }).click();
  const shareURL = new URL(await page.evaluate(() => window.shareURL));
  assert.equal(shareURL.origin, 'https://wa.me');
  assert.equal(shareURL.searchParams.get('text'), copied);
  const png = [];
  for await (const chunk of await card.createReadStream()) png.push(chunk);
  assert.equal(Buffer.concat(png).subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual(await rows('mockSubmissions'), []);
  const [mini] = await rows('quizAttempts');
  assert.equal(mini.clientAttemptId, first.session.sessionNonce);
  assert.equal(mini.items.filter(item => item.chosen === null).length, 18);
  assert.deepEqual(await rows('learningAttempts'), []);
  await button('Add missed and skipped to review (19)').click();
  await page.getByRole('link', { name: 'Open review' }).waitFor();
  await page.reload();
  await page.getByRole('link', { name: 'Open review' }).click();
  await page.getByRole('button', { name: /^Start review/ }).waitFor();
  await page.reload();
  await page.getByRole('button', { name: /^Start review/ }).click();
  await page.locator('main fieldset button[aria-pressed]').first().click();
  await page.getByRole('button', { name: /^Good ·/ }).click();
  await page.getByText('Question 2 of 19', { exact: true }).waitFor();
  assert.deepEqual((await rows('reviewDeck')).map(card => card.mcqId).sort(), first.session.questions.slice(1).map(q => q.id).sort());
  assert.deepEqual(await rows('quizAttempts'), [mini]);
  await navigate('Leaderboard');
  const list = page.getByRole('list', { name: 'Completed mocks on this device' });
  await list.getByText('1/20 (5%)', { exact: true }).waitFor();
  await assertFit();
  await page.reload();
  await list.getByText('1/20 (5%)', { exact: true }).waitFor();
  console.log('Mini: bank start, sparse fallback, resume, scoring, review and mobile history passed.');

  await page.setViewportSize({ width: 1280, height: 900 });
  await navigate('Mock exam');
  await button('Back to mock setup').click();
  await page.getByRole('button', { name: /^Full Blueprint Mock/ }).click();
  await button('Start Full Mock from bank').click();
  await button('Submit mock').waitFor();
  const full = await draft();
  assert.equal(full.session.questions.length, 60);
  assert.equal(full.durationSeconds, 7200);
  await page.getByText('120:00', { exact: true }).waitFor();
  await assertFit();
  const other = await context.newPage();
  await other.clock.setFixedTime(full.deadline - 60_000);
  await other.goto(`${base}/mock/`);
  await other.getByRole('button', { name: 'Resume mock' }).waitFor();
  await page.clock.setFixedTime(full.deadline + 30_000);
  await Promise.all([page, other].map(tab => tab.getByRole('heading', { name: /Full Mock results · 0\/60/ }).waitFor()));
  await other.close();
  await page.reload();
  await page.getByRole('heading', { name: /Full Mock results · 0\/60/ }).waitFor();
  const attempts = await rows('quizAttempts');
  assert.equal(attempts.length, 2);
  assert.equal(attempts[1].finishedAt, new Date(full.deadline).toISOString());
  assert.ok(attempts[1].items.every(item => item.chosen === null));
  assert.deepEqual(await rows('learningItems'), []);
  await navigate('Leaderboard');
  await list.getByText('0/60 (0%)', { exact: true }).waitFor();
  assert.equal(await list.getByRole('listitem').count(), 2);
  await navigate('Settings & data');
  await button('Erase everything').waitFor();
  await page.reload();
  await button('Erase everything').click();
  await button('Yes, erase everything').click();
  await page.getByText('All local data erased.').waitFor();
  for (const store of ['mockDrafts', 'quizAttempts', 'reviewDeck', 'exposures', 'learningAttempts', 'learningItems', 'syncState', 'mockSubmissions']) assert.deepEqual(await rows(store), []);
  await navigate('Leaderboard');
  await page.getByText(/No completed mocks on this device/).waitFor();
  await page.setViewportSize({ width: 375, height: 812 });
  await practiceAsGuest();
  await page.goto(base + '/courses/CORE01/#course-practice');
  const quizScope = page.getByRole('combobox', { name: 'Quiz scope' });
  await quizScope.selectOption({ index: 1 });
  await page.getByText(/no verified chapter labels/).waitFor();
  const drill = button('Course-wide past-paper drill');
  assert.equal(await drill.count(), 0);
  await quizScope.selectOption('');
  await drill.click();
  await page.getByText(/Fixed unseen drill/).waitFor();
  await assertFit();
  assert.deepEqual(unexpected, []);
  assert.deepEqual(diagnostics, []);
  console.log('Full: two-tab expiry scored once; desktop history, erase and guest practice passed. No external requests, writes or browser diagnostics.');
} catch (error) {
  console.error({ unexpected, diagnostics, view: (await page.locator('body').innerText()).slice(0, 1500) });
  throw error;
} finally { await browser.close(); }
