// Authoring-only helpers. No API, no runtime changes, no automatic publication.
import {validateDialoguePack} from '../sdk/core/dialogue.js';
const own=(o,k)=>o&&Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined;
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const copy=x=>JSON.parse(JSON.stringify(x));
const clean=s=>s.normalize('NFC').trim();
const fingerprint=s=>clean(s).replace(/[\s\p{P}\p{S}]/gu,'').toLowerCase()||clean(s);
const ID=/^[a-z0-9][a-z0-9-]{1,31}$/;
const EVENT=/^[a-z][a-z0-9._-]{0,79}$/;
const requireOK=(ok,msg)=>{if(!ok)throw Error(msg)};
export const activeCharacters=roster=>roster.characters.filter(c=>c.status!=='retired');
export const eligible=g=>!g.retired&&g.players?.max>1;
export function verifySpec(spec,roster,master){
 const all=activeCharacters(roster), ids=new Set(all.map(c=>c.id));
 requireOK(obj(spec)&&spec.schemaVersion===1&&ID.test(spec.gameId)&&obj(spec.events),'invalid spec header');
 requireOK(Object.keys(spec.events).length>0,'empty spec');
 requireOK(all.every(c=>own(master.profiles,c.id)),'master profile missing');
 for(const [key,e] of Object.entries(spec.events)){
  requireOK(EVENT.test(key)&&obj(e)&&typeof e.meaning==='string'&&e.meaning.trim()&&typeof e.trigger==='string'&&e.trigger.trim(),'event meaning/trigger: '+key);
  requireOK(Array.isArray(e.publicFacts)&&e.publicFacts.every(x=>typeof x==='string'&&x.trim()),'public facts: '+key);
  requireOK(Array.isArray(e.forbidden)&&e.forbidden.length>0&&e.forbidden.every(x=>typeof x==='string'&&x.trim()),'forbidden facts: '+key);
  requireOK(['ambient','normal','high'].includes(e.priority)&&['none','optional','required'].includes(e.target),'policy: '+key);
  requireOK(Number.isInteger(e.minLines)&&e.minLines>=1&&e.minLines<=8,'minLines: '+key);
  requireOK(Array.isArray(e.pairs),'pairs: '+key);
  const seen=new Set();
  for(const p of e.pairs){
   const c=all.find(c=>c.id===p.speaker), rel=c?.relations?.some(r=>r.id===p.target)||Object.keys(c?.withLines?.[p.target]||{}).length>0;
   requireOK(e.target!=='none'&&ids.has(p.speaker)&&ids.has(p.target)&&p.speaker!==p.target&&rel,'unapproved pair: '+key);
   requireOK(typeof p.reason==='string'&&p.reason.trim()&&Number.isInteger(p.minLines)&&p.minLines>=1&&p.minLines<=8,'pair reason/minLines: '+key);
   const id=p.speaker+'/'+p.target;requireOK(!seen.has(id),'duplicate pair '+id);seen.add(id);
  }
  const policy=Object.fromEntries(['priority','target','chance','cooldownMs','fallback'].filter(k=>e[k]!==undefined).map(k=>[k,e[k]]));
  requireOK(!validateDialoguePack({schemaVersion:1,gameId:spec.gameId,events:{[key]:policy}},spec.gameId,[...ids]).length,'invalid policy '+key);
 }
 return spec;
}
export function emptyPack(spec,master){
 return {schemaVersion:1,gameId:spec.gameId,packVersion:'1.0.0',profileVersion:master.profileVersion,events:Object.fromEntries(Object.entries(spec.events).map(([key,e])=>[key,{...Object.fromEntries(['target','priority','chance','cooldownMs','fallback'].filter(k=>e[k]!==undefined).map(k=>[k,e[k]])),lines:{}}]))};
}
export function auditPack(pack,roster,spec=null){
 const ids=activeCharacters(roster).map(c=>c.id), errors=[...validateDialoguePack(pack,pack?.gameId,roster.characters.map(c=>c.id))], warnings=[], missing=[];
 let general=0, pairLines=0, covered=0, expected=0;const same=new Map(), unique=new Set();
 if(errors.length)return {errors,warnings,missing,general,pairLines,covered,expected,unique:0};
 const inspect=(lines,where,speaker,key)=>{
  const seen=new Set();
  for(const t of lines){
   const f=fingerprint(t);
   if(seen.has(f))errors.push('duplicate in cell '+where+': '+t);seen.add(f);unique.add(f);
   if(t.length>40)warnings.push('long line '+where+': '+t);
   const entry=same.get(key+'|'+f)||new Set();entry.add(speaker);same.set(key+'|'+f,entry);
  }
 };
 if(spec&&spec.gameId!==pack.gameId)errors.push('spec/pack game mismatch');
 const keys=spec?Object.keys(spec.events):Object.keys(pack.events);
 for(const key of Object.keys(pack.events))if(spec&&!own(spec.events,key))errors.push('unapproved event '+key);
 for(const key of keys){
  const e=own(pack.events,key)||{},s=own(spec?.events,key);
  if(s)for(const k of ['target','priority','chance','cooldownMs','fallback'])if(JSON.stringify(e[k])!==JSON.stringify(s[k]))errors.push('policy mismatch '+key+'/'+k);
  for(const id of ids){
   const arr=own(e.lines,id)||[];const min=s?.minLines??1;expected+=min;covered+=Math.min(min,arr.length);
   if(arr.length<min)missing.push({event:key,speaker:id,need:min-arr.length});
  }
  for(const [id,arr] of Object.entries(e.lines||{})){general+=arr.length;inspect(arr,key+'/'+id,id,key);}
  for(const p of s?.pairs||[]){
   const arr=own(own(e.pairs,p.speaker),p.target)||[];expected+=p.minLines;covered+=Math.min(p.minLines,arr.length);
   if(arr.length<p.minLines)missing.push({event:key,speaker:p.speaker,target:p.target,need:p.minLines-arr.length});
  }
  for(const [id,targets] of Object.entries(e.pairs||{}))for(const [target,arr] of Object.entries(targets)){
   if(s&&!s.pairs.some(p=>p.speaker===id&&p.target===target))errors.push('unapproved pair '+key+'/'+id+'/'+target);
   pairLines+=arr.length;inspect(arr,key+'/'+id+'/'+target,id,key);
  }
 }
 for(const [k,v] of same)if(v.size>=3)warnings.push('shared wording across '+v.size+' characters: '+k);
 return {errors,warnings,missing,general,pairLines,covered,expected,unique:unique.size};
}
// Build independent character batches from missing cells. A batch carries the full
// relevant profile and facts; AI authors only the requested additional strings.
export function makeOrders(spec,pack,roster,master,batchSize=4){
 verifySpec(spec,roster,master);requireOK(Number.isInteger(batchSize)&&batchSize>=1&&batchSize<=10,'batchSize 1..10');
 const audit=auditPack(pack,roster,spec);requireOK(!audit.errors.length,audit.errors.join('\n'));
 const ids=[...new Set(audit.missing.map(x=>x.speaker))],out=[];
 for(let i=0;i<ids.length;i+=batchSize){
  const group=ids.slice(i,i+batchSize);
  const characters=activeCharacters(roster).filter(c=>group.includes(c.id)).map(c=>({id:c.id,name:c.name,traits:c.traits,relations:c.relations,profile:master.profiles[c.id],examples:c.lines,existingGameLines:c.gameTweaks?.[spec.gameId]?.lines||{},existingPairLines:c.withLines||{}}));
  const requests=audit.missing.filter(x=>group.includes(x.speaker)).map(x=>{
   const e=spec.events[x.event],v=pack.events[x.event];
   return {...x,meaning:e.meaning,trigger:e.trigger,publicFacts:e.publicFacts,forbidden:e.forbidden,targetPolicy:e.target,priority:e.priority,existing:(x.target?own(own(v?.pairs,x.speaker),x.target):own(v?.lines,x.speaker))||[]};
  });
  out.push({schemaVersion:1,gameId:spec.gameId,profileVersion:master.profileVersion,batch:i/batchSize+1,rules:master.authoring.rules,characters,requests,outputContract:{schemaVersion:1,gameId:spec.gameId,profileVersion:master.profileVersion,entries:[{event:'event id',speaker:'character id',target:'optional actual target id (omit for general)',lines:['new original line']}] }});
 }
 return out;
}
// Merge one batch transactionally. No writes, no replacement or policy changes.
export function mergeBatch(spec,pack,batch,roster,master){
 verifySpec(spec,roster,master);
 requireOK(batch?.schemaVersion===1&&batch.gameId===spec.gameId&&batch.profileVersion===master.profileVersion&&Array.isArray(batch.entries)&&batch.entries.length>0,'invalid batch header');
 const before=auditPack(pack,roster,spec);requireOK(!before.errors.length,before.errors.join('\n'));
 const need=new Map(before.missing.map(x=>[[x.event,x.speaker,x.target||''].join('|'),x.need])),out=copy(pack),seen=new Set();
 for(const b of batch.entries){
  requireOK(obj(b)&&typeof b.event==='string'&&typeof b.speaker==='string'&&(b.target===undefined||typeof b.target==='string')&&Array.isArray(b.lines)&&b.lines.length>0,'invalid entry');
  const key=[b.event,b.speaker,b.target||''].join('|');requireOK(!seen.has(key),'duplicate batch cell '+key);seen.add(key);
  requireOK(need.has(key)&&b.lines.length<=need.get(key),'unexpected or excessive lines '+key);
  const e=out.events[b.event];let holder;
  if(b.target){e.pairs||={};e.pairs[b.speaker]||={};holder=e.pairs[b.speaker];}else{e.lines||={};holder=e.lines;}
  const id=b.target||b.speaker,arr=holder[id]||[],used=new Set(arr.map(fingerprint));
  for(const raw of b.lines){
   requireOK(typeof raw==='string'&&raw.trim()&&raw.length<=80,'bad text '+key);
   const t=clean(raw),f=fingerprint(t);requireOK(!used.has(f),'duplicate text '+key);used.add(f);arr.push(t);
  }
  holder[id]=arr;
 }
 const audit=auditPack(out,roster,spec);requireOK(!audit.errors.length,audit.errors.join('\n'));return out;
}
