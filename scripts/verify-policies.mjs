import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const out = fileURLToPath(new URL('../out/', import.meta.url));
const pages = (await readdir(out, { recursive: true })).filter(file => file.endsWith('.html'));
assert(pages.includes('index.html'), 'Missing out/index.html. Run npm run build first.');
assert(pages.includes('404.html'), 'Missing out/404.html');

const required = ["base-uri 'none'", "object-src 'none'", "form-action 'self'", "script-src-attr 'none'"];

for (const page of pages) {
  const html = await readFile(path.join(out, page), 'utf8');
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1];
  assert(head, `${page}: missing document head`);
  const tags = head.match(/<meta\b[^>]*>/gi) ?? [];

  function contentFor(attribute) {
    const matches = tags.filter(tag => tag.includes(attribute));
    assert.equal(matches.length, 1, `${page}: expected one meta tag with ${attribute}`);
    const content = matches[0].match(/\scontent="([^"]*)"/i)?.[1];
    assert(content, `${page}: missing content for ${attribute}`);
    return content.replaceAll('&#x27;', "'");
  }

  assert.equal(contentFor('name="referrer"'), 'same-origin', `${page}: unexpected referrer policy`);
  const policy = contentFor('http-equiv="Content-Security-Policy"');
  assert.deepEqual(policy.split(';').map(rule => rule.trim()).sort(), [...required].sort(), `${page}: unexpected content security policy`);
}

console.log(`Verified browser policies in ${pages.length} exported HTML files.`);
