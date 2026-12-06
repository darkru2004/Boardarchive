import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeFx,SoundHook,fxPrefs,SFX_NAMES,SYNTH_ALIAS} from '../src/fx.js';
import {SCENES,SCENE_ALIAS} from '../src/fxscenes.js';
import {slotsFor,findSlot} from '../core/sounds.js';
const common=JSON.parse(readFileSync(new URL('../core/sounds.json',import.meta.url)));
const games=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url))).games.filter(g=>!g.retired&&!g.test);
for(const s of common.slots.filter(s=>s.kind==='sfx'))assert.deepEqual(SYNTH_ALIAS[s.id],[s.synth,s.pitch||1]);
const lit=new Set([...readFileSync(new URL('../src/fxscenes.js',import.meta.url),'utf8').matchAll(/fx\.sfx\(\s*['"]([^'"]+)['"]/g)].map(m=>m[1]));
for(const id of [...lit,'hit.light','hit.heavy'])assert.equal(findSlot(slotsFor(common,null),id)?.kind,'sfx');
let n=0;
for(const g of games){
 const source=readFileSync(new URL('../games/'+g.file,import.meta.url),'utf8'),list=slotsFor(common,g);
 for(const match of source.matchAll(/(?:\bfx(?:\?\.|\.)sfx(?:\?\.)?\s*\(|\b(?:fxCall|call)\(\s*['"]sfx['"]\s*,\s*)['"]([^'"]+)['"]/g)){
  const id=match[1];assert.ok(findSlot(list,id),g.id+' unknown literal SFX '+id);n++;
 }
}
const prev=SoundHook.play,stop=SoundHook.stopSfx,voice=SoundHook.stopVoice;
const sounds=[],stopped=[],voices=[];
globalThis.localStorage={getItem:()=>null,setItem(){}};
SoundHook.play=(game,name,pitch,owner)=>{sounds.push({game,name,owner});return true};
SoundHook.stopSfx=owner=>stopped.push(owner);
SoundHook.stopVoice=(game,owner)=>voices.push(owner);
// Motion off avoids DOM; sound still independently enabled.
const f=makeFx({game:'flip7'}),q=makeFx({game:'flip7'});
globalThis.localStorage.getItem=k=>k==='ba_fx'?'0':null;
const p1=f.play('turnStart',{mine:false,eventId:'turn-1'}),p2=f.play('turn',{mine:false,eventId:'turn-1'});
assert.equal(p1,p2);assert.equal(await p1,true);
assert.equal(sounds.length,1);
await f.play('turnStart',{mine:false,eventId:'turn-2'});
await f.play('turnStart',{mine:false});await f.play('turnStart',{mine:false});
await q.play('turnStart',{mine:false,eventId:'turn-1'});
assert.equal(sounds.length,5);
assert.notEqual(sounds[0].owner,sounds[4].owner);
f.dispose();assert.equal(stopped.at(-1),sounds[0].owner);assert.equal(voices.at(-1),sounds[0].owner);
assert.equal(await f.play('turnStart',{mine:false}),false);
assert.equal(await q.play('constructor'),false);
await q.play('turnStart',{mine:false,eventId:'turn-1'});assert.equal(sounds.length,5);
q.dispose();
const silent=makeFx({fast:true});silent.sfx('ui.tap');await silent.play('turnStart',{mine:false});silent.dispose();assert.equal(sounds.length,5);
const offFx=makeFx({game:'flip7'}),beforeMass=sounds.length,targets=Array.from({length:40},()=>({nodeType:1}));
await offFx.play('deal',{from:{x:0,y:0,w:1,h:1},els:targets,eventId:'mass-deal'});await offFx.play('deal',{from:{x:0,y:0,w:1,h:1},els:targets,eventId:'mass-deal'});
await offFx.play('reveal',{els:targets});assert.deepEqual(sounds.slice(beforeMass).map(s=>s.name),['card.deal','reveal']);offFx.dispose();
const flips=[],flights=[],stub={on:true,sfx(){},wait:()=>Promise.resolve(),flip:e=>flips.push(e),fly:o=>{flights.push(o.to);return Promise.resolve()},ring(){}};
await SCENES.deal(stub,{from:{},els:targets});await SCENES.reveal(stub,{els:targets});assert.equal(flights.length,12);assert.equal(flips.length,12);assert.equal(flights.at(-1),targets.at(-1));assert.equal(flips.at(-1),targets.at(-1));
SoundHook.play=prev;SoundHook.stopSfx=stop;SoundHook.stopVoice=voice;
console.log('FX/SFX contracts: '+games.length+' active modules, '+n+' literal sound calls, '+Object.keys(SCENES).length+' scene definitions, explicit event dedupe and per-session ownership passed');

const legacyCoverage={
 'kingdomino.js':['place','reveal','score'],
 'splendor.js':['score'],
 'sprawlopolis.js':['loss','score'],
 'friday.js':['heal','loss','powerUp'],
 'agentdecker.js':['powerUp','alert'],
 'maquis.js':['place','gain','powerUp']
};
for(const [file,events] of Object.entries(legacyCoverage)){
 const s=readFileSync(new URL('../games/'+file,import.meta.url),'utf8');
 for(const name of events){assert.ok(SCENES[name],name+' scene missing');assert.ok(s.includes("'"+name+"'"),file+' '+name+' event missing');}
 assert.match(s,/fx\??\.play\s*\(/,file+' common scene adapter missing');
 assert.match(s,/'win'\s*:\s*'lose'/,file+' terminal scene missing');
}
console.log('FX master: six legacy integration source contracts passed (static only)');
