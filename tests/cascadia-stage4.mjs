import {rules} from '../games/cascadia/cascadia-rules.mjs';
import {ai} from '../games/cascadia/cascadia-ai.mjs';
import {enabledCards} from '../games/cascadia/cascadia-scoring.mjs';
import {readFileSync} from 'node:fs';
function testAI(rules,ai,characters,enabled){
 const assert=(x,m)=>{if(!x)throw Error(m)},rngFor=seed=>({next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}}),records={};let games=0,turns=0,wipes=0,maxCandidates=0;
 for(const c of characters)records[c.id]={games:0,score:0,favorite:0,tokens:0};
 for(let game=0;game<20;game++){const rng=rngFor(923+game),n=game%2?4:2,players=Array.from({length:n},(_,seat)=>({seat,characterId:characters[(game+seat*5)%characters.length].id})),cards=Object.fromEntries(Object.entries(enabled).map(([a,cs])=>[a,cs[(game+Math.floor(rng.next()*cs.length))%cs.length]]));
 const s=rules.newGame({players,rng,options:{cards}});let guard=0;while(!s.over){assert(++guard<100,"guard");const c=characters.find(c=>c.id===players[s.active].characterId),before=JSON.stringify(s),p=ai.botChoose(s,c.traits,rng,{characterId:c.id});
 assert(JSON.stringify(s)===before,"AI mutated state");assert(rules.validate(s,p.move),"invalid AI");maxCandidates=Math.max(maxCandidates,p.candidates);if(p.move.t==="wipe")wipes++;else turns++;rules.applyMove(s,p.move,rng);}
 for(const p of rules.result(s).detail){const c=players.find(x=>x.seat===p.seat),r=records[c.characterId],fav=ai.profile(c.characterId)[0],b=s.boards[p.seat];r.games++;r.score+=p.score;r.favorite+=Object.values(b).filter(t=>t.animal===fav).length;r.tokens+=Object.values(b).filter(t=>t.animal).length;}games++;}
 assert(Object.values(records).every(r=>r.games>0),"profile coverage");
 return {games,turns,wipes,maxCandidates,profiles:Object.keys(records).length,records};
}
const characters=JSON.parse(readFileSync(new URL('../sdk/data/characters.json',import.meta.url),'utf8')).characters.filter(c=>c.status!=='retired');
console.log(JSON.stringify(testAI(rules,ai,characters,enabledCards)));
