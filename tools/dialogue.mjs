#!/usr/bin/env node
import {dialoguePackPath} from '../sdk/core/dialogue.js';
// CLI: all output drafts live outside runtime data until an explicit publish step.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {activeCharacters,eligible,verifySpec,emptyPack,auditPack,makeOrders,mergeBatch} from './dialogue-authoring.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const put=(p,o)=>{mkdirSync(dirname(p),{recursive:true});writeFileSync(p,JSON.stringify(o,null,2)+'\n');};
const roster=read(join(root,'sdk/data/characters.json')),master=read(join(root,'sdk/data/dialogue/profiles.json')),catalog=read(join(root,'games/index.json'));
const [cmd,id,arg,extra]=process.argv.slice(2);
const game=g=>catalog.games.find(x=>x.id===g);
const live=g=>join(root,dialoguePackPath(g));
const specPath=g=>join(root,'tools/dialogue-events',g+'.json');
const summary=a=>({general:a.general,pairLines:a.pairLines,total:a.general+a.pairLines,unique:a.unique,covered:a.covered,expected:a.expected,gaps:a.missing.length,errors:a.errors.length,warnings:a.warnings.length});
function loadSpec(g){const s=read(specPath(g));if(s.gameId!==g)throw Error('wrong spec gameId');return verifySpec(s,roster,master);}
function validGame(g){const e=game(g);if(!e||!eligible(e))throw Error('not an active multiplayer game: '+g);return e;}
function loadDraft(g,p){return existsSync(p)?read(p):existsSync(live(g))?read(live(g)):emptyPack(loadSpec(g),master);}
function audit(g,p,strict=false){
 const spec=existsSync(specPath(g))?loadSpec(g):null;
 if(strict&&!spec)throw Error('event spec required');
 const pack=read(p);if(pack.gameId!==g)throw Error('wrong pack gameId');
 const a=auditPack(pack,roster,spec);console.log(JSON.stringify({game:g,...summary(a),errors:a.errors,warnings:a.warnings,missing:a.missing},null,2));
 if(a.errors.length||a.missing.length)process.exitCode=1;return a;
}
try{
 if(cmd==='status'){
  const rows=catalog.games.map(g=>{
   if(!eligible(g))return {id:g.id,status:g.retired?'retired':'solo-skip'};
   if(!existsSync(live(g.id)))return {id:g.id,status:g.dialoguePack?'missing-pack':'pending'};
   try{const a=auditPack(read(live(g.id)),roster,existsSync(specPath(g.id))?loadSpec(g.id):null);return {id:g.id,status:a.errors.length||a.missing.length?'needs-review':g.dialoguePack?'registered':'unregistered',...summary(a),spec:existsSync(specPath(g.id))};}
   catch(e){return {id:g.id,status:'invalid',error:e.message};}
  });console.log(JSON.stringify(rows,null,2));
 }else if(cmd==='audit'){
  validGame(id);audit(id,arg?resolve(arg):live(id));
 }else if(cmd==='plan'){
  validGame(id);const dir=resolve(arg||join(root,'tools/dialogue-work',id)),draft=join(dir,'draft.json');
  const spec=loadSpec(id),pack=loadDraft(id,draft),orders=makeOrders(spec,pack,roster,master,extra===undefined?4:Number(extra));
  if(!existsSync(draft))put(draft,pack);
  put(join(dir,'orders.json'),orders);console.log(JSON.stringify({draft,orders:orders.length,requests:orders.reduce((n,o)=>n+o.requests.length,0),newLines:orders.reduce((n,o)=>n+o.requests.reduce((m,r)=>m+r.need,0),0)},null,2));
 }else if(cmd==='merge'){
  validGame(id);if(!arg||!extra)throw Error('merge requires draft path and batch path');
  const draft=resolve(arg),batch=read(resolve(extra));if(draft===live(id))throw Error('merge into a draft, not a live pack');
  const pack=mergeBatch(loadSpec(id),read(draft),batch,roster,master);put(draft,pack);
  console.log(JSON.stringify(summary(auditPack(pack,roster,loadSpec(id))),null,2));
 }else if(cmd==='check'){
  validGame(id);if(!arg)throw Error('check requires draft path');audit(id,resolve(arg),true);
 }else{
  console.log('node tools/dialogue.mjs status\nnode tools/dialogue.mjs audit <game> [pack]\nnode tools/dialogue.mjs plan <game> [work-dir] [characters-per-batch]\nnode tools/dialogue.mjs merge <game> <draft.json> <batch.json>\nnode tools/dialogue.mjs check <game> <draft.json>');if(cmd)process.exitCode=1;
 }
}catch(e){console.error(e.message);process.exitCode=1;}
