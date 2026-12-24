import {legacyPath} from './layout-paths.mjs';
// Strict for new active registrations; existing independent engines keep their dedicated tests.
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {parseCharacters} from '../sdk/core/characters.js';
import {contractCheck,simulate,buildPlayers} from '../sdk/core/runner.js';
import {makeRng} from '../sdk/core/rng.js';
import {drawSeats} from '../sdk/core/seating.js';
import {isDeepStrictEqual} from 'node:util';
import {THEME_IDS,RECOMMENDED,AUTO_EXCLUDED} from '../sdk/core/theme-spec.js';

export function newActiveEntries(previous,current){
 const old=new Map(previous.map(g=>[g.id,g]));
 return current.filter(g=>!g.retired&&!g.test&&(!old.has(g.id)||old.get(g.id).retired||old.get(g.id).test));
}
export function registryErrors(games){
 const errors=[],ids=new Set();
 for(const g of games){
  if(typeof g.id!=='string'||!/^[a-z0-9][a-z0-9-]*$/.test(g.id)||ids.has(g.id))errors.push('invalid/duplicate game ID: '+g.id);
  ids.add(g.id);
  const standalone=typeof g.standaloneHtml==='string'&&g.standaloneHtml===`standalone/${g.id}/index.html`;
  const networkOK=g.standaloneNetwork===1&&Number.isInteger(g.net?.guests)&&g.net.guests>=1&&g.net.guests<=3&&(g.net.multiGuests==null||(Number.isInteger(g.net.multiGuests)&&g.net.multiGuests>=g.net.guests&&g.net.multiGuests<=3));
  if(g.standaloneHtml!=null&&(!standalone||(g.net&&!networkOK)))errors.push(g.id+': invalid standalone entry or unsupported network');
  if((!standalone||g.file!=null)&&(typeof g.file!=='string'||!/^(?:[a-z0-9_][a-z0-9_-]*\/)*[a-z0-9][a-z0-9-]*\.js$/.test(g.file)))errors.push(g.id+': invalid entry file');
  if(!Number.isInteger(g.compatVersion)||g.compatVersion<1)errors.push(g.id+': invalid compatVersion');
  if(!standalone&&!g.retired&&!g.test&&!AUTO_EXCLUDED.includes(g.id)&&!THEME_IDS.includes(RECOMMENDED[g.id]))errors.push(g.id+': no valid recommended theme');
 }
 return errors;
}

export function highRiskPaths(paths){
 const risky=/^(?:core\/(?:storage|backup|drive-sync|drive-transport|drive-hash|schema|compat|multiplayer|netplay|online-link|online-lobby|dice-sync|draftosaurus-online|runner|records|family-profile|family-ledger|theme-migration)\.js|src\/(?:app|host|netguest|netroom|netui|online-ui|family-profile-ui|assets|ek-bridge|pkg-link)\.js|(?:workers?|server|cloudflare|functions)\/|(?:wrangler[^/]*|sw\.js)$)/;
 return paths.filter(p=>!/^docs\/.*\.md$/i.test(legacyPath(p))&&(risky.test(legacyPath(p))||/(?:^|\/)(?:migration|migrations|protocol|schema|save|storage|backup|restore|netplay|multiplayer|online)(?:[./_-]|$)/i.test(p)));
}
export function changedCompatibility(previous,current){
 const old=new Map(previous.map(g=>[g.id,g]));
 return current.filter(g=>old.has(g.id)&&(old.get(g.id).compatVersion!==g.compatVersion||Boolean(old.get(g.id).net)!==Boolean(g.net))).map(g=>g.id);
}
// New or altered actual connection contracts remain pre-deploy high risk.
export function connectionContractChanges(previous,current){
 const old=new Map(previous.filter(g=>g.net&&!g.retired&&!g.test).map(g=>[g.id,g]));
 const now=new Map(current.filter(g=>g.net&&!g.retired&&!g.test).map(g=>[g.id,g]));
 return [...new Set([...old.keys(),...now.keys()])].filter(id=>{
  const a=old.get(id),b=now.get(id);
  return !a||!b||!isDeepStrictEqual([a.file,a.players,a.net,a.compatVersion],[b.file,b.players,b.net,b.compatVersion]);
 });
}
export function releaseRisk(root,base){
 if(!/^[0-9a-f]{40}$/i.test(base||''))throw Error('Valid base required');
 const paths=execFileSync('git',['diff','--name-only','--no-renames','-z',base,'HEAD'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
 const old=JSON.parse(execFileSync('git',['show',base+':games/index.json'],{cwd:root,encoding:'utf8'}));
 const now=JSON.parse(readFileSync(join(root,'games/index.json'),'utf8'));
 const reasons=[...highRiskPaths(paths),...changedCompatibility([...old.games,...(old.archivedGames||[])],[...now.games,...(now.archivedGames||[])]).map(id=>'compat:'+id),...connectionContractChanges([...old.games,...(old.archivedGames||[])],[...now.games,...(now.archivedGames||[])]).map(id=>'connection:'+id)];
 return {highRisk:reasons.length>0,reasons};
}

// Fast registration smoke; full contractCheck remains unchanged and runs after deployment.
export function smokeContractCheck(mod,entry,characters){
 const problems=[],sims=[],m=mod?.meta;
 if(!m)return {ok:false,problems:['meta missing'],sims,warnings:[]};
 for(const key of ['id','name','version'])if(typeof m[key]!=='string'||!m[key]||entry[key]!==m[key])problems.push('meta mismatch: '+key);
 if(!m.players||!Number.isInteger(m.players.min)||!Number.isInteger(m.players.max)||m.players.min<1||m.players.max<m.players.min||entry.players?.min!==m.players.min||entry.players?.max!==m.players.max)problems.push('player count mismatch');
 for(const fn of ['newGame','legalMoves','applyMove','botChoose','currentSeat','isOver','result','mount'])if(typeof mod[fn]!=='function')problems.push('missing function: '+fn);
 for(const key of ['accent','table','table2'])if(entry.theme?.[key]!=null&&!/^#[0-9a-f]{6}$/i.test(entry.theme[key]))problems.push('invalid theme color: '+key);
 if(problems.length)return {ok:false,problems,sims,warnings:[]};
 const max=Math.min(m.players.max,characters.filter(c=>c.status!=='retired').length+1);
 if(max<m.players.min)problems.push('insufficient characters for minimum player count');
 for(let count=m.players.min;count<=max;count++){
  const result=simulate(mod,characters,{games:1,count,seed:7});sims.push(result);
  if(result.ok!==1||result.errors||result.illegal)problems.push(count+' players: smoke failed '+(result.firstError||'illegal move'));
  try{
   const rng=makeRng(3),seats=drawSeats({characters,count,rng}),players=buildPlayers(seats,characters,m.id);
   const state=mod.newGame({players:players.map(p=>({seat:p.seat,human:p.human,characterId:p.characterId})),options:{},rng});
   const json=JSON.stringify(state);
   if(json!==JSON.stringify(JSON.parse(json)))problems.push(count+' players: JSON roundtrip failed');
  }catch(error){problems.push(count+' players: newGame '+error.message);}
 }
 const a=simulate(mod,characters,{games:1,count:m.players.min,seed:11}),b=simulate(mod,characters,{games:1,count:m.players.min,seed:11});
 if(a.ok!==1||b.ok!==1||a.errors||b.errors||a.illegal||b.illegal||!isDeepStrictEqual(a.perCharacter,b.perCharacter)||!isDeepStrictEqual(a.reasons,b.reasons)||!isDeepStrictEqual(a.seatWinRate,b.seatWinRate))problems.push('seed smoke failed');
 return {ok:!problems.length,problems,sims,warnings:[]};
}
export async function runIntake({root,base,full=false}){
 const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
 const current=read('games/index.json').games;
 const errors=registryErrors(current);
 if(errors.length)throw Error(errors.join('\n'));
 for(const g of current){
  if(g.file&&!existsSync(join(root,'games',g.file)))throw Error(g.id+': entry file missing');
  if(g.standaloneHtml&&!existsSync(join(root,g.standaloneHtml)))throw Error(g.id+': standalone HTML missing');
  if(g.standaloneHtml&&g.net&&(!existsSync(join(root,'tests',g.id+'.net.browser.py'))||!existsSync(join(root,'tests',g.id+'.net.test.mjs'))))throw Error(g.id+': standalone multiplayer browser/native tests missing');
 }
 if(!base||!(/^[0-9a-f]{40}$/i.test(base)))throw Error('A valid base commit is required');
 const previous=JSON.parse(execFileSync('git',['show',base+':games/index.json'],{cwd:root,encoding:'utf8'})).games;
 const {characters,errors:charErrors}=parseCharacters(read('sdk/data/characters.json'));
 if(charErrors.length)throw Error('Character catalog invalid: '+charErrors.join('; '));
 const newGames=newActiveEntries(previous,current);
 for(const g of newGames){
  if(g.standaloneHtml){
   if(g.players?.max>=2&&!g.net)throw Error(g.id+': multiplayer required for new multiplayer-capable standalone games');
   // Standalone does not pretend to have a turn-runner module. Require its actual browser acceptance test.
   if(!existsSync(join(root,'tests',g.id+'.browser.py')))throw Error(g.id+': standalone browser test missing');
   if(g.net&&(!existsSync(join(root,'tests',g.id+'.net.browser.py'))||!existsSync(join(root,'tests',g.id+'.net.test.mjs'))))throw Error(g.id+': standalone multiplayer browser/native tests missing');
   console.log(JSON.stringify({id:g.id,phase:'standalone-intake',ok:true,requiresBrowser:true}));
   continue;
  }
  const familyIds=['uno-expansion','uno-all-wild','uno-no-mercy','uno-spin','uno-golf'];
  const testFile=familyIds.includes(g.id)?'uno-family-integration.test.mjs':g.id+'.test.mjs';
  if(!existsSync(join(root,'tests',testFile)))throw Error(g.id+': required tests/'+testFile+' missing');
  const mod=(await import(pathToFileURL(join(root,'games',g.file)).href)).default;
  if(g.net&&(!mod?.meta?.net||typeof mod.viewFor!=='function'))throw Error(g.id+': missing multiplayer contract');
  const r=full?contractCheck(mod,g,characters,{games:200}):smokeContractCheck(mod,g,characters);
  console.log(JSON.stringify({id:g.id,phase:full?'full-post-deploy':'smoke',ok:r.ok,problems:r.problems,warnings:r.warnings??[],counts:r.sims.map(s=>({players:s.count,completed:s.ok,illegal:s.illegal,errors:s.errors}))}));
  if(!r.ok)throw Error(g.id+': '+r.problems.join('; '));
 }
 console.log('Registry verified: '+current.length+' entries; new active games verified: '+newGames.length);
 return newGames.length;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const root=fileURLToPath(new URL('../',import.meta.url)),base=process.argv[2];
 if(process.argv.includes('--risk'))console.log(JSON.stringify(releaseRisk(root,base)));
 else await runIntake({root,base,full:process.argv.includes('--full')});
}
