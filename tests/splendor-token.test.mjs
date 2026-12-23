import assert from 'node:assert/strict';
import sp,{splendorTokenSnapshot as snapshot,splendorTokenEvents as events,splendorTokenDefinitions as definitions} from '../games/splendor/splendor.js';
import {tokenModel,planTokenEvents} from '../sdk/core/token-model.js';
import {makeRng} from '../sdk/core/rng.js';
const defs=tokenModel.definitions(definitions(k=>k==='token-w'));
assert.equal(defs.size,6);assert.equal(defs.get('gem-0').tint,'none');assert.equal(defs.get('gem-0').artKey,'token-w');assert.equal(defs.get('gem-1').artKey,'token-chip-plastic');assert.equal(defs.get('gem-5').artKey,'token-coin-metal');
let transitions=0,transfers=0,hidden=0;
for(let n=2;n<=4;n++)for(let seed=1;seed<=20;seed++){
 const rng=makeRng(seed+n*100),players=Array.from({length:n},(_,seat)=>({seat,human:seat===0})),s=sp.newGame({players,rng});
 let rev=0;
 for(let steps=0;steps<1500&&!s.over;steps++){
  const before=snapshot(s,rev),old=tokenModel.normalize(before,defs),view=sp.viewFor(s,(s.turn+1)%n);
  assert.deepEqual(snapshot(view,rev),before);hidden++;
  const ms=sp.legalMoves(s),move=ms[(steps*31+seed*17)%ms.length];assert(move);
  sp.applyMove(s,move);const after=snapshot(s,++rev),next=tokenModel.normalize(after,defs);
  assert.equal(after.tokens.length,6*(n+1));assert(after.tokens.every(t=>t.visibility==='public'&&!('owner'in t)&&!('card'in t)));
  const ev=events(before,after),planned=planTokenEvents(old,next,ev);
  for(const e of ev)assert(planned.some(p=>p.id===e.id)||planned.reduce((k,x)=>k+x.samples,0)===8);
  for(let c=0;c<6;c++){
   const a=before.tokens.filter(t=>t.type==='gem-'+c),b=after.tokens.filter(t=>t.type==='gem-'+c);
   assert.equal(a.reduce((q,t)=>q+t.quantity,0),b.reduce((q,t)=>q+t.quantity,0));
   const delta=b[0].quantity-a[0].quantity;if(delta){assert.equal(ev.find(e=>e.type==='gem-'+c)?.quantity,Math.abs(delta));transfers++;}
  }
  transitions++;
 }
}
assert(transitions>100&&transfers>100&&hidden===transitions);
const s={supply:[4,4,4,4,4,5],players:[{tok:[0,0,0,0,0,0]},{tok:[0,0,0,0,0,0]}]},a=snapshot(s,1);
s.supply[0]--;s.players[0].tok[0]++;
const b=snapshot(s,2);assert.equal(events(a,b)[0].to,'seat-0-0');
assert.equal(events(a,{...b,revision:3}).length,0);
s.supply[1]--;s.players[1].tok[1]++;assert.equal(events(a,snapshot(s,2)).length,0);
console.log({transitions,transfers,publicViewChecks:hidden});
