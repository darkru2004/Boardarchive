import assert from 'node:assert/strict';
import {rules} from '../games/cascadia/cascadia-rules.mjs';
import {ai} from '../games/cascadia/cascadia-ai.mjs';
import {challenges} from '../games/cascadia/cascadia-challenges.mjs';
const rngFor=seed=>({next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}});
let games=0,turns=0;
for(let r=1;r<=10;r++)for(let n=2;n<=4;n++)for(let seed=1;seed<=2;seed++){
 if(r===7&&n===4){assert.throws(()=>rules.newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng:rngFor(seed),options:{restriction:r}}));continue;}
 const rng=rngFor(r*100+n*10+seed),s=rules.newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng,options:{restriction:r}});
 assert.equal(s.marketTiles.length,r===5?3:4);
 assert(s.boards.every(b=>Object.keys(b).length===(r===7?2:3)));
 if(r===6)assert(Object.keys(s.mode).every(a=>s.mode[a]!==s.alternateMode[a]));
 if(r===10){assert.equal(Object.keys(s.secretOwners).length,n);const a=Object.keys(s.secretOwners).find(a=>s.secretOwners[a]===1);assert.equal(rules.visibleCard(s,a,0),null);assert.equal(rules.visibleCard(s,a,1),s.mode[a]);s.nature[s.active]=1;const who=s.active;rules.applyMove(s,{t:"wipe",indices:[0]},rng);assert.equal(s.revealed[who],true);}
 let guard=0;while(!s.over){assert(++guard<250);const legal=rules.legalMoves(s);assert(legal.length);const picks=legal.filter(m=>m.t==="place");const m=legal[0].t==="abortRestriction"?legal[0]:seed===1?ai.botChoose(s,{skill:2},rng,{}).move:picks[Math.floor(rng.next()*picks.length)];assert(rules.validate(s,m));if(m.t==="place"){if(r===1||r===2)assert(rules.terrainOK(s,m.tile,m.pos,m.rot));if(r===9)assert(m.target!==m.pos);turns++;}rules.applyMove(s,m,rng);}
 if(s.aborted){assert.equal(rules.result(s).ranking.length,0);assert.equal(rules.result(s).aborted,true);continue;}assert.equal(s.turn,20*n);assert(s.boards.every(b=>Object.keys(b).length===s.rounds+(r===7?2:3)));const res=rules.result(s);assert.equal(res.ranking.length,n);if(r===2)assert(res.detail.every(p=>Object.values(p.habitat).every(v=>v===0)&&p.bonus===0));if(r===7){const ids=[...s.deck,...s.marketTiles.filter(Boolean),...s.boards.flatMap(b=>Object.values(b).map(t=>t.id))];assert.equal(ids.length,new Set(ids).size);assert(ids.length<=85);}games++;
}
for(const r of [1,2]){const s=rules.newGame({players:[{seat:0},{seat:1}],rng:rngFor(r),options:{restriction:r}});const pure=h=>Number(Object.keys(rules.defs).find(id=>rules.defs[id].habitats.length===1&&rules.defs[id].habitats[0]===h));s.boards[s.active]={"0,0":{id:pure("mountain"),rotation:0,animal:null}};s.marketTiles=Array(4).fill(pure(r===1?"forest":"mountain"));assert.equal(rules.hasTerrainMove(s),false);assert.deepEqual(rules.legalMoves(s),[{t:"abortRestriction"}]);assert.equal(rules.validate(s,{t:"place",tile:0,token:0,pos:"1,0",rot:0,target:null}),false);rules.applyMove(s,{t:"abortRestriction"},rngFor(1));assert.equal(rules.result(s).aborted,true);assert.equal(rules.result(s).ranking.length,0);}
assert.equal(challenges.progress(Array.from({length:10},(_,i)=>`restriction-${String(i+1).padStart(2,"0")}`)).base,10);
console.log(JSON.stringify({games,turns,restrictions:10}));
