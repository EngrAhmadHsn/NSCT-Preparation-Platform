import assert from 'node:assert/strict';

// Start the development server with NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
// and NEXT_PUBLIC_SUPABASE_ANON_KEY=local-fixture. All service traffic is intercepted.
const app = new URL(process.env.APP_URL || 'http://127.0.0.1:3000');
if (!['http:', 'https:'].includes(app.protocol) || !['localhost', '127.0.0.1', '[::1]'].includes(app.hostname) || app.username || app.password || app.search || app.hash) {
  throw new Error('APP_URL must be a loopback URL.');
}
const base = app.href.replace(/\/$/, '');
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
const context = await browser.newContext({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });
const events = [];
const reports = [];
const diagnostics = [];
const unexpected = [];
const programme = 'BS Artificial Intelligence';
const score = { display_name: 'Sample Candidate', user_id: 'demo-1', programme, avatar_url: null, roll_no: null, source: 'bank', fallback_questions: 5, achieved_at: '2026-01-01T12:00:00Z' };
const cors = { 'access-control-allow-origin': app.origin, 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-expose-headers': 'content-range' };
await context.route('**/*', async route => {
  const req = route.request();
  const url = new URL(req.url());
  if (url.origin === app.origin && ['GET', 'HEAD'].includes(req.method())) return route.continue();
  if (url.href === 'https://static.cloudflareinsights.com/beacon.min.js') return route.fulfill({ contentType: 'application/javascript', body: '' });
  if (url.origin === 'http://127.0.0.1:54321') {
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { ...cors, 'access-control-allow-headers': req.headers()['access-control-request-headers'] || '*' } });
    if (url.pathname === '/auth/v1/authorize' && req.method() === 'GET') {
      return route.fulfill({ contentType: 'text/html', body: '<title>Local OAuth redirect fixture</title>' });
    }
    if (url.pathname === '/rest/v1/leaderboard_entries' && req.method() === 'GET') {
      const mode = url.searchParams.get('mode')?.slice(3);
      const full = mode === 'full';
      const rows = [
        { ...score, user_id: 'demo-2', display_name: 'Other Candidate', programme: 'BS Computer Science', mode, score: full ? 54 : 18, total: full ? 60 : 20, percentage: 90, roll_no: 'TEST-02' },
        { ...score, mode, score: full ? 45 : 15, total: full ? 60 : 20, percentage: 75 },
      ];
      const filter = url.searchParams.get('programme')?.slice(3);
      return route.fulfill({ headers: cors, json: rows.filter(row => !filter || filter === row.programme) });
    }
    if (req.method() === 'POST' && ['/rest/v1/site_events', '/rest/v1/feedback_reports'].includes(url.pathname)) {
      (url.pathname.endsWith('site_events') ? events : reports).push(req.postDataJSON());
      return route.fulfill({ headers: cors, status: 201, body: '' });
    }
  }
  unexpected.push(req.method() + ' ' + url.pathname);
  return route.abort();
});
const page = await context.newPage();
page.on('pageerror', error => diagnostics.push(error.message));
page.on('console', message => { if (['warning', 'error'].includes(message.type())) diagnostics.push(message.text()); });
const button = name => page.getByRole('button', { name, exact: true });
const fit = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
try {
  await page.goto(base + '/leaderboard/');
  const mini = page.getByRole('list', { name: 'Mini-Mock rankings' });
  await mini.getByText('Other Candidate').waitFor();
  assert.equal(await mini.getByRole('listitem').count(), 2);
  await button('Sign in').waitFor();
  const programmes = page.getByRole('combobox', { name: 'Programme' });
  assert.equal(await programmes.getByRole('option').count(), 11);
  await programmes.selectOption(programme);
  await mini.getByText('Other Candidate').waitFor({ state: 'detached' });
  await mini.getByText('Sample Candidate').waitFor();
  assert.equal(await mini.getByRole('listitem').count(), 1);
  assert.match(await mini.innerText(), /Rank\s*1/);
  assert.doesNotMatch(await mini.innerText(), /Roll no/);
  await page.getByRole('tab', { name: 'Full Mock' }).click();
  await page.getByRole('list', { name: 'Full Mock rankings' }).getByText(/45\/60/).waitFor();
  await fit();
  await page.goto(base + '/courses/AI01/?check=omit#course-practice');
  await button('Try starter questions').click();
  const trigger = button('Report question 1');
  await trigger.click();
  const dialog = page.getByRole('dialog');
  await dialog.getByText(/AI01.*Question 1/).waitFor();
  await fit();
  await page.getByLabel('Details (optional)').fill('Sample feedback');
  await button('Submit report').click();
  await button('Done').click();
  await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Report question 1');
  await trigger.click();
  assert.equal(await page.getByLabel('Details (optional)').inputValue(), '');
  assert.equal(await button('Submit report').isDisabled(), true);
  await page.keyboard.press('Escape');
  await page.getByText('Question 1 of 6', { exact: true }).waitFor();
  assert.equal(reports.length, 1);
  assert.equal(reports[0].user_id, null);
  assert.equal(reports[0].question_preview, 'Question 1');
  assert.equal(reports[0].page_url, base + '/courses/AI01/');
  assert.ok(events.some(row => row.event_name === 'feedback_submitted'));
  assert.ok(events.some(row => row.event_name === 'page_view' && row.path.endsWith('/leaderboard/')));
  assert.ok(events.every(row => row.user_id === null && !/[?#]/.test(row.path) && Object.keys(row.metadata).every(key => key === 'source')));
  const beacon = page.locator('script[src="https://static.cloudflareinsights.com/beacon.min.js"]');
  if (await beacon.count()) assert.ok(JSON.parse(await beacon.getAttribute('data-cf-beacon')).token);
  await button('Sign in').click();
  await page.waitForURL('http://127.0.0.1:54321/auth/v1/authorize?*');
  const authURL = new URL(page.url());
  assert.equal(authURL.searchParams.get('provider'), 'google');
  assert.equal(authURL.searchParams.get('redirect_to'), base + '/');
  assert.deepEqual(unexpected, []);
  assert.deepEqual(diagnostics, []);
  console.log('Local fixtures: ranking filters, 375px layout, contextual feedback, focus, cooldown and guest events passed.');
} catch (error) {
  console.error({ unexpected, diagnostics, view: (await page.locator('body').innerText()).slice(0, 1200) });
  throw error;
} finally { await browser.close(); }
