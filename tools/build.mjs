// 배포 전에 실행: precache.json(오프라인 저장 파일 목록)을 새로 만든다. node tools/build.mjs
import { readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(fileURLToPath(import.meta.url), '..', '..');
const SKIP = new Set(['tests', 'tools', 'docs', 'node_modules', 'precache.json', 'sw.js', '.git']);
const out = [];
(function walk(d) {
  for (const n of readdirSync(d)) {
    if (SKIP.has(n) || n.startsWith('.')) continue;
    const p = join(d, n);
    // UI WebP is versioned and cached on first use, not preloaded at boot.
    if (relative(root,p).split('\\').join('/')==='assets/ui') continue;
    if (statSync(p).isDirectory()) walk(p); else out.push(relative(root, p).split('\\').join('/'));
  }
})(root);
out.sort();
// build: 파일 내용으로 만든 지문 — 앱이 이 값으로 "새 버전이 올라왔는지" 알아챈다(내용이 같으면 그대로).
const hash = createHash('sha1'); for (const f of [...out, 'sw.js']) { hash.update(f); hash.update(readFileSync(join(root, f))); }
const build = hash.digest('hex').slice(0, 10), at = new Date().toISOString().slice(0, 16).replace('T', ' ');
writeFileSync(join(root, 'precache.json'), JSON.stringify({ build, at, files: ['./', ...out] }, null, 1) + '\n');
console.log(`precache.json: ${out.length}개 파일 · build ${build}`);
