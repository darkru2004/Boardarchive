import test from 'node:test';
import assert from 'node:assert/strict';
import game,{createBohnanzaRules} from '../games/bohnanza/bohnanza.js';
const B=createBohnanzaRules();
assert.equal(game.meta.id,'bohnanza');
function play(n,seed){
 let s=B.start({count:n,seed}),steps=0,trades=0;
 const verify=()=>{B.assertState(s);assert.deepEqual(JSON.parse(JSON.stringify(s)),s);for(let i=0;i<n;i++){const v=B.view(s,i);assert.ok(!('deck' in v)&&!('rng' in v));assert.ok(v.players.every((p,j)=>j===i||!('hand' in p)));}};
 const go=a=>{s=B.apply(s,a);steps++;verify();};
 verify();
 const plant=(p,card,type)=>{let f=B.legalFields(s,p,card);if(!f.length){const i=s.players[p].fields.findIndex((_,i)=>B.canHarvest(s,p,i));assert.ok(i>=0);go({type:'harvest',player:p,field:i});f=B.legalFields(s,p,card);}go({type,player:p,card,field:f[0]});};
 while(s.phase!=='ended'&&steps<3000){const p=s.active,pl=s.players[p];if(s.phase==='plant'){if(pl.hand.length)plant(p,pl.hand[0],'plantHand');else go({type:'endPlant',player:p});}else if(s.phase==='trade'){if(s.offer){go({type:'accept',player:s.offer.to});trades++;}else if(s.market.length&&s.turn%3===0&&!s.players.some(x=>x.pending.length)){const to=(p+1)%n;go({type:'propose',player:p,to,give:[s.market[0]],want:[s.players[to].hand[0]].filter(Boolean)});}else go({type:'endTrade',player:p});}else if(s.phase==='pending'){const i=s.players.findIndex(x=>x.pending.length);plant(i,s.players[i].pending[0],'plantPending');}else if(s.phase==='draw')go({type:'draw',player:p});else assert.fail(s.phase);}
 assert.equal(s.phase,'ended');assert.ok(trades>0);return {steps,trades,ranking:s.ranking};
}
test('Bohnanza actual rules: full games, trades, privacy, JSON and replay',()=>{let total=0;for(let n=3;n<=5;n++)for(let seed=1;seed<=4;seed++){const r=play(n,seed);assert.deepEqual(r,play(n,seed));total+=r.steps;}console.log('12 seeds; replayed; actions='+total);});
