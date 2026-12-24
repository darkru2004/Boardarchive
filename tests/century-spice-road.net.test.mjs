import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {makeNetHost,makeNetGuest,memoryLinkPair} from '../sdk/core/netplay.js';
import {makeRng} from '../sdk/core/rng.js';
const html=readFileSync(new URL('../standalone/century-spice-road/index.html',import.meta.url),'utf8');
const script=html.split('<script>')[1].split('\nlet current = null;')[0];
const ctx=vm.createContext({document:{getElementById:()=>({})},window:{addEventListener(){}},console});
vm.runInContext(script+'\n globalThis.rules={newGame,networkView,validNetworkMove,applyMove,botChoose,legalMoves,isOver,result};})();',ctx);
const r=ctx.rules;
const plain=x=>JSON.parse(JSON.stringify(x));
const token='e'.repeat(32);
for(const [count,humans] of [[2,2],[3,3],[4,4],[5,4],[5,2]])test(`${humans} humans, ${count} seats: real standalone engine through finish, private views and stale move rejection`,()=>{
 const players=Array.from({length:count},(_,seat)=>({seat,name:'P'+seat,isBot:seat>=humans,remote:seat>0&&seat<humans}));
 const s=r.newGame({players,options:{},rng:makeRng(22+count).next});
 const con=Array.from({length:humans-1},(_,i)=>({seat:i+1,links:memoryLinkPair({async:false})}));
 const host=makeNetHost({guests:con.map(c=>({seat:c.seat,link:c.links[0],resumeToken:token})),players,viewFor:r.networkView});
 const clients=con.map(c=>makeNetGuest({link:c.links[1]}));
 const errors=[];host.on('error',e=>errors.push(e));
 host.onMove((seat,m)=>{if(!host.isRemote(seat)||!r.validNetworkMove(s,seat,m))return false;r.applyMove(s,m);host.publish(s);return true;});
 host.publish(s);
 const views=()=>clients.forEach((c,i)=>{
   const v=c.view;assert.equal(v.rev,s.rev);assert.equal(v.turn,s.turn);assert.equal(v.phase,s.phase);
   assert.deepEqual(v.merchantDeck,[]);assert.deepEqual(v.pointDeck,[]);
   for(const p of v.players){assert.equal(p.handCount,s.players[p.seat].hand.length);assert.deepEqual(p.hand,p.seat===i+1?plain(s.players[p.seat].hand):[]);}
   assert.deepEqual(v.pointMarket,plain(s.pointMarket));
 });
 views();
 let sent=0;const rev=host.rev;
 clients[0].move({type:'rest'});assert.equal(host.rev,rev);
 assert.equal(r.validNetworkMove(s,0,{type:'acquire',index:3,pay:['b','b','b']}),false);
 assert.equal(r.validNetworkMove(s,0,{type:'claim',index:100}),false);
 const upgrade=s.players[0].hand.find(c=>c.kind==='upgrade');
 assert.equal(r.validNetworkMove(s,0,{type:'play',cardId:upgrade.id,plan:['b']}),false);
 // Disconnect and restore original seat using an authenticated fresh link.
 con[0].links[1].close();assert.equal(host.isRemote(1),false);
 assert(host.takeover({seat:1,name:'AI',characterId:null}));
 s.players[1].isBot=true;host.publish(s);
 const links=memoryLinkPair({async:false});
 const restored=makeNetGuest({link:links[1]});
 assert.equal(host.reattach(1,links[0],'bad'),false);
 host.on('restored',seat=>{s.players[seat].isBot=false;host.refreshState(s);});
 assert(host.reattach(1,links[0],token));
 clients[0]=restored;con[0].links=links;views();
 for(let n=0;n<3000&&!r.isOver(s);n++){
   const seat=s.turn,m=r.botChoose(s);
   assert(r.validNetworkMove(s,seat,m),JSON.stringify(m));
   if(host.isRemote(seat)){
     const before=host.rev;
     con[seat-1].links[1].send('move',{rev:before-1,move:m});assert.equal(host.rev,before);
     assert(clients[seat-1].move(m));assert.equal(host.rev,before+1);sent++;
   }else{r.applyMove(s,m);host.publish(s);}
   views();
 }
 assert(r.isOver(s));assert(sent>0);host.end(r.result(s));
 for(const c of clients)assert.deepEqual(c.result,plain(r.result(s)));
 assert.deepEqual(errors,[]);host.close();
});
