// 2~10인 각 100판: Wi-Fi 카드 비공개, 동시 선택, 줄 선택, 중복/지연/이탈.
import assert from 'node:assert/strict';
import sn from '../games/six-nimmt/6-nimmt.js';
import {makeRng} from '../sdk/core/rng.js';
import {makeNetHost,makeNetGuest,memoryLinkPair} from '../sdk/core/netplay.js';
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let games=0,moves=0,rejects=0,hidden=0,forced=0,sixth=0,drop=0,rounds=0,stale=0;
for(let n=2;n<=10;n++)for(let seed=0;seed<100;seed++){
 const rng=makeRng(12345+n*1000+seed),gs=1+seed%(n-1),players=Array.from({length:n},(_,seat)=>({seat,human:seat===0,remote:seat===gs,name:'P'+seat}));
 const [a,b]=memoryLinkPair({async:false}),h=makeNetHost({guests:[{seat:gs,link:a}],viewFor:sn.viewFor,players}),g=makeNetGuest({link:b});
 let s=sn.newGame({players,rng}),res=null,disconnected=false,pending=Array(n).fill(null),pendPlace=Array(n).fill(null),steps=0;
 const publish=()=>h.publish({s,x:{pending}});
 g.on('reject',()=>rejects++);g.on('end',r=>res=r);
 h.onMove((seat,m)=>{if(!h.isRemote(seat)||!sn._t.remoteMoveOK(s,seat,m,pending,pendPlace))return false;if(m.type==='choose')pending[seat]=m.card;else pendPlace[seat]=m.row;publish();return true});
 publish();
 while(!sn.isOver(s)){
  assert(++steps<20000);
  if(s.phase==='choose'&&!disconnected&&s.chosen[gs]==null&&pending[gs]==null){
   const v=g.view;assert(v.cards===null&&v.queue.length===0&&v.hand.every(x=>s.hands[gs].includes(x)));hidden+=n-1;
   if(seed%20===0&&s.trick===3&&s.round===1){a.close();disconnected=true;drop++}
   else if(seed%2===0||s.turn===gs){
    const m={type:'choose',card:rng.pick(s.hands[gs]),round:s.round,trick:s.trick};
    g.move({...m,trick:s.trick-1});assert.equal(pending[gs],null);stale++;
    g.move(m);assert(pending[gs]===m.card&&g.view.myChoice===m.card);g.move(m);
   }
  }
  const seat=sn.currentSeat(s),ls=sn.legalMoves(s);let m;
  if(s.phase==='round'){m=ls[0];rounds++}
  else if(s.phase==='choose'){m=pending[seat]!=null?{type:'choose',card:pending[seat]}:rng.pick(ls);pending[seat]=null}
  else {
   const low=sn._t.target(s.rows,s.queue[0].card)<0;m=rng.pick(ls);
   if(low)forced++;else if(s.rows[m.row].length===5)sixth++;
   if(seat===gs&&!disconnected&&low){const q={...m,round:s.round,trick:s.trick,card:s.queue[0].card};g.move({...q,card:-1});assert.equal(pendPlace[gs],null);g.move(q);assert.equal(pendPlace[gs],m.row);g.move(q);pendPlace[gs]=null}
  }
  sn.applyMove(s,m,rng);publish();moves++;
  if(!disconnected){const v=g.view;assert(v.you===gs&&eq(v.rows,s.rows)&&eq(v.scores,s.scores));if(s.phase==='choose')assert(v.cards===null&&v.queue.length===0);else assert(eq(v.cards,s.chosen))}
 }
 h.end(sn.result(s));if(!disconnected)assert(eq(res,sn.result(s))&&eq(g.view.result,res));
 h.close();g.close();games++;
}
assert.equal(games,900);assert.equal(drop,45);assert(stale>0&&forced>0&&sixth>0&&rejects>0);
console.log({games,moves,rejects,hidden,forced,sixth,drop,rounds,stale});
