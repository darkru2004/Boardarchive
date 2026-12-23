// Dialogue v2: text selection only; never changes game state, RNG, rules or network traffic.
// Legacy ctx.say remains compatible. New games opt into ctx.dialogue.say for frequency/target controls.
import { linesFor, pairLinesFor } from './characters.js';
const ID = /^[a-z0-9][a-z0-9-]{1,31}$/;
const EVENT = /^[a-z][a-z0-9._-]{0,79}$/;
const PRIORITIES = new Set(['ambient','normal','high']);
const TARGETS = new Set(['none','optional','required']);
const own = (o,k) => o && Object.prototype.hasOwnProperty.call(o,k) ? o[k] : undefined;
const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const strings = x => Array.isArray(x) ? [...new Set(x.filter(s=>typeof s==='string'&&s.trim()))] : [];
const validLines = x => Array.isArray(x)&&x.length>0&&x.every(s=>typeof s==='string'&&s.trim()&&s.length<=80);
const bounded = (n,lo,hi,def) => typeof n==='number'&&Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):def;

// Pack format: per-event policies + character lines + explicit directed pair lines.
// Reject malformed packs as a unit; the legacy dialogue remains available.
export function validateDialoguePack(pack, gameId, characterIds) {
  const errors=[], ids=new Set(characterIds);
  if(!obj(pack)||pack.schemaVersion!==1||pack.gameId!==gameId||!obj(pack.events)||!ID.test(gameId))return ['invalid dialogue pack header'];
  for(const [key,e] of Object.entries(pack.events)){
    if(!EVENT.test(key)||!obj(e)){errors.push('invalid event '+key);continue;}
    if(e.priority!==undefined&&!PRIORITIES.has(e.priority))errors.push(key+': priority');
    if(e.target!==undefined&&!TARGETS.has(e.target))errors.push(key+': target');
    for(const [k,max] of [['chance',1],['cooldownMs',60000]])if(e[k]!==undefined&&!(typeof e[k]==='number'&&Number.isFinite(e[k])&&e[k]>=0&&e[k]<=max))errors.push(key+': '+k);
    if(e.fallback!==undefined&&(!Array.isArray(e.fallback)||e.fallback.some(k=>typeof k!=='string'||!EVENT.test(k))))errors.push(key+': fallback');
    if(e.lines!==undefined&&!obj(e.lines))errors.push(key+': lines');
    else for(const [id,a] of Object.entries(e.lines||{}))if(!ids.has(id)||!validLines(a))errors.push(key+': lines '+id);
    if(e.pairs!==undefined&&!obj(e.pairs))errors.push(key+': pairs');
    else for(const [id,m] of Object.entries(e.pairs||{})){
      if(!ids.has(id)||!obj(m)){errors.push(key+': pair speaker '+id);continue;}
      for(const [target,a] of Object.entries(m))if(!ids.has(target)||id===target||!validLines(a))errors.push(key+': pair '+id+'/'+target);
    }
    if(e.target==='none'&&Object.keys(e.pairs||{}).length)errors.push(key+': pairs need target');
  }
  return errors;
}
export function dialoguePackPath(id){
  if(!ID.test(id))throw Error('invalid game ID');
  const folder=['7-wonders-duel','duel-middle-earth'].includes(id)?'duel-family':id.startsWith('uno-')||id==='uno'?'uno-family':id;
  return 'games/'+folder+'/dialogue/'+id+'.json';
}
export async function loadDialoguePack(entry, characterIds, fetcher=globalThis.fetch){
  if(entry?.dialoguePack!==true||!ID.test(entry.id)||typeof fetcher!=='function')return null;
  try{
    const r=await fetcher(dialoguePackPath(entry.id));
    if(!r.ok)return null;
    const pack=await r.json();
    return validateDialoguePack(pack,entry.id,characterIds).length?null:pack;
  }catch{return null;}
}
export function makeDialogue({gameId,players,lookup,pack=null,random=Math.random,now=Date.now}){
  const history=new Map(), spokenAt=new Map(), seen=new Set();
  let lastNormal=-Infinity,lastHigh=-Infinity,lastTime=-Infinity,disposed=false;
  // Wall-clock changes must not permanently lock a session's cooldowns.
  const clock=()=>{const t=now();if(!Number.isFinite(t))return Number.isFinite(lastTime)?lastTime:0;if(t<lastTime){spokenAt.clear();lastNormal=lastHigh=-Infinity;}lastTime=t;return t;};
  const player=seat=>players.find(p=>p.seat===seat);
  const isBot=p=>!!(p&&!p.human&&!p.remote&&p.characterId);
  const choose=(seat,arr)=>{
    const all=strings(arr);if(!all.length)return null;
    const recent=history.get(seat)||[];
    let pool=all.filter(s=>!recent.includes(s));
    if(!pool.length)pool=all.filter(s=>s!==recent[0]);
    if(!pool.length)pool=all;
    const idx=Math.min(pool.length-1,Math.max(0,Math.floor(random()*pool.length)||0));
    const text=pool[idx];
    history.set(seat,[text,...recent.filter(s=>s!==text)].slice(0,4));
    return text;
  };
  // Existing games control timing themselves. Preserve old fallback/null behavior and
  // pair probability, but avoid repeating a line when alternatives exist.
  function legacy(seat,key){
    const p=player(seat);if(disposed||!isBot(p)||typeof key!=='string')return null;
    const card=lookup(p.characterId);if(!card)return null;
    const others=players.filter(q=>q.seat!==seat&&isBot(q)).map(q=>q.characterId);
    // Old flip7 passes a namespaced target key. Reject a target not seated.
    if(key.startsWith(gameId+'.')&&key.split('.').length>=3){
      const target=key.split('.').at(-1);
      if(!others.includes(target))return null;
      return choose(seat,own(own(card.withLines,target),key));
    }
    const pair=strings(pairLinesFor(card,others,key)), regular=strings(linesFor(card,gameId,key));
    return choose(seat,pair.length&&(!regular.length||random()<.5)?pair:regular);
  }
  // Explicit public event. No implicit fallback by sentiment, no invented opponent.
  // Game supplies targetSeat, optionally eventId (unique per event, per speaker).
  function say(seat,key,options={}){
    const p=player(seat);if(disposed||!isBot(p)||typeof key!=='string'||!EVENT.test(key)||!obj(options))return null;
    const card=lookup(p.characterId);if(!card)return null;
    const e=own(pack?.events,key);
    const target=options.targetSeat===undefined?null:player(options.targetSeat);
    if(options.targetSeat!==undefined&&(!target||target.seat===seat))return null;
    if(e?.target==='required'&&!target||e?.target==='none'&&target)return null;
    const targetId=isBot(target)?target.characterId:null;
    const pair=(k)=>targetId?strings(own(own(card.withLines,targetId),gameId+'.'+k+'.'+targetId)).concat(strings(own(own(card.withLines,targetId),k))):[];
    const fallback=[...new Set([key,...(Array.isArray(e?.fallback)?e.fallback:[]),...(typeof options.fallback==='string'?[options.fallback]:[])])];
    let arr=targetId?strings(own(own(e?.pairs,p.characterId),targetId)):[];
    if(!arr.length)arr=pair(key);
    if(!arr.length)arr=strings(own(e?.lines,p.characterId));
    if(!arr.length)for(const k of fallback){
      arr=pair(k);if(!arr.length)arr=strings(linesFor(card,gameId,k));
      if(arr.length)break;
    }
    if(!arr.length)return null;
    const priority=PRIORITIES.has(e?.priority)?e.priority:'normal';
    const time=clock(), last=spokenAt.get(seat)??-Infinity;
    const cooldown=bounded(e?.cooldownMs,0,60000,priority==='high'?0:priority==='ambient'?4500:2000);
    const id=options.eventId;
    const eventId=(typeof id==='string'&&id.length>0&&id.length<=160||typeof id==='number'&&Number.isFinite(id))?JSON.stringify([seat,key,String(id)]):null;
    if(eventId&&seen.has(eventId))return null;
    if(time-last<cooldown||priority!=='high'&&(time-lastNormal<(priority==='ambient'?1800:650)||time-lastHigh<1200))return null;
    const chance=bounded(e?.chance,0,1,priority==='ambient'?.35:1);
    if(chance<1&&random()>=chance)return null;
    const text=choose(seat,arr);if(!text)return null;
    spokenAt.set(seat,time);if(priority==='high')lastHigh=time;else lastNormal=time;
    if(eventId){seen.add(eventId);if(seen.size>512)seen.delete(seen.values().next().value);}
    return text;
  }
  const displays=new Set();
  const createDisplay=options=>{
    const display=createDialogueDisplay(options);
    if(disposed){display.dispose();return display;}
    displays.add(display);
    return {...display,dispose(){display.dispose();displays.delete(display)}};
  };
  const dispose=()=>{if(disposed)return;disposed=true;history.clear();spokenAt.clear();seen.clear();for(const d of displays)d.dispose();displays.clear();};
  // Read-only public transcript lookup. No RNG, cooldown, history or game-state mutation.
  // A stable event ID selects the same variant across redraws and resumed games.
  function render(seat,key,options={}){
    const p=player(seat),e=own(pack?.events,key);
    if(disposed||!isBot(p)||!e||!obj(options))return null;
    const target=options.targetSeat===undefined?null:player(options.targetSeat);
    if(options.targetSeat!==undefined&&(!target||target.seat===seat))return null;
    if(e.target==='required'&&!target||e.target==='none'&&target)return null;
    const pool=strings(own(e.lines,p.characterId));
    if(!pool.length)return null;
    const seed=JSON.stringify([gameId,seat,p.characterId,key,options.eventId??'',options.targetSeat??null]);
    let hash=2166136261;
    for(let i=0;i<seed.length;i++)hash=Math.imul(hash^seed.charCodeAt(i),16777619);
    return pool[(hash>>>0)%pool.length];
  }
  return {legacy,say,render,createDisplay,dispose};
}

// Reading time is shared by host and guest; does not change dialogue selection.
export function dialogueReadMs(text,{fast=false,speed=1}={}){if(fast)return 5;const factor=Number.isFinite(speed)&&speed>0?Math.min(1.5,Math.max(.75,speed)):1;return Math.round(Math.min(7500,Math.max(3500,2200+String(text||'').length*95))/factor)}


// Optional presentation lifetime helper. The game still owns where and how it displays text.
// A replacement cancels the old timer; generation checks also protect against queued callbacks.
export function createDialogueDisplay({onChange=()=>{},readMs=dialogueReadMs,setTimer=setTimeout,clearTimer=clearTimeout}={}){
 const active=new Map();
 let disposed=false;
 const notify=(seat,line)=>{try{onChange(seat,line)}catch{}};
 function remove(seat){
  const old=active.get(seat);if(!old)return false;
  active.delete(seat);clearTimer(old.timer);notify(seat,null);return true;
 }
 function show(seat,text){
  if(disposed||!Number.isInteger(seat)||seat<0||typeof text!=='string'||!text.trim())return false;
  const old=active.get(seat);if(old)clearTimer(old.timer);
  const rec={text,timer:null};active.set(seat,rec);
  const ms=Number(readMs(text));const duration=Number.isFinite(ms)?Math.max(5,Math.min(15000,ms)):3500;
  rec.timer=setTimer(()=>{if(!disposed&&active.get(seat)===rec)remove(seat)},duration);
  notify(seat,text);return true;
 }
 const clear=()=>{for(const seat of [...active.keys()])remove(seat)};
 return {show,remove,clear,dispose(){if(disposed)return;disposed=true;for(const r of active.values())clearTimer(r.timer);active.clear()},get:seat=>active.get(seat)?.text??null};
}
