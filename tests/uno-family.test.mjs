import test from 'node:test';
import assert from 'node:assert/strict';
import expansion from '../games/uno-family/uno-expansion.js';
import {makeRng} from '../sdk/core/rng.js';
import {runBotGame} from '../sdk/core/runner.js';
import {CLASSIC_PACKS,FAMILY_DECKS,SPIN_REFERENCE,MERCY_EXPANSION,MERCY_COINS,assembleClassic,assembleMercy,assertConservation} from '../games/uno-family/uno-family-decks.js';
import {newAllWild,allWildMoves,applyAllWild,allWildView,checkAllWild,chooseAllWild,allWildResult} from '../games/uno-family/uno-all-wild-rules.js';
const rngFor=(seed)=>{let x=seed;const next=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);return {next,pick:a=>a[Math.floor(next()*a.length)],shuffle:a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}};};
test('family catalog sizes and all classic subsets',()=>{
 const base=Array.from({length:108},(_,id)=>({id})), keys=Object.keys(CLASSIC_PACKS);
 assert.equal(keys.length,6);
 for(let mask=0;mask<64;mask++){
  const chosen=keys.filter((_,i)=>mask&(1<<i)),deck=assembleClassic(base,chosen);
  assert.equal(deck.length,108+16*chosen.length);
  assertConservation(deck,[deck.map(c=>c.id)]);
  assert.deepEqual(deck.slice(0,108),base);
 }
 assert.throws(()=>assembleClassic(base,['stack','stack']));
 assert.throws(()=>assembleClassic(base,['unverified']));
 assert.equal(FAMILY_DECKS['all-wild'].length,112);
 assert.equal(FAMILY_DECKS['no-mercy'].length,168);
 assert.equal(FAMILY_DECKS['spin-2005'].length,108);
 assert.equal(FAMILY_DECKS['spin-2005'].filter(c=>c.spin).length,20);
 assert.equal(SPIN_REFERENCE.length,4);
 assert.equal(FAMILY_DECKS.golf.length,112);
 assert.equal(MERCY_EXPANSION.length,24);
 assert.equal(MERCY_COINS.length,6);
 assert.equal(assembleMercy(true).length,192);
});
test('All Wild seeded bot rounds preserve cards and conceal private cards',()=>{
 for(let n=2;n<=10;n++)for(let seed=1;seed<=3;seed++){
  const rng=rngFor(seed),s=newAllWild({players:Array.from({length:n},()=>({})),rng});
  for(let i=0;i<4000&&s.phase!=='over';i++){
   const view=allWildView(s,s.turn);
   assert(view.deck.every(id=>id===null));
   assert(view.hands.every((h,p)=>p===s.turn||h.every(id=>id===null)));
   assert(allWildMoves(s).length>0);
   const {move}=chooseAllWild(s,{},rng);applyAllWild(s,move,rng);checkAllWild(s);
  }
  assert.equal(s.phase,'over');assert.equal(allWildResult(s).ranking[0].seat,s.winner);
 }
});

test('classic expansion defaults remain legal at every advertised player count',()=>{
 const players=n=>Array.from({length:n},(_,seat)=>({seat,human:seat===0,characterId:null,traits:{skill:5,aggression:5,risk:5,patience:5,bluff:5},rivalSeats:[],allySeats:[]}));
 for(let n=2;n<=10;n++){
  const p=players(n),defaults=n<=6?['stack']:['reverse'];
  const state=expansion.newGame({players:p,rng:makeRng(7)});
  assert.deepEqual(state.packs,defaults);expansion._t.check(state);
  assert.deepEqual(expansion.newGame({players:p,rng:makeRng(7),options:{packs:['speed']}}).packs,['speed']);
  if(n>6){
   assert.throws(()=>expansion.newGame({players:p,rng:makeRng(7),options:{packs:['stack','reverse']}}),/최대 6인/);
   for(let seed=1;seed<=50;seed++){
    const r=runBotGame(expansion,p,makeRng(seed));
    assert.equal(r.illegal,0,`count=${n}, seed=${seed}`);
    assert.equal(r.state.phase,'over');expansion._t.check(r.state);
   }
  }
 }
});
