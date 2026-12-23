import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import seven from '../games/duel-family/7-wonders-duel.js';
import middle from '../games/duel-family/duel-middle-earth.js';
import {characterIds,profileFor,policyFor} from '../games/duel-family/shared/ai/character.mjs';
const chars=JSON.parse(readFileSync(new URL('../sdk/data/characters.json',import.meta.url))).characters.filter(x=>x.status!=='retired');
// The original 20 local profiles stay fixed; newly registered characters
// participate in every simulation with the explicit balanced fallback.
assert.equal(characterIds.length,20);
assert.equal(new Set(characterIds).size,characterIds.length);
const allIds=JSON.parse(readFileSync(new URL('../sdk/data/characters.json',import.meta.url))).characters.map(c=>c.id);
for(const id of characterIds)assert(allIds.includes(id),id);
for(const c of chars)if(!characterIds.includes(c.id)){assert.equal(profileFor('seven',c.id),'balanced',c.id);assert.equal(profileFor('middle',c.id),'balanced',c.id);}
function rng(seed){let n=seed>>>0;return {next:()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;}};}
assert(policyFor({skill:2}).marginScale>policyFor({skill:10}).marginScale);
assert.equal(policyFor({skill:2}).level,'easy');assert.equal(policyFor({skill:10}).level,'normal');
const counts={};const N=Number(process.env.CHARACTER_GAMES??6);
for(const [kind,game] of [['seven',seven],['middle',middle]]){
 const stats=Object.fromEntries(chars.map(c=>[c.id,{profile:profileFor(kind,c.id),skill:c.traits.skill,games:0,wins:0,draws:0,actions:0,kinds:{},goals:{},goalChanges:0}]));
 let count=0,states=0,diverse=0,decisions=0,checks=0;
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 for(let i=0;i<chars.length;i++)for(let k=0;k<N;k++){
  const a=chars[i],b=chars[(i+1+k*3)%chars.length];assert.notEqual(a.id,b.id);
  const lineup=k%2?[b,a]:[a,b];const players=lineup.map((c,seat)=>({seat,human:false,characterId:c.id}));const rand=rng(82000+i*100+k);const s=game.newGame({players,rng:rand});assert.deepEqual(s.memories.map(m=>m.profile),lineup.map(c=>profileFor(kind,c.id)));
  let steps=0;while(!game.isOver(s)){
   assert(++steps<500);const seat=game.currentSeat(s),c=lineup[seat],moves=game.legalMoves(s),old=JSON.stringify(s),isRandom=c.traits.random===true;const d=isRandom?{move:moves[Math.floor(rand.next()*moves.length)],reason:'random'}:game.botChoose(s,c.traits,rand,{seat});assert.equal(JSON.stringify(s),old);assert(moves.some(m=>same(m,d.move)));const st=stats[c.id];st.actions++;st.kinds[d.move.kind]=(st.kinds[d.move.kind]??0)+1;
   if(!isRandom&&steps%23===1){const saved=game.restore(JSON.parse(old));assert.deepEqual(game.botChoose(saved,c.traits,rand,{seat}),d);checks++;assert.equal(game.view(s,1-seat).legalActions.length,0);}
   if(!isRandom&&steps%19===1){const weak=game.botChoose(s,{...c.traits,skill:2},rand,{seat});const strong=game.botChoose(s,{...c.traits,skill:10},rand,{seat});states++;if(!same(weak.move,strong.move))diverse++;}
   const before=s.memories[seat].goal,rev=s.duel.revision;game.applyMove(s,d.move,rand);assert.equal(s.duel.revision,rev+1);if(!isRandom){assert.equal(s.memories[seat].lastRevision,rev);const goal=s.memories[seat].goal;if(goal){st.goals[goal]=(st.goals[goal]??0)+1;if(before&&before!==goal)st.goalChanges++;}decisions++;}else assert.equal(s.memories[seat].lastRevision,-1);
  }
  const r=game.result(s);const winners=r.ranking.filter(x=>x.rank===1);for(const [seat,c] of lineup.entries()){stats[c.id].games++;if(winners.length===2)stats[c.id].draws++;else if(winners[0].seat===seat)stats[c.id].wins++;}count++;
 }
 assert(Object.values(stats).every(c=>c.actions>0));assert(diverse>0);
 counts[kind]={games:count,decisions,skillComparison:{states,differentMoves:diverse},restoreChecks:checks,characters:stats};console.log(kind,JSON.stringify({games:count,decisions,skillComparison:{states,differentMoves:diverse},restoreChecks:checks}));
}
console.log('RESULT',JSON.stringify(counts));
