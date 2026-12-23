// 정식 Wi-Fi: 2~4인 각 200판, 비공개 예약/덱/행동/종료/이탈 검증.
import assert from 'node:assert/strict';
import sp from '../games/splendor/splendor.js';
import { makeRng } from '../sdk/core/rng.js';
import { makeNetHost, makeNetGuest, memoryLinkPair } from '../sdk/core/netplay.js';
const traits = { skill: 5, aggression: 5, risk: 5, patience: 5, bluff: 3, targetMode: 'none' };
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
let games=0, moves=0, rejects=0, hidden=0, disc=0, noble=0, drop=0;
for (let n=2;n<=4;n++) for (let seed=0;seed<200;seed++) {
  const rng=makeRng(12345+n*1000+seed), gs=1+seed%(n-1);
  const players=Array.from({length:n},(_,seat)=>({seat,human:seat===0,remote:seat===gs,name:'P'+seat}));
  const [a,b]=memoryLinkPair({async:false});
  const h=makeNetHost({guests:[{seat:gs,link:a}],viewFor:sp.viewFor,players}), g=makeNetGuest({link:b});
  let s=sp.newGame({players,rng}), res=null, disconnected=false, steps=0;
  g.on('reject',()=>rejects++); g.on('end',r=>res=r);
  h.onMove((seat,m)=>{
    if (!h.isRemote(seat)||!sp._t.remoteMoveOK(s,seat,m)) return false;
    sp.applyMove(s,m); h.publish(s); return true;
  });
  h.publish(s);
  while (!s.over) {
    assert(++steps<1500,'stalled');
    const seat=s.turn,v=g.view,ls=sp.legalMoves(s);
    if (!disconnected) {
      assert.equal(v.humanSeat,gs);
      assert(v.decks.every((d,i)=>d.length===s.decks[i].length&&d.every(x=>x===null)),'deck leak');
      for (let i=0;i<n;i++) for (let j=0;j<s.players[i].res.length;j++) {
        const rr=s.players[i].res[j],vv=v.players[i].res[j];
        if (i!==gs&&!rr.open) { assert.equal(vv.id,null); assert.equal(vv.lv,sp._t.CARDS[rr.id].lv); hidden++; }
        else assert.deepEqual(rr,vv);
      }
      if (s.last?.t==='res'&&!s.last.open&&s.last.seat!==gs) assert.equal(v.last.id,null);
      if (seat===gs) assert.deepEqual(sp.legalMoves(v),ls);
      if (seed%20===0&&steps>12&&seat===gs) { a.close(); disconnected=true; drop++; }
    }
    if (s.phase==='discard') disc++;
    if (s.phase==='noble') noble++;
    const choose=()=>sp.botChoose(s,traits,rng,{seat,rivalSeats:[],allySeats:[]}).move;
    const m=s.phase==='act'&&seed%5===0&&steps<15?(ls.find(x=>x.t==='resd')||choose()):choose();
    assert(ls.some(x=>same(x,m)),'bot illegal');
    if (seat===gs&&!disconnected) {
      const rev=h.rev; g.move({t:'buy',lv:99,i:0}); assert.equal(h.rev,rev);
      g.move(m); assert.equal(h.rev,rev+1);
    } else {
      if (!disconnected&&seed%25===1) { const rev=h.rev; g.move(m); assert.equal(h.rev,rev); }
      sp.applyMove(s,m); h.publish(s);
    }
    moves++;
  }
  h.end(sp.result(s));
  if (!disconnected) { assert.deepEqual(res,sp.result(s)); assert.deepEqual(sp.result(g.view),res); }
  h.close();g.close();games++;
}
assert(disc>0&&noble>0&&hidden>0&&drop===30);
console.log({games,moves,rejects,hidden,disc,noble,drop});
