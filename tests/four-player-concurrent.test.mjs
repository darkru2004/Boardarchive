import assert from 'node:assert/strict';
import { makeNetHost, makeNetGuest, memoryLinkPair } from '../sdk/core/netplay.js';
import { makeRng } from '../sdk/core/rng.js';
import sushi from '../games/sushigo/sushigo.js';
import six from '../games/six-nimmt/6-nimmt.js';
const players=Array.from({length:4},(_,seat)=>({seat,human:seat===0,remote:seat!==0,name:'P'+seat}));
const wait=async()=>{for(let i=0;i<80;i++)await Promise.resolve();};
function sessions(viewFor){
  const pairs=[1,2,3].map(()=>memoryLinkPair());
  const host=makeNetHost({guests:pairs.map(([link],i)=>({seat:i+1,link})),players:players.map(p=>({...p,remote:true})),viewFor,compat:null});
  const clients=pairs.map(([,link])=>makeNetGuest({link,compat:null}));
  return {host,clients,pairs};
}
// Sushi Go: picks from three distinct remote seats against same revision;
// nothing is revealed until all four picks exist.
{
  const state=sushi.newGame({players,rng:makeRng(21)}),draft=sushi.makeDraft(state);
  const {host,clients}=sessions(sushi.viewFor);
  let accepted=0, rejected=0;
  host.onMove((seat,m)=>{if(!draft.submit(seat,m))return false;accepted++;return true;});
  clients.forEach(c=>c.on('reject',()=>rejected++));
  host.publish(state);await wait();
  const picked=clients.map(c=>sushi.movesFor(state,c.seat)[0]);
  clients.forEach((c,i)=>assert.ok(c.move(picked[i])));
  await wait();assert.equal(accepted,3);assert.equal(rejected,0);assert.equal(draft.ready(),false);
  for(let i=1;i<=3;i++)assert.ok(draft.has(i));
  clients.forEach((c,i)=>assert.ok(c.view.pending.every(x=>x===null)));
  assert.ok(draft.submit(0,sushi.movesFor(state,0)[0]));assert.ok(draft.ready());assert.ok(draft.resolve());
  host.publish(state);await wait();clients.forEach(c=>assert.equal(c.view.last.plays.length,4));host.close();
}
// 6 nimmt!: picks publish independently, causing stale revisions.
// A rejected client retries on the resynchronized revision, using the same trick token.
{
  const state=six.newGame({players,rng:makeRng(22)}),pending=[null,null,null,null],places=[null,null,null,null];
  const {host,clients,pairs}=sessions(six.viewFor);
  const push=()=>host.publish({s:state,x:{pending}});
  let accepted=0,rejected=0;
  host.onMove((seat,m)=>{if(!six._t.remoteMoveOK(state,seat,m,pending,places))return false;pending[seat]=m.card;accepted++;push();return true;});
  push();await wait();
  clients.forEach(c=>{
    const m={type:'choose',card:c.view.hand[0],round:c.view.round,trick:c.view.trick};
    let retry=false;
    c.on('reject',()=>{retry=true;rejected++});
    c.on('view',(v)=>{if(retry&&v.myChoice==null&&v.hand.includes(m.card)){retry=false;c.move(m)}});
    assert.ok(c.move(m));
  });
  await wait();
  assert.equal(accepted,3);assert.ok(rejected>=1);
  clients.forEach(c=>{assert.equal(c.view.myChoice,pending[c.seat]);assert.equal(c.view.cards,null);});
  pairs[0][1].close();pairs[1][1].close();await wait();
  assert.equal(host.isRemote(1),false);assert.equal(host.isRemote(2),false);assert.equal(host.isRemote(3),true);
  host.close();assert.equal(pairs[2][1].ready,false);
}
console.log('four-player simultaneous draft and multi-disconnect PASS');
