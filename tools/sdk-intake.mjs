// Strict for new active registrations; existing independent engines keep their dedicated tests.
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {parseCharacters} from '../core/characters.js';
import {contractCheck} from '../core/runner.js';
import {THEME_IDS,RECOMMENDED,AUTO_EXCLUDED} from '../core/theme-spec.js';

export function newActiveEntries(previous,current){
 const old=new Map(previous.map(g=>[g.id,g]));
 return current.filter(g=>!g.retired&&!g.test&&(!old.has(g.id)||old.get(g.id).retired||old.get(g.id).test));
}
export function registryErrors(games){
 const errors=[],ids=new Set();
 for(const g of games){
  if(typeof g.id!=='string'||!/^[a-z0-9][a-z0-9-]*$/.test(g.id)||ids.has(g.id))errors.push('invalid/duplicate game ID: '+g.id);
  ids.add(g.id);
  if(typeof g.file!=='string'||!/^[a-z0-9][a-z0-9-]*\.js$/.test(g.file))errors.push(g.id+': invalid entry file');
  if(!Number.isInteger(g.compatVersion)||g.compatVersion<1)errors.push(g.id+': invalid compatVersion');
  if(!g.retired&&!g.test&&!AUTO_EXCLUDED.includes(g.id)&&!THEME_IDS.includes(RECOMMENDED[g.id]))errors.push(g.id+': no valid recommended theme');
 }
 return errors;
}

export function highRiskPaths(paths){
 const risky=/^(?:core\/(?:storage|backup|schema|compat|multiplayer|netplay|online-link|online-lobby|dice-sync|draftosaurus-online|runner|records|family-profile|family-ledger|theme-migration)\.js|src\/(?:app|host|netguest|netroom|netui|online-ui|family-profile-ui|assets|ek-bridge|pkg-link)\.js|(?:workers?|server|cloudflare|functions)\/|(?:wrangler[^/]*|sw\.js)$)/;
 return paths.filter(p=>!/^docs\/.*\.md$/i.test(p)&&(risky.test(p)||/(?:^|\/)(?:migration|migrations|protocol|schema|save|storage|backup|restore|netplay|multiplayer|online)(?:[./_-]|$)/i.test(p)));
}
export function changedCompatibility(previous,current){
 const old=new Map(previous.map(g=>[g.id,g]));
 return current.filter(g=>old.has(g.id)&&(old.get(g.id).compatVersion!==g.compatVersion||Boolean(old.get(g.id).net)!==Boolean(g.net))).map(g=>g.id);
}
export function releaseRisk(root,base){
 if(!/^[0-9a-f]{40}$/i.test(base||''))throw Error('Valid base required');
 const paths=execFileSync('git',['diff','--name-only','--no-renames','-z',base,'HEAD'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
 const old=JSON.parse(execFileSync('git',['show',base+':games/index.json'],{cwd:root,encoding:'utf8'}));
 const now=JSON.parse(readFileSync(join(root,'games/index.json'),'utf8'));
 const reasons=[...highRiskPaths(paths),...changedCompatibility([...old.games,...(old.archivedGames||[])],[...now.games,...(now.archivedGames||[])]).map(id=>'compat:'+id)];
 return {highRisk:reasons.length>0,reasons};
}

export async function runIntake({root,base}){
 const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
 const current=read('games/index.json').games;
 const errors=registryErrors(current);
 if(errors.length)throw Error(errors.join('\n'));
 for(const g of current)if(!existsSync(join(root,'games',g.file)))throw Error(g.id+': entry file missing');
 if(!base||!(/^[0-9a-f]{40}$/i.test(base)))throw Error('A valid base commit is required');
 const previous=JSON.parse(execFileSync('git',['show',base+':games/index.json'],{cwd:root,encoding:'utf8'})).games;
 const {characters,errors:charErrors}=parseCharacters(read('data/characters.json'));
 if(charErrors.length)throw Error('Character catalog invalid: '+charErrors.join('; '));
 const newGames=newActiveEntries(previous,current);
 for(const g of newGames){
  if(!existsSync(join(root,'tests',g.id+'.test.mjs')))throw Error(g.id+': required tests/'+g.id+'.test.mjs missing');
  const mod=(await import(pathToFileURL(join(root,'games',g.file)).href)).default;
  if(g.net&&(!mod?.meta?.net||typeof mod.viewFor!=='function'))throw Error(g.id+': missing multiplayer contract');
  const r=contractCheck(mod,g,characters,{games:200});
  console.log(JSON.stringify({id:g.id,ok:r.ok,problems:r.problems,warnings:r.warnings??[],counts:r.sims.map(s=>({players:s.count,completed:s.ok,illegal:s.illegal,errors:s.errors}))}));
  if(!r.ok)throw Error(g.id+': '+r.problems.join('; '));
 }
 console.log('Registry verified: '+current.length+' entries; new active games verified: '+newGames.length);
 return newGames.length;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const root=fileURLToPath(new URL('../',import.meta.url)),base=process.argv[2];
 if(process.argv.includes('--risk'))console.log(JSON.stringify(releaseRisk(root,base)));
 else await runIntake({root,base});
}
