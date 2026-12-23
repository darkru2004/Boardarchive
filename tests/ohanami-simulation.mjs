import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as E from '../games/ohanami/ohanami-engine.js';
let seed=1;
const rng={next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}};
assert.deepEqual(E.count([E.deck()]),{water:34,plant:35,stone:17,sakura:34});
assert.equal(E.pink(16),120);assert.equal(E.pink(10),55);
assert.equal(E.can([12,30],22),false);assert.equal(E.can([12,30],11),true);
assert.equal(E.points([[1,2,3,7],[],[]],3),15);
for(let n=2;n<=4;n++){let total=0,discards=0,moves=0,wins=Array(n).fill(0);
 for(let k=0;k<100;k++){const s=E.newGame({players:Array.from({length:n},()=>({})),rng});let t=0;
 while(!s.over){const a=E.botChoose(s,{skill:8},rng).move;assert(E.validate(s,s.next,a));E.applyMove(s,a);t++;
 const all=[...s.deck,...s.hands.flat(),...s.gardens.flat(2),...s.discard];assert.equal(all.length,120);assert.equal(new Set(all).size,120);
 assert(s.gardens.flat().every(g=>g.every((v,i)=>i===0||v>g[i-1])));}
 assert.equal(t,15*n);assert.equal(s.history.length,3);for(const p of E.result(s).ranking)if(p.rank===1)wins[p.seat]++;total+=s.scores.reduce((a,b)=>a+b,0);discards+=s.discard.length;moves+=t;}
 console.log({players:n,games:100,moves,averageScore:Math.round(total/n/100*10)/10,averageDiscards:discards/100,wins});}

const roster=JSON.parse(readFileSync(new URL('../sdk/data/characters.json',import.meta.url),'utf8')).characters.filter(c=>c.status!=='retired');
const profiles=Object.fromEntries(['stable','balanced','collector','counter'].map(p=>[p,roster.filter(c=>E.botProfile(c.id)===p)]));
assert.deepEqual(Object.values(profiles).map(a=>a.length),[5,5,5,5]);
assert.equal(E.botProfile('unknown'),'balanced');
for(const ch of roster){
 const s=E.newGame({players:[{characterId:ch.id},{human:true}],rng});
 const ownRng=()=>({next:()=>.5}),before=JSON.stringify(s);
 const m=E.botChoose(s,ch.traits,ownRng(),{seat:0}).move;
 assert(E.validate(s,0,m));assert.equal(JSON.stringify(s),before);
 const hidden={...s,hands:[s.hands[0],s.hands[1].slice().reverse()],pending:[null,{cards:[1,2],dest:[0,0]}]};
 assert.deepEqual(E.botChoose(hidden,ch.traits,ownRng(),{seat:0}).move,m);
}
console.log('20 character profiles and hidden-information independence OK');
