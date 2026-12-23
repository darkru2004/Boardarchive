import assert from 'node:assert/strict';
import game from '../games/the-game/the-game.js';
import {makeRng} from '../sdk/core/rng.js';
import {makeNetHost,makeNetGuest,memoryLinkPair} from '../sdk/core/netplay.js';
import {compatInfo} from '../sdk/core/compat.js';
import {buildRecord} from '../sdk/core/records.js';
const roster=n=>Array.from({length:n},(_,seat)=>({seat,human:seat===0,remote:seat===1,characterId:seat<2?null:'rapi',name:seat===0?'방장':seat===1?'손님':'봇'}));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function checkView(s,i){const v=game.viewFor(s,i);assert.deepEqual(v.hands[i],s.hands[i]);assert(v.deck.every(x=>x===null));for(let j=0;j<s.count;j++)if(j!==i){assert.equal(v.hands[j].length,s.hands[j].length);assert(v.hands[j].every(x=>x===null))}assert.equal(v.deck.length,s.deck.length);assert.deepEqual(v.piles,s.piles);return v;}
let count=0;
for(let n=2;n<=5;n++)for(const mode of ['base','fire','extreme','expert'])for(let k=0;k<50;k++){
 const rng=makeRng(k+31),s=game.newGame({players:roster(n),options:{mode},rng});let steps=0;
 while(!game.isOver(s)){assert(++steps<220);const v=checkView(s,s.turn);assert.deepEqual(game.legalMoves(v),game.legalMoves(s));const m=game.botChoose(v,{skill:6},rng).move;assert(game.validNetMove(s,s.turn,m));assert(!game.validNetMove(s,(s.turn+1)%n,m));game.applyMove(s,m,rng);const all=[...s.deck,...s.hands.flat(),...s.history];assert.equal(all.length,98);assert.equal(new Set(all).size,98);}
 count++;
}
const players=roster(3),s=game.newGame({players,rng:makeRng(1)});assert(game.controlMove(s,1,{kind:'pause',value:true}));assert(game.viewFor(s,0).paused);assert(game.controlMove(s,1,{kind:'signal',i:0,signal:'keep'}));assert(game.controlMove(s,1,{kind:'signal',i:0,signal:'keep',n:12}));assert.deepEqual(game.viewFor(s,0).requests[1],{i:0,kind:'keep'});assert(!game.controlMove(s,1,{kind:'signal',i:4,signal:'keep'}));assert(game.controlMove(s,0,{kind:'pause',value:false}));
const e=game.newGame({players,options:{mode:'extreme'},rng:makeRng(3)});e.piles[0].n=5;assert(!game.controlMove(e,1,{kind:'signal',i:0,signal:'keep'}));assert(!game.controlMove(e,1,{kind:'clear'}));assert.deepEqual(game.viewFor({lobby:true},1),{lobby:true});
const [a,b]=memoryLinkPair(),compat=compatInfo({id:game.meta.id,version:game.meta.version,compatVersion:1}),host=makeNetHost({guests:[{seat:1,link:a}],viewFor:game.viewFor,players,compat}),guest=makeNetGuest({link:b,compat});const tick=()=>new Promise(r=>setTimeout(r,5));host.publish({lobby:true});await tick();assert(guest.view.lobby);s.turn=1;host.onMove((i,m)=>{if(!game.validNetMove(s,i,m))return false;if(!game.controlMove(s,i,m))game.applyMove(s,m);host.publish(s);return true});host.publish(s);await tick();assert.deepEqual(guest.view.hands[1],s.hands[1]);let rejects=0;guest.on('reject',()=>rejects++);b.send('move',{rev:guest.rev-1,move:{kind:'pause',value:true}});await tick();assert.equal(rejects,1);assert(guest.move({kind:'pause',value:true}));await tick();assert(guest.view.paused);assert(guest.move({kind:'signal',i:1,signal:'small'}));await tick();assert.equal(guest.view.requests[1].i,1);assert(guest.move({kind:'pause',value:false}));await tick();const move=game.legalMoves(guest.view)[0];assert(guest.move(move));await tick();assert.equal(guest.view.total,s.total);assert.deepEqual(guest.view.hands[1],s.hands[1]);let end;guest.on('end',r=>end=r);host.end(game.result(s));await tick();assert.deepEqual(end,game.result(s));const rec=buildRecord({game:game.meta,seats:players,result:game.result(s)});assert.equal(rec.mode,'coop');assert(rec.net);assert(rec.players[1].remote);b.close();await tick();assert(!host.isRemote(1));host.close();
console.log('Wi-Fi projections / legal moves:',count,'games; control, session, record and disconnect: OK');
