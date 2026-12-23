import test from 'node:test';
import assert from 'node:assert/strict';
import seven from '../games/duel-family/7-wonders-duel.js';
import middle from '../games/duel-family/duel-middle-earth.js';
import {makeRng} from '../sdk/core/rng.js';
const clone=s=>JSON.parse(JSON.stringify(s));
for(const game of [seven,middle])test(game.meta.id+' release audit',()=>{
 const totals={games:0,actions:0,restores:0,invalid:0,privacy:0,pending:0,winReasons:{}};
 for(let seed=1;seed<=120;seed++){
  const human=seed%2,remote=1-human,rng=makeRng(851000+seed),players=[0,1].map(seat=>({seat,human:seat===human,remote:seat===remote}));
  let s=game.newGame({players,rng});
  for(let n=0;!game.isOver(s);n++){
   assert.ok(n<400,'deadlock');const seat=game.currentSeat(s),rev=s.duel.revision,v=game.viewFor(s,seat),other=game.viewFor(s,1-seat),moves=game.legalMoves(s);
   assert.deepEqual(v.legalActions,moves);assert.equal(other.legalActions.length,0);
   assert.ok(other.game.draft.every(d=>!d.selectable));if(other.pending)assert.equal(other.pending.options,undefined);
   for(const view of [v,other]){
    const wire=JSON.stringify(view);
    for(const k of ['rng','memories','actorKinds','omitted','progressUnused','wonderPool','stacks','landmarkPool','foundation','queue'])assert.ok(!new RegExp('"'+k+'"\\s*:').test(wire),k);
    for(const d of view.game.draft.filter(x=>x.face==='back'))assert.equal(d.definitionId,undefined);
    totals.privacy++;
   }
   if(v.pending)totals.pending++;
   const before=JSON.stringify(s);
   const attacks=[{revision:rev-1,index:0},{revision:rev,index:-1},{revision:rev,index:1.1},{revision:rev,index:moves.length},{revision:rev,index:0,extra:true},null];
   for(const packet of attacks){assert.equal(game.acceptOnline(s,seat,packet),false);totals.invalid++;}
   assert.equal(game.acceptOnline(s,1-seat,{revision:rev,index:0}),false);totals.invalid++;
   assert.equal(JSON.stringify(s),before);
   // Diverse choices rather than repeatedly choosing option 0.
   const index=rng.int(moves.length),action=moves[index];
   if(n%9===0){const restored=game.restore(clone(s));game.applyMove(restored,action);const direct=clone(s);assert.ok(game.acceptOnline(direct,seat,{revision:rev,index}));assert.deepEqual(restored,direct);totals.restores++;}
   assert.ok(game.acceptOnline(s,seat,{revision:rev,index}));
   assert.equal(s.duel.revision,rev+1);assert.equal(game.acceptOnline(s,seat,{revision:rev,index}),false);totals.invalid++;
   totals.actions++;
  }
  const result=game.result(s);assert.deepEqual(game.result(game.restore(clone(s))),result);assert.ok(result.ranking.some(r=>r.rank===1));
  for(const seat of [0,1]){assert.equal(game.viewFor(s,seat).legalActions.length,0);assert.equal(game.acceptOnline(s,seat,{revision:s.duel.revision,index:0}),false);}
  totals.winReasons[result.detail.reason]=(totals.winReasons[result.detail.reason]??0)+1;totals.games++;
 }
 console.log('DUEL RELEASE AUDIT',game.meta.id,JSON.stringify(totals));
});
