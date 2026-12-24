// 배포 전에 실행: precache.json(오프라인 저장 파일 목록)을 새로 만든다. node tools/build.mjs
import { readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(fileURLToPath(import.meta.url), '..', '..');
const SKIP = new Set(['tests', 'tools', 'docs', 'node_modules', 'precache.json', 'sw.js', '.git']);
const out = [], lazyTextures = [];
const optionalLeague = new Set(['platform/core/super-league.js','platform/core/super-league-worker.js','platform/src/super-leagueview.js','platform/core/drive-sync.js','platform/core/drive-transport.js','platform/core/drive-hash.js','platform/src/drive-syncview.js']);
(function walk(d) {
  for (const n of readdirSync(d)) {
    if (SKIP.has(n) || n.startsWith('.')) continue;
    const p = join(d, n);
    // UI media and standalone game bundles load on first use; lazy payloads still contribute to the release fingerprint.
    const rel=relative(root,p).split('\\').join('/');
    if (rel==='sdk/assets/ui') continue;
    if (statSync(p).isDirectory()) walk(p); else (rel.startsWith('sdk/assets/common/backgrounds/')||rel.startsWith('standalone/')||optionalLeague.has(rel)?lazyTextures:out).push(rel);
  }
})(root);
out.sort();lazyTextures.sort();
// build: 파일 내용으로 만든 지문 — 앱이 이 값으로 "새 버전이 올라왔는지" 알아챈다(내용이 같으면 그대로).
const hash = createHash('sha1'); for (const f of [...out, ...lazyTextures, 'sw.js']) { hash.update(f); hash.update(readFileSync(join(root, f))); }
const build = hash.digest('hex').slice(0, 10), at = new Date().toISOString().slice(0, 16).replace('T', ' ');
const files = ['./', ...out];
if (process.argv.includes('--check')) {
  let old;
  try { old = JSON.parse(readFileSync(join(root, 'precache.json'), 'utf8')); }
  catch (e) { console.error('precache.json 읽기 실패:', e.message); process.exit(1); }
  const listed = Array.isArray(old.files) ? old.files : [];
  const actual = new Set(files), previous = new Set(listed);
  const missing = files.filter(f => !previous.has(f));
  const extra = listed.filter(f => !actual.has(f));
  if (old.build !== build || JSON.stringify(listed) !== JSON.stringify(files)) {
    console.error(JSON.stringify({ error:'stale precache', expectedBuild:build, recordedBuild:old.build, missing, extra, duplicateEntries:listed.length-previous.size },null,2));
    console.error('Run node tools/build.mjs and commit precache.json.');
    process.exit(1);
  }
  console.log(`precache verified: ${out.length} files · build ${build}`);
} else {
  writeFileSync(join(root, 'precache.json'), JSON.stringify({ build, at, files }, null, 1) + '\n');
  console.log(`precache.json: ${out.length}개 파일 · build ${build}`);
}
