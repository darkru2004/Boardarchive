import assert from 'node:assert/strict';
import {rules} from '../games/cascadia-rules.mjs';
import {ai} from '../games/cascadia-ai.mjs';
import {challenges} from '../games/cascadia-challenges.mjs';
const rngFor=seed=>({next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}});
let games=0,turns=0;
for(let r=1;r<=10;r++)for(let n=2;n<=4;n++)for(let seed=1;seed<=2;seed++){
 const rng=rngFor(r*100+n*10+seed),s=rules.newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng,options:{restriction:r}});
 assert.equal(s.marketTiles.length,r===5?3:4);
 assert(s.boards.every(b=>Object.keys(b).length===(r===7?2:3)));
 if(r===6)assert(Object.keys(s.mode).every(a=>s.mode[a]!==s.alternateMode[a]));
 if(r===10){assert.equal(Object.keys(s.secretOwners).length,n);const a=Object.keys(s.secretOwners).find(a=>s.secretOwners[a]===1);assert.equal(rules.visibleCard(s,a,0),null);assert.equal(rules.visibleCard(s,a,1),s.mode[a]);s.nature[s.active]=1;const who=s.active;rules.applyMove(s,{t:"wipe",indices:[0]},rng);assert.equal(s.revealed[who],true);}
 let guard=0;while(!s.over){assert(++guard<250);const legal=rules.legalMoves(s);assert(legal.length);const m=seed===1?ai.botChoose(s,{skill:2},rng,{}).move:legal.filter(m=>m.t==="place")[Math.floor(rng.next()*legal.filter(m=>m.t==="place").length)];assert(rules.validate(s,m));if(m.t==="place"){if((r===1||r===2)&&!rules.terrainOK(s,m.tile,m.pos,m.rot))assert(!rules.hasTerrainMove(s));if(r===9)assert(m.target!==m.pos);turns++;}rules.applyMove(s,m,rng);}
 assert.equal(s.turn,s.rounds*n);assert(s.boards.every(b=>Object.keys(b).length===s.rounds+(r===7?2:3)));const res=rules.result(s);assert.equal(res.ranking.length,n);if(r===2)assert(res.detail.every(p=>Object.values(p.habitat).every(v=>v===0)&&p.bonus===0));if(r===7){const ids=[...s.deck,...s.marketTiles.filter(Boolean),...s.boards.flatMap(b=>Object.values(b).map(t=>t.id))];assert.equal(ids.length,new Set(ids).size);assert(ids.length<=85);}games++;
}
assert.equal(challenges.progress(Array.from({length:10},(_,i)=>`restriction-${String(i+1).padStart(2,"0")}`)).base,10);
console.log(JSON.stringify({games,turns,restrictions:10}));
