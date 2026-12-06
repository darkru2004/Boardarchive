import test from 'node:test';
import assert from 'node:assert/strict';
import {newActiveEntries,registryErrors,highRiskPaths,changedCompatibility} from '../tools/sdk-intake.mjs';
import {readFileSync} from 'node:fs';
const games=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url))).games;
test('current registry valid and no stale candidate intake',()=>{
 assert.deepEqual(registryErrors(games),[]);
 assert.deepEqual(newActiveEntries(games,games),[]);
});
test('new active and reactivated games require intake',()=>{
 const old=[{id:'a'},{id:'b',retired:true},{id:'c',test:true}];
 const next=[{id:'a'},{id:'b'},{id:'c'},{id:'d'},{id:'e',retired:true},{id:'f',test:true}];
 assert.deepEqual(newActiveEntries(old,next).map(g=>g.id),['b','c','d']);
});
test('duplicate ID, unsafe entry, absent compat and theme fail',()=>{
 const g={id:'brand-new-game-fixture',file:'../bad.js',compatVersion:0};
 const errors=registryErrors([g,g]);
 assert.ok(errors.some(e=>e.includes('duplicate')));
 assert.ok(errors.some(e=>e.includes('invalid entry file')));
 assert.ok(errors.some(e=>e.includes('invalid compatVersion')));
 assert.ok(errors.some(e=>e.includes('recommended theme')));
});

test('presentation changes remain fast; storage, protocol, host and worker changes use high-risk checks',()=>{
 assert.deepEqual(highRiskPaths(['src/style.css','games/flip7.js','docs/AI-GAME-RULES.md','src/number-kit.js']),[]);
 const risky=['core/storage.js','core/backup.js','core/compat.js','core/netplay.js','src/host.js','src/netguest.js','workers/multiplayer.js','sw.js','games/foo/protocol.js'];
 assert.deepEqual(highRiskPaths(risky),risky);
 assert.deepEqual(changedCompatibility([{id:'a',compatVersion:1,net:true}],[{id:'a',compatVersion:2,net:true}]),['a']);
 assert.deepEqual(changedCompatibility([{id:'a',compatVersion:1,net:true}],[{id:'a',compatVersion:1,net:true,name:'renamed'}]),[]);
});
test('release workflow separates deployment from all eleven post-deployment shards',()=>{
 const w=readFileSync(new URL('../.github/workflows/sdk-release.yml',import.meta.url),'utf8');
 const full=readFileSync(new URL('../.github/workflows/sdk-regression.yml',import.meta.url),'utf8');
 assert.match(w,/package:\s*\n[^]*?needs: \[gate, pages_mode\]/);
 assert.match(w,/post_regression:\s*\n[^]*?needs: \[gate, deploy, observe_pages\]/);
 assert.match(w,/needs\.deploy\.result == 'success' \|\| needs\.observe_pages\.result == 'success'/);
 assert.match(w,/pre_risk:\s*\n[^]*?needs\.intake\.outputs\.high_risk == 'true'/);
 assert.match(w,/pages_mode:/);
 assert.match(w,/gh api "repos\/\$GITHUB_REPOSITORY\/pages"/);
 assert.doesNotMatch(w,/cancel-in-progress: true/);
 assert.match(full,/shard: \[base, nothanks, loveletter, kingdomino, splendor, regicide, sprawlopolis, records, home, independent, sdk\]/);
 assert.match(full,/tests\/\*\.test\.mjs tests\/\*\.rules\.mjs/);
});
