import test from 'node:test';
import assert from 'node:assert/strict';
import {newActiveEntries,registryErrors,highRiskPaths,changedCompatibility,connectionContractChanges,smokeContractCheck} from '../tools/sdk-intake.mjs';
import {readFileSync} from 'node:fs';
import {parseCoreSlice,coreCase,shardOwns,REGISTRY_SHARDS,NO_THANKS_SHARDS} from '../tools/sdk-native-plan.mjs';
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
 assert.deepEqual(highRiskPaths(['src/style.css','games/flip7.js','docs/AI-GAME-RULES.md','docs/MULTIPLAYER-STANDARD.md','docs/ONLINE-INTEGRATED.md','docs/ONLINE-REGRESSION.md','src/number-kit.js']),[]);
 const risky=['core/storage.js','core/backup.js','core/compat.js','core/netplay.js','src/host.js','src/netguest.js','workers/multiplayer.js','sw.js','games/foo/protocol.js','docs/protocol.json'];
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
 const safety=readFileSync(new URL('../.github/workflows/sdk-safety.yml',import.meta.url),'utf8');
 assert.ok(w.slice(w.indexOf('  pre_risk:'),w.indexOf('  gate:')).includes('uses: ./.github/workflows/sdk-safety.yml'));
 assert.ok(w.slice(w.indexOf('  post_regression:')).includes('uses: ./.github/workflows/sdk-regression.yml'));
 for(const required of ['tests/family-backup.test.mjs','tests/compat.test.mjs','tests/netplay.test.mjs','tests/sdk-lightweight.browser.py','tests/netplay.browser.py'])assert.ok(safety.includes(required),required);
 assert.match(w,/pages_mode:/);
 assert.match(w,/gh api "repos\/\$GITHUB_REPOSITORY\/pages"/);
 assert.doesNotMatch(w,/cancel-in-progress: true/);
 assert.match(full,/shard: \[base, nothanks, loveletter, kingdomino, splendor, regicide, sprawlopolis, records, home, independent, sdk\]/);
 assert.match(full,/tests\/\*\.test\.mjs tests\/\*\.rules\.mjs/);
 assert.match(full,/--test-shard=/);
 assert.match(full,/BA_CORE_SLICE:/);
});

test('core native partitions cover every test and every registry entry exactly once',()=>{
 const src=readFileSync(new URL('./core.test.mjs',import.meta.url),'utf8');
 const defs=[...src.matchAll(/await test\('([^']+)', '([^']+)'/g)];
 const slices=['base',...Array.from({length:REGISTRY_SHARDS},(_,i)=>'registry:'+(i+1)),...Array.from({length:NO_THANKS_SHARDS},(_,i)=>'nothanks:'+(i+1))].map(parseCoreSlice);
 const wf=readFileSync(new URL('../.github/workflows/sdk-regression.yml',import.meta.url),'utf8');
 for(const slice of slices)if(slice.kind!=='base')assert.ok(wf.includes("'"+slice.kind+':'+(slice.index+1)+"'"));
 let ordinal=0;
 for(const [,group,name] of defs){
  const i=group==='노땡스'?ordinal++:0;
  const count=slices.filter(s=>coreCase(group,name,i,s)).length;
  assert.equal(count,group==='게임 모듈 규격'&&name.startsWith('games/index.json의 모든 게임 파일')?REGISTRY_SHARDS:1,name);
 }
 assert.ok(defs.length>50);
 for(let i=0;i<games.length;i++)assert.equal(slices.filter(s=>s.kind==='registry'&&shardOwns(i,s)).length,1);
 assert.throws(()=>parseCoreSlice('registry:99'));
});

test('fast release defers scoped ordinary browser QA until exact deployment and exposes stale manifest repair',()=>{
 const w=readFileSync(new URL('../.github/workflows/sdk-release.yml',import.meta.url),'utf8');
 for(const [job,file,scope] of [['post_ui','ui-p0.yml','ui_qa'],['post_card','card-v2-intake.yml','card_qa']]){
  const body=w.slice(w.indexOf('  '+job+':')).split(/\n  [a-z_]+:/)[0];
  assert.ok(body.includes('needs: [intake, gate, deploy, observe_pages]'));
  assert.ok(body.includes("needs.intake.outputs."+scope+" == 'true'"));
  assert.ok(body.includes("needs.deploy.result == 'success' || needs.observe_pages.result == 'success'"));
  assert.ok(body.includes('uses: ./.github/workflows/'+file));
  const f=readFileSync(new URL('../.github/workflows/'+file,import.meta.url),'utf8');
  assert.ok(f.includes('workflow_call:'));
  assert.ok(f.includes("if: github.ref == 'refs/heads/main' || github.event_name == 'workflow_dispatch'"));
 }
 assert.ok(w.includes('name: exact-precache-repair'));
 assert.ok(/REPAIR_MANIFEST_END'\s*\n\s*exit 1/.test(w));
 for(const file of ['cascadia-intake.yml','carcassonne-retirement.yml']){
  const f=readFileSync(new URL('../.github/workflows/'+file,import.meta.url),'utf8');
  assert.ok(!f.split('\n').find(s=>s.trim().startsWith('paths:')).includes('precache.json'));
 }
});

import {classify,focusTests,connectivityFocus,diceFocus,onlyNewThemeRecommendations} from '../tools/sdk-release-scope.mjs';
test('FAST RELEASE V2 uses conservative lanes and never treats control/runtime as docs',()=>{
 const m=path=>({status:'M',path}),c=(...paths)=>classify(paths.map(m));
 assert.equal(c('docs/AI-GAME-RULES.md','docs/MULTIPLAYER-STANDARD.md'),'docs');
 assert.equal(c('src/style.css','precache.json'),'visual');
 assert.equal(c('assets/ui/wood.webp','precache.json'),'visual');
 for(const path of ['README.md','docs/protocol.json','tools/docs-policy.json','tools/sdk-intake.mjs','.github/workflows/sdk-release.yml','src/app.js','src/host.js','core/storage.js','games/uno.js','games/index.json','sw.js','tests/sdk-release-gate.test.mjs','precache.json','unknown.txt'])assert.equal(c('docs/INDEX.md',path),'runtime',path);
 assert.equal(classify([m('src/style.css'),{status:'D',path:'src/old.css'}]),'runtime');
 assert.equal(classify([m('docs/INDEX.md')],{manual:true}),'runtime');
 assert.equal(classify([]),'runtime');
 assert.deepEqual(focusTests([m('games/6-nimmt.js'),m('games/duel/presentation.mjs')],[{id:'six-nimmt',file:'6-nimmt.js'},{id:'7-wonders-duel',file:'7-wonders-duel.js'}],['tests/six-nimmt.test.mjs','tests/duel.browser.py','tests/uno.test.mjs']),['tests/duel.browser.py','tests/six-nimmt.test.mjs']);
});
test('ordinary pushes do not fan out full regression; scheduled full uses deployed SHA',()=>{
 const w=readFileSync(new URL('../.github/workflows/sdk-release.yml',import.meta.url),'utf8');
 const p=readFileSync(new URL('../.github/workflows/sdk-periodic-regression.yml',import.meta.url),'utf8');
 const f=readFileSync(new URL('../.github/workflows/sdk-regression.yml',import.meta.url),'utf8');
 assert.ok(w.slice(w.indexOf('  post_regression:'),w.indexOf('  post_ui:')).includes("github.event_name == 'workflow_dispatch'"));
 assert.ok(w.includes("docs|visual) test \"$BOOT\" = skipped; test \"$HIGH\" = false"));
 assert.ok(w.includes("runtime) test \"$BOOT\" = success"));
 assert.ok(w.includes("needs.intake.outputs.lane == 'runtime'"));
 assert.ok(p.includes("cron: '17 */6 * * *'"));
 assert.ok(p.includes("git merge-base --is-ancestor"));
 assert.ok(p.includes("commit_sha:"));
 assert.equal((f.match(/ref: \$\{\{ inputs.commit_sha \|\| github.sha \}\}/g)||[]).length,3);
});

test('new offline registrations skip unrelated scopes but actual network and shared theme changes do not',()=>{
 const m=path=>({status:'M',path}),old=[{id:'uno',file:'uno.js',net:{guests:1},players:{min:2,max:4},compatVersion:1}];
 const next=[...old,{id:'tiny-fixture',file:'tiny-fixture.js',players:{min:1,max:6},compatVersion:1}];
 const changes=[m('games/index.json'),m('core/theme-spec.js'),{status:'A',path:'games/tiny-fixture.js'}];
 const before="export const RECOMMENDED=freezeDeep({\n uno:'retro',\n});\nexport const OTHER=1;\n";
 const after=before.replace(" uno:'retro',"," 'tiny-fixture':'nature',\n uno:'retro',");
 assert.equal(connectivityFocus(changes,old,next),false);
 assert.equal(onlyNewThemeRecommendations(before,after,old,next),true);
 assert.equal(diceFocus(changes,old,next,before,after),false);
 assert.equal(diceFocus(changes,old,next,before,after.replace('OTHER=1','OTHER=2')),true);
 assert.equal(diceFocus([...changes,m('src/dice.js')],old,next,before,after),true);
 assert.equal(connectivityFocus([...changes,m('core/netplay.js')],old,next),true);
 const connected=next.map(g=>g.id==='tiny-fixture'?{...g,net:{guests:1}}:g);
 assert.equal(connectivityFocus(changes,old,connected),true);
 assert.deepEqual(connectionContractChanges(old,connected),['tiny-fixture']);
 assert.deepEqual(connectionContractChanges(old,next),[]);
 assert.deepEqual(connectionContractChanges(old,[{...old[0],net:{guests:2}}]),['uno']);
 assert.deepEqual(connectionContractChanges(old,[]),['uno']);
 assert.equal(smokeContractCheck({},next[1],[]).ok,false);
});
test('full new-game contract runs after deployment and scheduled catch-up, not PR intake',()=>{
 const i=readFileSync(new URL('../tools/sdk-intake.mjs',import.meta.url),'utf8');
 const w=readFileSync(new URL('../.github/workflows/sdk-release.yml',import.meta.url),'utf8');
 const p=readFileSync(new URL('../.github/workflows/sdk-periodic-regression.yml',import.meta.url),'utf8');
 assert.ok(i.includes('full?contractCheck(mod,g,characters,{games:200}):smokeContractCheck'));
 assert.ok(i.includes('games:1,count,seed:7'));
 assert.ok(!w.slice(0,w.indexOf('  boot:')).includes('--full'));
 assert.ok(w.slice(w.indexOf('  post_changed:')).includes('tools/sdk-intake.mjs "$BASE" --full'));
 assert.ok(p.includes('tools/sdk-intake.mjs "$BASE" --full'));
 assert.ok(p.includes('sdk-new-game-contract-checkpoint'));
 for(const file of ['sdk-connectivity.yml','las-vegas.yml']){
  const s=readFileSync(new URL('../.github/workflows/'+file,import.meta.url),'utf8');
  assert.ok(s.includes("needs.scope.outputs.run == 'true'"));
  assert.ok(s.includes('Select semantic change scope'));
 }
});
