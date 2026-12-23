import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeRng} from '../sdk/core/rng.js';
import {simulate} from '../sdk/core/runner.js';
import {validateDialoguePack} from '../sdk/core/dialogue.js';
import game,{slotFor,scatterFor,riverTileWidth,CUTINS} from '../games/suzume-jong/suzume-jong.js';
import {allTiles,isRed,typeOf} from '../games/suzume-jong/suzume-jong-rules.js';
const json=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const chars=json('sdk/data/characters.json').characters;
test('registry, native API, stable art slots and all twenty speakers',()=>{
 const g=json('games/index.json').games.find(g=>g.id===game.meta.id);
 assert.equal(g.version,game.meta.version);assert.deepEqual(g.players,game.meta.players);
 assert.equal(new Set(allTiles().map(slotFor)).size,20);
 for(const id of allTiles())assert.equal(slotFor(id),typeOf(id)<=9?typeOf(id)+(isRed(id)?9:0):typeOf(id)===10?19:20);
 const pack=json('games/suzume-jong/dialogue/suzume-jong.json'),ids=chars.map(c=>c.id);
 assert.deepEqual(validateDialoguePack(pack,game.meta.id,ids),[]);
 for(const e of Object.values(pack.events))assert.deepEqual(Object.keys(e.lines).sort(),ids.slice().sort());
 assert.equal(Object.keys(pack.events).length,6);
});
for(let n=2;n<=5;n++)test(n+' seats actual character roster',()=>{
 const r=simulate(game,chars,{games:60,count:n,seed:311+n});
 assert.equal(r.ok,60);assert.equal(r.errors,0);assert.equal(r.illegal,0);
 console.log('SUZUME_ROSTER',n,JSON.stringify({games:r.ok,seatWinRate:r.seatWinRate,perCharacter:r.perCharacter,warnings:r.warnings,reasons:r.reasons}));
});

test('discard scatter is deterministic, bounded, varied and independent of the game RNG',()=>{
 const samples=Array.from({length:33},(_,i)=>scatterFor(2,1,i,i));
 assert.deepEqual(samples,Array.from({length:33},(_,i)=>scatterFor(2,1,i,i)));
 assert.ok(new Set(samples.map(p=>p.angle)).size>=8);
 for(const p of samples){assert.ok(Math.abs(p.angle)>=7&&Math.abs(p.angle)<=19);assert.ok(Math.abs(p.x)<=8);assert.ok(Math.abs(p.y)<=9);}
 assert.notDeepEqual(samples,Array.from({length:33},(_,i)=>scatterFor(3,1,i,i)));
 assert.notDeepEqual(samples,Array.from({length:33},(_,i)=>scatterFor(2,2,i,i)));
});

test('adaptive river tile width fits available space and decreases monotonically',()=>{
 for(const [w,h,max,min] of [[165,175,46,17],[165,315,46,17],[460,185,64,22],[100,60,46,17]]){
  const widths=Array.from({length:34},(_,i)=>riverTileWidth(i,w,h,max,min));
  assert.ok(widths.every((x,i)=>x>=min&&x<=max&&(!i||x<=widths[i-1])));
  for(let n=1;n<=33;n++){const size=widths[n];if(size>min)assert.ok(Math.floor((w-6)/(size*1.68+.1))*Math.floor((h-6)/(size*2.10+.1))>=n);}
 }
 assert.equal(riverTileWidth(1,165,175),46);
 assert.equal(riverTileWidth(4,165,175),39);
 assert.ok(riverTileWidth(10,165,175)<riverTileWidth(1,165,175));
});

test('stable cutin slots, built-in FX and timings',()=>{const g=json('games/index.json').games.find(x=>x.id===game.meta.id);assert.equal(g.art.groups.find(x=>x.id==='cutin').max,4);assert.equal(g.art.groups.find(x=>x.id==='cutfx').max,5);assert.deepEqual(Object.values(CUTINS).map(x=>[x.slot,x.duration,x.fx]),[[1,1200,[1]],[2,1200,[2]],[3,2500,[3,4]],[4,700,[5]]]);for(const name of ['magic_03','slash_02','star_07','circle_05','smoke_05'])assert.equal(readFileSync(new URL('../games/suzume-jong/assets/fx/'+name+'.png',import.meta.url)).subarray(0,8).toString('hex'),'89504e470d0a1a0a');});
