import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import blueprint from '../content-src/exam-blueprint.json' with { type: 'json' };
import appendix from '../content-src/nsct-courses.json' with { type: 'json' };

const path = process.argv[2];
const data = path ? new Uint8Array(await readFile(path)) : await (async () => {
  const response = await fetch(blueprint.sourceDocument.url);
  if (!response.ok) throw new Error(`HEC returned ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
})();
assert.equal(createHash('sha256').update(data).digest('hex'), blueprint.sourceDocument.sha256, 'Not the audited HEC edition');
const loadingTask = getDocument({ data, useSystemFonts: true });
const document = await loadingTask.promise;
const simplify = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g, '');
let count = 0;
for (const course of appendix.courses) {
  const content = await (await document.getPage(course.sourcePage)).getTextContent();
  const page = content.items.flatMap(item => 'str' in item ? [item.str, item.hasEOL ? '\n' : ' '] : []).join('');
  const rows = [...page.split(/COURSE CONTENT/i)[0].matchAll(/(CLO-\d+)\s+([\s\S]*?)(?=CLO-\d+|$)/g)];
  assert.equal(rows.length, course.clos.length, course.courseId);
  course.clos.forEach((clo, i) => {
    const [,, body] = rows[i];
    assert.equal(rows[i][1], clo.id);
    const taxonomy = body.match(/([CAP]\d\s*\([^)]+\))\s*$/)?.[1] ?? null;
    assert.equal(taxonomy, clo.taxonomy, `${course.courseId} ${clo.id} taxonomy`);
    assert.equal(simplify(body.slice(0, taxonomy ? body.lastIndexOf(taxonomy) : undefined)), simplify(clo.text), `${course.courseId} ${clo.id} text`);
    count++;
  });
}
console.log(`Verified ${count} learning outcomes and original taxonomies in ${appendix.courses.length} courses against the ${document.numPages}-page HEC publication.`);
await loadingTask.destroy();
