import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const skip = new Set(['node_modules', 'tests', 'docs']);
function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    if (e.name.startsWith('.') || skip.has(e.name)) return [];
    const p = join(dir, e.name);
    return e.isDirectory() ? htmlFiles(p) : e.name.endsWith('.html') ? [p] : [];
  });
}
test('HTML pages declare noindex; this is not access control', () => {
  const files = htmlFiles(root);
  assert.ok(files.includes(join(root, 'index.html')));
  for (const f of files) {
    const head = readFileSync(f, 'utf8').match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] || '';
    const robots = [...head.matchAll(/<meta\b[^>]*>/gi)].filter(([tag]) => /\bname\s*=\s*["']robots["']/i.test(tag));
    assert.equal(robots.length, 1, f);
    assert.match(robots[0][0], /\bcontent\s*=\s*["'][^"']*\bnoindex\b[^"']*["']/i, f);
  }
});
