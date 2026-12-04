import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeDialogue, validateDialoguePack, loadDialoguePack, createDialogueDisplay } from '../core/dialogue.js';
import { parseCharacters, makeLookup } from '../core/characters.js';
const roster=parseCharacters(JSON.parse(readFileSync(new URL('../data/characters.json',import.meta.url),'utf8')));
assert.deepEqual(roster.errors,[]);
const ids=roster.characters.map(c=>c.id), lookup=makeLookup(roster.characters);
const players=[{seat:0,human:true},{seat:1,characterId:'fern'},{seat:2,characterId:'stark'},{seat:3,characterId:'frieren'},{seat:4,remote:true,characterId:'ryo'}];
const pack={schemaVersion:1,gameId:'flip7',events:{
  'bust.other':{target:'required',priority:'high',lines:{fern:['아쉽네요.']},pairs:{fern:{stark:['슈타르크 님, 다음엔 조심하세요.'],frieren:['프리렌 님, 무리하셨네요.']}}},
  'draw.hit':{priority:'normal',target:'none',cooldownMs:2000,lines:{fern:['한 장 더 뽑겠습니다.','이번에는 더 뽑겠습니다.']}},
  'ambient.watch':{priority:'ambient',chance:0,lines:{fern:['지켜보겠습니다.']}},
  'fallback.test':{priority:'high',fallback:['bad']},
  'end.win':{priority:'high',target:'none',fallback:['win']}
}};
let count=0;
const test=async(name,fn)=>{await fn();count++;console.log('PASS '+name);};
const clone=o=>JSON.parse(JSON.stringify(o));
const make=(p=pack)=>{let time=0;return {d:makeDialogue({gameId:'flip7',players,lookup,pack:p,random:()=>0,now:()=>time}),tick:ms=>{time+=ms;}};};
await test('pack schema / all known character ids',()=>assert.deepEqual(validateDialoguePack(pack,'flip7',ids),[]));
await test('reject malformed packs',()=>{for(const edit of [
 p=>p.gameId='uno',p=>p.schemaVersion=2,p=>p.events['draw.hit'].chance=2,p=>p.events['draw.hit'].lines.ghost=['x'],
 p=>p.events['bust.other'].pairs.fern.fern=['x'],p=>p.events['bust.other'].target='none',
 p=>p.events['draw.hit'].lines.fern=[''],p=>p.events['draw.hit'].fallback=['Bad Key']
]){const p=clone(pack);edit(p);assert.ok(validateDialoguePack(p,'flip7',ids).length);}});
await test('legacy old game start / targeted key / invalid seats',()=>{const {d}=make(null);
 assert.ok(d.legacy(1,'start'));assert.ok(d.legacy(1,'flip7.watch.stark')?.includes('슈타르크'));
 assert.equal(d.legacy(1,'flip7.watch.ryo'),null);assert.equal(d.legacy(1,'flip7.watch.hitori'),null);
 assert.equal(d.legacy(0,'start'),null);assert.equal(d.legacy(4,'start'),null);assert.equal(d.legacy(99,'start'),null);});
await test('legacy alternate lines, no new throttle',()=>{const {d}=make(null);const a=d.legacy(1,'hit'),b=d.legacy(1,'hit');assert.ok(a&&b);assert.notEqual(a,b);});
await test('explicit directed reactions and no arbitrary pair',()=>{const {d}=make();
 assert.equal(d.say(1,'bust.other',{targetSeat:2}),'슈타르크 님, 다음엔 조심하세요.');
 assert.equal(d.say(1,'bust.other',{targetSeat:3}),'프리렌 님, 무리하셨네요.');
 assert.equal(d.say(1,'bust.other',{targetSeat:0}),'아쉽네요.');
 assert.equal(d.say(1,'bust.other',{targetSeat:4}),'아쉽네요.');
 assert.equal(d.say(1,'bust.other'),null);
 assert.equal(d.say(1,'bust.other',{targetSeat:1}),null);
 assert.equal(d.say(1,'bust.other',{targetSeat:999}),null);});
await test('cooldown, history and global spacing',()=>{const {d,tick}=make();const a=d.say(1,'draw.hit',{eventId:1});assert.ok(a);
 assert.equal(d.say(1,'draw.hit',{eventId:2}),null);tick(2000);
 const b=d.say(1,'draw.hit',{eventId:2});assert.ok(b);assert.notEqual(a,b);
 tick(2000);assert.equal(d.say(1,'draw.hit',{eventId:2}),null);
 assert.equal(d.say(1,'draw.hit',{targetSeat:2}),null);});
await test('high events bypass cooldown, duplicate event id blocked',()=>{const {d}=make();
 assert.ok(d.say(1,'draw.hit'));assert.ok(d.say(1,'end.win',{eventId:4}));assert.equal(d.say(1,'end.win',{eventId:4}),null);
 assert.ok(d.say(2,'end.win',{eventId:4}));});
await test('ambient chance zero / unknown event / explicit fallback',()=>{const {d}=make();
 assert.equal(d.say(1,'ambient.watch'),null);assert.equal(d.say(1,'unknown.event'),null);
 assert.ok(lookup('fern').lines.bad.includes(d.say(1,'fallback.test')));
 assert.equal(d.say(0,'fallback.test'),null);assert.equal(d.say(4,'fallback.test'),null);});
await test('without pack, explicit legacy fallback does not pick an unrelated target',()=>{const {d}=make(null);
 assert.ok(lookup('fern').lines.bad.includes(d.say(1,'test.event',{fallback:'bad'})));});
await test('fresh sessions do not share history/cooldowns/dedupe',()=>{const a=make().d,b=make().d;
 assert.equal(a.say(1,'draw.hit',{eventId:'a'}),b.say(1,'draw.hit',{eventId:'a'}));});
await test('legacy common lines for every roster member',()=>{for(const c of roster.characters){const d=makeDialogue({gameId:'nothanks',players:[{seat:0,characterId:c.id}],lookup,random:()=>0});
 for(const key of ['start','good','bad','overtaken','block','win','lose'])assert.ok(d.legacy(0,key),c.id+' '+key);}});
await test('pack loader opt-in and safe offline or invalid fallback',async()=>{let calls=0;
 const fetcher=async path=>{calls++;assert.equal(path,'data/dialogue/games/flip7.json');return {ok:true,json:async()=>pack};};
 assert.equal(await loadDialoguePack({id:'flip7'},ids,fetcher),null);assert.equal(calls,0);
 assert.deepEqual(await loadDialoguePack({id:'flip7',dialoguePack:true},ids,fetcher),pack);
 assert.equal(await loadDialoguePack({id:'flip7',dialoguePack:true},ids,async()=>{throw Error('offline')}),null);
 assert.equal(await loadDialoguePack({id:'flip7',dialoguePack:true},ids,async()=>({ok:true,json:async()=>({})})),null);});
await test('high priority protects against immediate normal overwrite',()=>{const {d,tick}=make();assert.ok(d.say(2,'end.win',{eventId:'win'}));assert.equal(d.say(1,'draw.hit',{eventId:'next'}),null);tick(1200);assert.ok(d.say(1,'draw.hit',{eventId:'next'}));});
await test('backward clock resets cooldown but not already spoken IDs',()=>{let t=9000;const d=makeDialogue({gameId:'flip7',players,lookup,pack,random:()=>0,now:()=>t});assert.ok(d.say(1,'draw.hit',{eventId:1}));t=100;assert.equal(d.say(1,'draw.hit',{eventId:1}),null);assert.ok(d.say(1,'draw.hit',{eventId:2}));});
await test('session disposal disables both APIs and removes pending display timers',()=>{const {d}=make();let callbacks=[],cancelled=[],changes=[];const display=d.createDisplay({onChange:(...x)=>changes.push(x),setTimer:cb=>(callbacks.push(cb),callbacks.length),clearTimer:id=>cancelled.push(id)});display.show(1,'first');display.show(1,'second');assert.equal(display.get(1),'second');callbacks[0]();assert.equal(display.get(1),'second');callbacks[1]();assert.equal(display.get(1),null);display.show(2,'third');d.dispose();d.dispose();callbacks[2]();assert.equal(display.get(2),null);assert.equal(display.show(1,'late'),false);assert.equal(d.say(1,'end.win'),null);assert.equal(d.legacy(1,'start'),null);assert.deepEqual(changes,[[1,'first'],[1,'second'],[1,null],[2,'third']]);assert.ok(cancelled.includes(3));});
await test('all registered dialogue packs valid for current roster',()=>{const games=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url))).games;let total=0;for(const g of games.filter(g=>g.dialoguePack)){const p=JSON.parse(readFileSync(new URL('../data/dialogue/games/'+g.id+'.json',import.meta.url)));assert.deepEqual(validateDialoguePack(p,g.id,ids),[],g.id);total+=Object.keys(p.events).length;}assert.ok(total>0);console.log('registered events',total,'roster',ids.length);});
console.log('Dialogue v2: '+count+' checks passed');
