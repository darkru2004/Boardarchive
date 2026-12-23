import assert from 'node:assert/strict';
import {SUPPORTED_SCENARIOS, newGame,legalMoves,applyMove,isOver,assertState,active,roster,legalResponses,wins,result} from '../games/for-northwood/for-northwood-engine.js';

function seeded(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
const all=Array.from({length:32},(_,i)=>i);
function fixture(id,hand=[0,7,8,15,16,23,24,31],discard=[],scored=[],top=6){
 const rng=seeded(1),s=newGame({rng});
 const f=s.fiefs.findIndex(x=>x.id!==id);
 s.current=f;s.phase='before';s.allies[0]=id;s.hand=hand.slice();s.discard=discard.slice();s.scored=scored.slice();
 s.deck=all.filter(c=>![...hand,...discard,...scored,c===top?top:-1].includes(c));if(![...hand,...discard,...scored].includes(top))s.deck.push(top);
 assertState(s);return {s,rng};
}
const step=(s,m,rng)=>{assert.ok(legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m)));applyMove(s,m,rng);assertState(s)};
assert.deepEqual(legalResponses([0,9,10],8),[9,10]);
assert.deepEqual(legalResponses([0,9,10],16),[0,9,10]);
assert.equal(wins(2,4,1),true);assert.equal(wins(2,9,1),true);assert.equal(wins(2,16,1),false);
for(const c of roster){
 const {s,rng}=fixture(c.id);
 step(s,{type:'ability',slot:0},rng);
 let guard=0;
 while(s.phase==='ability'){
  assert.ok(++guard<100,c.id);
  step(s,legalMoves(s).find(m=>m.type==='stop')||legalMoves(s)[0],rng);
 }
 assert.ok(['reveal','report'].includes(s.phase),c.id);
 assert.equal(s.used[0],true,c.id);
}
const seen=new Set();let moves=0;
for(let seed=1;seed<=300;seed++){
 const rng=seeded(seed),s=newGame({rng,options:{difficulty:[16,18,20][seed%3]}});
 let guard=0;
 while(!isOver(s)){
  assert.ok(++guard<5000,'stall');
  const choices=legalMoves(s).filter(m=>m.type!=='concede');assert.ok(choices.length);
  let m;
  if(s.phase==='substitute'){
   const subs=choices.filter(x=>x.type==='substitute'&&s.subs[x.slot]===null);
   m=subs.length&&rng()<0.8?subs[Math.floor(rng()*subs.length)]:choices.find(x=>x.type==='begin');
  }else{
   m=choices[Math.floor(rng()*choices.length)];
  }
  if(m.type==='ability')seen.add(active(s,m.slot));
  step(s,m,rng);moves++;
  if(guard%11===0)assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 }
 assert.equal(s.visits,8);assert.equal(result(s).coop.won,s.stars>=s.difficulty);
}
assert.equal(seen.size,12,'all introductory characters must be exercised');
console.log('For Northwood introductory engine: 300 games, '+moves+' moves, '+seen.size+' abilities');

// Full setup and each standard/challenge scenario: deterministic full-game conservation and termination.
let total=0, fullSeen=new Set();
for(const scenario of [null,...SUPPORTED_SCENARIOS]){
 const count=scenario?200:400;
 for(let seed=1;seed<=count;seed++){
  const rng=seeded(seed),s=newGame({rng,options:{mode:'full',scenario,challenge:seed%2===0}});let guard=0;
  while(!isOver(s)){
   assert.ok(++guard<3000,'stall '+scenario);const choices=legalMoves(s).filter(m=>m.type!=='concede');assert.ok(choices.length,'no move '+scenario);
   let m;if(s.phase==='substitute'){const sub=choices.filter(x=>['substitute','reserve-sub'].includes(x.type)&&s.subs[x.slot]==null&&!s.extraSubs?.[x.slot]||['permanent-join','roster-join','fox-join'].includes(x.type));m=sub.length&&(rng()<.7||!choices.some(x=>x.type==='begin'))?sub[Math.floor(rng()*sub.length)]:choices.find(x=>x.type==='begin')}else m=choices[Math.floor(rng()*choices.length)];
   if(!scenario&&m.type==='ability')fullSeen.add(active(s,m.slot));step(s,m,rng);if(guard%11===0)assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
  }assertState(s);total++;
 }console.log('Scenario passed:',scenario||'full',count);
}
assert.ok(fullSeen.size>=23);console.log('Full roster and scenarios:',total,'games; random abilities observed:',fullSeen.size,'of 24; all 24 separately exercised by fixtures');
