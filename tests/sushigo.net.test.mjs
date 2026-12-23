// Wi-Fi: 2~5인 각 200판, 선택 순서 독립성, 손패·미공개 선택 보호.
import assert from 'node:assert/strict';
import sg from '../games/sushigo/sushigo.js';
import {makeRng} from '../sdk/core/rng.js';
import {makeNetHost,makeNetGuest,memoryLinkPair} from '../sdk/core/netplay.js';
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let games=0,turns=0,picks=0,rejects=0,hidden=0,combos=0,drop=0,guestFirst=0,hostFirst=0;
for(let n=2;n<=5;n++)for(let seed=0;seed<200;seed++){
 const rng=makeRng(12345+n*1000+seed),gs=1+seed%(n-1),players=Array.from({length:n},(_,seat)=>({seat,human:seat===0,remote:seat===gs,name:'P'+seat}));
 const [a,b]=memoryLinkPair({async:false}),h=makeNetHost({guests:[{seat:gs,link:a}],viewFor:sg.viewFor,players}),g=makeNetGuest({link:b});
 let s=sg.newGame({players,rng}),res=null,draft,disconnected=false;
 g.on('reject',()=>rejects++);g.on('end',r=>res=r);
 h.onMove((seat,m)=>h.isRemote(seat)&&draft.submit(seat,m));
 h.publish(s);
 while(!s.over){
  draft=sg.makeDraft(s);const before=JSON.stringify(s),v=g.view;
  if(!disconnected){
   assert(v.deck.every(x=>x===null)&&v.pending.every(x=>x===null));
   for(let i=0;i<n;i++){if(i===gs){assert(eq(v.hands[i],s.hands[i])&&eq(v.memory[i],s.memory[i]));assert(eq(sg.movesFor(v,i),sg.movesFor(s,i)))}else{assert(v.hands[i].length===s.hands[i].length&&v.hands[i].every(x=>x===null)&&v.memory[i].every(x=>x===null));hidden+=v.hands[i].length}}
  }
  const moves=players.map(p=>{const ls=sg.movesFor(s,p.seat),two=ls.filter(m=>m.pick.length===2);return (two.length&&rng.next()<.75)?rng.pick(two):rng.pick(ls)});
  for(let i=0;i<n;i++)if(i!==0&&i!==gs){assert(draft.submit(i,moves[i]));picks++}
  if(!disconnected&&seed%20===0&&s.round===2&&s.turn===1){a.close();disconnected=true;drop++}
  if(disconnected){assert(draft.submit(gs,moves[gs]));assert(draft.submit(0,moves[0]));picks+=2}
  else{
   const order=rng.next()<.5?[0,gs]:[gs,0];if(order[0]===0)hostFirst++;else guestFirst++;
   for(let i of order){if(i===0)assert(draft.submit(0,moves[0]));else{g.move({pick:[-1]});assert(!draft.has(gs));g.move(moves[gs]);assert(draft.has(gs));g.move(moves[gs]);}picks++}
  }
  assert.equal(JSON.stringify(s),before,'early reveal');
  assert(draft.ready()&&draft.resolve());
  assert(eq(s.last.plays,moves.map((m,i)=>m.pick.map(k=>JSON.parse(before).hands[i][k]))));
  combos+=moves.filter(x=>x.pick.length===2).length;
  h.publish(s);turns++;
 }
 h.end(sg.result(s));if(!disconnected)assert(eq(res,sg.result(s))&&eq(sg.result(g.view),res));
 h.close();g.close();games++;
}
assert.equal(games,800);assert.equal(drop,40);assert(combos>0&&guestFirst>0&&hostFirst>0&&rejects>0);
console.log({games,turns,picks,rejects,hidden,combos,drop,guestFirst,hostFirst});
