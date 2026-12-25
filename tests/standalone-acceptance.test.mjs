import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {candidates,filesFor,submissionErrors,verifyTap,verifySimulationTap,verifyPermanentSnapshot,sha256} from '../tools/standalone-acceptance.mjs';
const g={id:'test-gate',version:'1',players:{min:2,max:3},standaloneHtml:'standalone/test-gate/index.html',acceptanceVersion:1,standaloneNetwork:1,net:{guests:1,multiGuests:2}};
test('new and changed accepted games are gated; untouched legacy games are not',()=>{
 assert.deepEqual(candidates([], [g],['games/index.json']),[g]);
 assert.deepEqual(candidates([g],[g],[]),[]);
 assert.deepEqual(candidates([g],[g],[g.standaloneHtml]),[g]);
 const old={...g};delete old.acceptanceVersion;
 assert.deepEqual(candidates([old],[old],[g.standaloneHtml]),[]);
 assert.deepEqual(candidates([g],[old],[g.standaloneHtml]),[old]);
});
test('TAP must contain at least one real executed passing test and no skipped/todo',()=>{
 const good='# tests 2\n# pass 2\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n';
 verifyTap(good);
 const matrix=[{players:2,difficulty:'hard',option:'default',games:100,seed:123}];
 assert.throws(()=>verifySimulationTap(good,matrix));
 verifySimulationTap('ok 1 - sim:2:hard:default:100:123\n'+good,matrix);
 for(const bad of ['',good.replace('pass 2','pass 1'),good.replace('skipped 0','skipped 1'),good.replace('tests 2','tests 0')])assert.throws(()=>verifyTap(bad));
});
test('missing files, stale hash, approval, failure or missing scenarios reject; only host NOT_RUN delegated',()=>{
 const r=mkdtempSync(join(tmpdir(),'ba-test-'));
 try{
  const put=(p,v)=>{mkdirSync(join(r,p.split('/').slice(0,-1).join('/')),{recursive:true});writeFileSync(join(r,p),typeof v==='string'?v:JSON.stringify(v))};
  assert.ok(submissionErrors(r,g,{checkHistory:false}).length);
  const html='<script>const x=1</script>';
  for(const p of filesFor(g.id,true))put(p,'fixture');
  put(g.standaloneHtml,html);put('tests/test-gate.manifest.json',g);
  const keys=['jsSyntax','embeddedAssets','embeddedEngines','selfEngineSimulation','aiSkillTierVerification','nativeMultiplayerE2E'];
  const v={gameId:g.id,version:g.version,baseCommit:'a'.repeat(40),htmlPath:g.standaloneHtml,htmlSha256:sha256(html),htmlBytes:Buffer.byteLength(html),supportedPlayers:g.players,userApproval:{approved:true},supportedOptions:['default'],
   checks:Object.fromEntries([...keys.map(k=>[k,{status:'PASS'}]),...['realBrowserArchiveHost','liveOnlineWorker','liveLocalWebRTC'].map(k=>[k,{status:'NOT_RUN'}])]),
   simulationMatrix:[2,3].flatMap(players=>['easy','normal','hard','random'].map(difficulty=>({players,difficulty,option:'default',seed:123,games:100,errors:0})))};
  const path='tests/test-gate.validation.json';put(path,v);
  assert.deepEqual(submissionErrors(r,g,{checkHistory:false}),[]);
  v.userApproval.approved=false;v.htmlSha256='bad';v.checks.jsSyntax.status='NOT_RUN';v.simulationMatrix.pop();put(path,v);
  const errors=submissionErrors(r,g,{checkHistory:false}).join(' ');
  for(const expected of ['approval','SHA-256','jsSyntax','simulation'])assert.ok(errors.includes(expected),errors);
 }finally{rmSync(r,{recursive:true,force:true});}
});

import {nextSnapshot} from '../tools/permanent-ids.mjs';
test('candidate permanent ID snapshot is generated exactly and may add but never remove or alter unrelated IDs',()=>{
 const old={games:['existing'],characters:['c'],achievements:['a'],sound:{all:['s']},art:{},text:{},compat:{existing:2}};
 const cur={...old,games:['existing','test-gate'],compat:{existing:2,'test-gate':1}};
 const base=nextSnapshot(old,old), expected=nextSnapshot(base,cur);
 verifyPermanentSnapshot(base,expected,cur);
 assert.throws(()=>verifyPermanentSnapshot(base,base,cur));
 assert.throws(()=>verifyPermanentSnapshot(base,{...expected,characters:['c','fake']},cur));
 assert.throws(()=>verifyPermanentSnapshot(base,expected,{...cur,compat:{existing:1,'test-gate':1}}));
 assert.throws(()=>verifyPermanentSnapshot(base,expected,{...cur,characters:[]}));
});
