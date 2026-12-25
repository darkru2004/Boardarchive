// Standalone delivery gate. No AI/API calls. The candidate never writes the final verdict.
import {readFileSync,existsSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {currentIds,diffIds,nextSnapshot} from './permanent-ids.mjs';

export const sha256=b=>createHash('sha256').update(b).digest('hex');
const json=(root,p)=>JSON.parse(readFileSync(join(root,p),'utf8'));
const git=(root,args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024}).trim();
const idOK=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(x);
const active=g=>g&&!g.retired&&!g.test&&g.standaloneHtml===`standalone/${g.id}/index.html`;
export function filesFor(id,network){
 if(!idOK(id))throw Error('Invalid game ID');
 return [`tests/${id}.manifest.json`,`tests/${id}.validation.json`,`tests/${id}.sim.test.mjs`,`tests/${id}.sim.report.txt`,`tests/${id}.browser.py`,...(network?[`tests/${id}.net.test.mjs`,`tests/${id}.net.browser.py`]:[])];
}
export function candidates(before,after,paths){
 const prev=new Map(before.map(g=>[g.id,g]));
 return after.filter(g=>active(g)&&(!active(prev.get(g.id))||
  // Only grandfather existing titles without the new evidence package. All future submissions are managed.
  (paths.some(p=>p===g.standaloneHtml||p.startsWith(`standalone/${g.id}/`)||p.startsWith(`tests/${g.id}.`))&&
   (paths.includes(`tests/${g.id}.validation.json`)||g.acceptanceVersion===1||prev.get(g.id)?.acceptanceVersion===1))||
  ((g.acceptanceVersion===1||prev.get(g.id)?.acceptanceVersion===1)&&!isDeepStrictEqual(g,prev.get(g.id)))));
}
export function submissionErrors(root,entry,{base,checkHistory=true}={}){
 const e=[],id=entry.id,net=entry.players?.max>=2;
 if(!idOK(id))return ['Invalid game ID'];
 if(entry.acceptanceVersion!==1)e.push('manifest: acceptanceVersion must be 1');
 if(!Number.isInteger(entry.players?.min)||!Number.isInteger(entry.players?.max)||entry.players.min<1||entry.players.max<entry.players.min||entry.players.max>12)e.push('manifest: invalid player range');
 if(net&&(entry.standaloneNetwork!==1||!Number.isInteger(entry.net?.guests)||entry.net.guests<1||entry.net.guests>Math.min(entry.players.max-1,3)||!Number.isInteger(entry.net?.multiGuests??entry.net?.guests)||(entry.net.multiGuests??entry.net.guests)<entry.net.guests||(entry.net.multiGuests??entry.net.guests)>Math.min(entry.players.max-1,3)))e.push('manifest: network contract missing/invalid');
 if(!net&&(entry.net||entry.standaloneNetwork))e.push('manifest: solo cannot declare network');
 const required=filesFor(id,net);
 for(const p of [entry.standaloneHtml,...required])if(!existsSync(join(root,p)))e.push('Missing: '+p);
 let m,v;
 try{m=json(root,`tests/${id}.manifest.json`);if(!isDeepStrictEqual(m,entry))e.push('Submitted manifest differs from registered entry');}catch{e.push('Missing or invalid manifest JSON');}
 try{v=json(root,`tests/${id}.validation.json`);}catch{e.push('Missing or invalid validation JSON');return e;}
 if(v.gameId!==id||v.version!==entry.version||v.htmlPath!==entry.standaloneHtml||!isDeepStrictEqual(v.supportedPlayers,entry.players))e.push('Validation identity/version/path/player mismatch');
 if(existsSync(join(root,entry.standaloneHtml))){
  const b=readFileSync(join(root,entry.standaloneHtml));if(v.htmlSha256!==sha256(b)||v.htmlBytes!==b.length)e.push('Final HTML SHA-256 or size mismatch');
 }
 if(v.userApproval?.approved!==true)e.push('Final user play approval not recorded (userApproval.approved=true required)');
 const checks=v.checks??{};
 const developer=['jsSyntax','embeddedAssets','embeddedEngines','selfEngineSimulation',...(entry.players?.max>1?['aiSkillTierVerification','nativeMultiplayerE2E']:[])];
 for(const key of developer){if(checks[key]?.status!=='PASS')e.push('Developer check not PASS: '+key);}
 for(const [key,value] of Object.entries(checks)){
  if(!['PASS','FAIL','NOT_RUN','N/A'].includes(value?.status))e.push('Invalid check status: '+key);
  // Unexecuted host checks are specifically delegated to GitHub. Nothing else is silently waived.
  const ci=['realBrowserArchiveHost','liveOnlineWorker','liveLocalWebRTC'].includes(key);
  if(value?.status==='FAIL'||(value?.status==='NOT_RUN'&&!ci))e.push('Unresolved developer check: '+key);
  if(value?.status==='N/A'&&!(entry.players?.max===1&&['liveOnlineWorker','liveLocalWebRTC','nativeMultiplayerE2E','aiSkillTierVerification'].includes(key)))e.push('Unsupported N/A: '+key);
 }
 if(!checks.realBrowserArchiveHost||net&&(!checks.liveOnlineWorker||!checks.liveLocalWebRTC))e.push('Explicit host/transport statuses missing');
 if(!/^[0-9a-f]{40}$/.test(v.baseCommit||''))e.push('Invalid validation base SHA');
 else if(checkHistory&&base){
  try{
   git(root,['merge-base','--is-ancestor',v.baseCommit,base]);
   const changes=git(root,['diff','--name-only',v.baseCommit,base,'--','platform','sdk/core','sdk/src','sdk/data','sw.js','index.html']);
   if(changes)e.push('Host contract changed after developer validation; rebase and revalidate');
  }catch{e.push('Validation base unavailable/not ancestor of PR base');}
 }
 if(!Array.isArray(v.simulationMatrix)||!v.simulationMatrix.length)e.push('Missing simulationMatrix (players/difficulty/option/seed/games/errors)');
 else{
  const matrix=v.simulationMatrix,opts=v.supportedOptions;
  if(!Array.isArray(opts)||!opts.length||opts.some(s=>typeof s!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(s))||new Set(opts).size!==opts.length)e.push('Declare supportedOptions (default if no variants)');
  const difficulties=entry.players?.max>1?['easy','normal','hard','random']:['solo'];
  for(let n=entry.players.min;n<=entry.players.max;n++)for(const d of difficulties)for(const opt of Array.isArray(opts)?opts:[]){
   const row=matrix.find(r=>r.players===n&&r.difficulty===d&&r.option===opt);
   if(!row||!Number.isInteger(row.games)||row.games<1||row.errors!==0||!Number.isInteger(row.seed)|| (row.games<100&&!row.reductionReason))e.push(`Missing/failed simulation ${n}/${d}/${opt}`);
  }
 }
 return e;
}
function execute(cmd,args,root,timeout=300000){
 console.log('RUN',cmd,args.map(a=>String(a).replace(/[\r\n]/g,' ')).join(' '));
 const r=spawnSync(cmd,args,{cwd:root,encoding:'utf8',timeout,maxBuffer:12*1024*1024,env:{...process.env,PYTHONOPTIMIZE:'0'}});
 if(r.stdout)process.stdout.write(r.stdout);
 if(r.stderr)process.stderr.write(r.stderr);
 if(r.error||r.status!==0)throw Error(`${cmd} failed (${r.error?.code||r.status})`);
 return r.stdout||'';
}
export function verifyTap(s){
 const values=Object.fromEntries([...s.matchAll(/^# (tests|pass|fail|cancelled|skipped|todo) (\d+)\s*$/gm)].map(m=>[m[1],Number(m[2])]));
 if(!values.tests||values.pass!==values.tests||['fail','cancelled','skipped','todo'].some(k=>values[k]!==0))throw Error('Node test suite empty, failed, skipped or incomplete');
}
export function verifySimulationTap(s,matrix){
 verifyTap(s);
 const passed=new Set([...s.matchAll(/^ok \d+ - (sim:[^\r\n]+)\s*$/gm)].map(m=>m[1].trim()));
 for(const r of matrix){
  const name=`sim:${r.players}:${r.difficulty}:${r.option}:${r.games}:${r.seed}`;
  if(!passed.has(name))throw Error('Simulation scenario was not executed: '+name);
 }
}
function checkInline(root,entry){
 // HTMLParser handles raw script text without interpreting strings as HTML attributes.
 const tmp=mkdtempSync(join(tmpdir(),'ba-accept-'));
 try{
  execute('python',['tools/standalone-script-check.py',entry.standaloneHtml,tmp],root);
 }finally{rmSync(tmp,{recursive:true,force:true});}
}
export function plan(root,base){
 const prior=JSON.parse(git(root,['show',base+':games/index.json'])).games;
 const current=json(root,'games/index.json').games;
 const paths=git(root,['diff','--name-only','--no-renames',base,'HEAD']).split('\n').filter(Boolean);
 return {entries:candidates(prior,current,paths),paths};
}
export function verifyPermanentSnapshot(before,after,current){
 const diff=diffIds(before,current);
 if(diff.missing.length||diff.shrunk.length)throw Error('Permanent ID removal or compatibility regression');
 if(!isDeepStrictEqual(after,nextSnapshot(before,current)))throw Error('Permanent ID snapshot must be the exact additive generated result (node tools/permanent-ids.mjs --add)');
}
export function verifyScope(root,base,entries,paths){
 if(!entries.length)return;
 const allow=new Set(['games/index.json','precache.json','tests/fixtures/permanent-ids.json',...entries.flatMap(g=>filesFor(g.id,g.players.max>=2))]);
 const extra=paths.filter(p=>!allow.has(p)&&!entries.some(g=>p.startsWith(`standalone/${g.id}/`)));
 if(extra.length)throw Error('Candidate PR may not alter platform, gate, or other games: '+extra.join(', '));
 const before=JSON.parse(git(root,['show',base+':games/index.json']));
 const after=json(root,'games/index.json');
 const ids=new Set(entries.map(g=>g.id));
 if(!isDeepStrictEqual({...before,games:before.games.filter(g=>!ids.has(g.id))},{...after,games:after.games.filter(g=>!ids.has(g.id))}))throw Error('Unrelated registry/archived entries changed');
 const snapshot='tests/fixtures/permanent-ids.json';
 verifyPermanentSnapshot(JSON.parse(git(root,['show',base+':'+snapshot])),json(root,snapshot),currentIds(root));
}
export async function run(root,base,{staticOnly=false}={}){
 const {entries,paths}=plan(root,base);
 if(!entries.length){console.log('No new/managed standalone delivery');return;}
 verifyScope(root,base,entries,paths);
 const errors=entries.flatMap(g=>submissionErrors(root,g,{base}).map(s=>g.id+': '+s));
 if(errors.length)throw Error(errors.join('\n'));
 for(const g of entries){
  const id=g.id;
  checkInline(root,g);
  verifySimulationTap(execute('node',['--test','--test-reporter=tap',`tests/${id}.sim.test.mjs`],root),json(root,`tests/${id}.validation.json`).simulationMatrix);
  if(g.players.max>=2)verifyTap(execute('node',['--test','--test-reporter=tap',`tests/${id}.net.test.mjs`],root));
  if(staticOnly)continue;
  execute('python',['tools/standalone-acceptance.py',id,'single'],root,600000);
  if(g.players.max>=2){
   execute('python',['tools/standalone-acceptance.py',id,'local'],root,900000);
   execute('python',['tools/standalone-acceptance.py',id,'online'],root,900000);
  }
  console.log('ACCEPTANCE PASS',id,sha256(readFileSync(join(root,g.standaloneHtml))));
 }
 if(staticOnly)console.log('STATIC/NATIVE ONLY — NOT a release PASS');
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const root=fileURLToPath(new URL('../',import.meta.url)),base=process.argv[2];
 try{
  if(!/^[0-9a-f]{40}$/.test(base||''))throw Error('Need exact base SHA');
  if(process.argv.includes('--plan'))console.log(plan(root,base).entries.length);
  else await run(root,base,{staticOnly:process.argv.includes('--static-only')});
 }catch(e){console.error('STANDALONE GATE FAIL:',e.message);process.exitCode=1;}
}
