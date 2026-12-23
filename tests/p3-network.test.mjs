import test from 'node:test';
import assert from 'node:assert/strict';
import {makeRng} from '../sdk/core/rng.js';
import {readFileSync} from 'node:fs';
import mint from '../games/mint-delivery/mint-delivery.js';
import beans from '../games/bohnanza/bohnanza.js';
import eg from '../games/embalming-girl/embalming-girl.js';
import {createMintEngine} from '../games/mint-delivery/mint-delivery-engine.js';
import {decision} from '../games/bohnanza/bohnanza-network.js';
const players=n=>Array.from({length:n},(_,seat)=>({seat,name:'P'+seat,human:seat===0,remote:seat>0,traits:{skill:5}}));
test('Mint existing frame and native engine core parity',()=>{
 const file=readFileSync(new URL('../games/mint-delivery/mint-delivery.js',import.meta.url),'utf8');
 const h=JSON.parse(file.match(/const HTML=(.*);\n/)[1]),script=h.split('<script>')[1];
 const core=script.slice(0,script.indexOf("if(typeof module!=='undefined')module.exports="));
 assert.ok(createMintEngine.toString().includes(core));
});
for(const [g,options,n] of [[mint,{},2],[mint,{abilities:true,roads:4},4],[mint,{},5],[beans,{},3],[beans,{},4],[beans,{},5],[eg,{},3],[eg,{},4],[eg,{},6]])test(g.meta.id+' '+n+' seats: projection and authorized moves',()=>{
 const rng=makeRng(37+n),s=g.newGame({players:players(n),options,rng});
 for(let step=0;step<70&&!g.isOver(s);step++){
  const seat=g.currentSeat(s),a=g.legalMoves(s);assert.ok(a.length);
  for(let i=0;i<n;i++){
   const v=g.viewFor(s,i);
   if(g===mint){assert.ok(v.stacks.every(d=>d.every(x=>x===null)));assert.ok(v.unused.every(x=>x===null));assert.ok(v.hands.every((h,j)=>j===i||h.every(x=>x===null)));}
   if(g===beans){assert.ok(!('memory' in v)&&!('control' in v)&&!('cast' in v));assert.ok(!('deck' in v.board)&&!('rng' in v.board));assert.ok(v.board.players.every((p,j)=>j===i||!('hand' in p)));assert.ok(i===seat||!v.moves.length);}
   if(g===eg){assert.ok(!('seed' in v)&&!('journal' in v));assert.ok(v.hands.every((h,j)=>i===j||h.every(x=>x===null)));assert.ok(v.private.every((p,j)=>i===j||!p.length));assert.ok(!v.prompt||v.prompt.player===i);}
  }
  const choice=g===eg?{move:rng.pick(a)}:g.botChoose(s,{skill:5},rng,{seat});
  if(g.remoteMoveOK){assert.equal(g.remoteMoveOK(s,(seat+1)%n,choice.move),false);assert.equal(g.remoteMoveOK(s,seat,{type:'invalid',k:'invalid'}),false);}
  assert.notEqual(g.applyMove(s,choice.move,rng),false);
 }
});
test('Bohnanza multiple human bid, private offer, rejection and counter authority',()=>{
 const rng=makeRng(28),s=beans.newGame({players:players(4),rng});
 while(s.board.phase==='plant'){const a=beans.botChoose(s,{skill:7},rng).move;assert.ok(beans.applyMove(s,a,rng));}
 assert.equal(decision(s).kind,'bid');
 const p=decision(s).seat,card=s.board.players[p].hand[0],bid={type:'bid',to:s.board.active,give:[card],request:[]};
 assert.ok(beans.remoteMoveOK(s,p,bid));assert.ok(!beans.remoteMoveOK(s,(p+1)%4,bid));assert.ok(beans.applyMove(s,bid,rng));
 while(decision(s).kind==='bid')assert.ok(beans.applyMove(s,{type:'passBid'},rng));
 for(let i=0;i<50&&decision(s).kind==='tick';i++)assert.ok(beans.applyMove(s,{type:'tick'},rng));
 assert.equal(decision(s).kind,'trade');assert.ok(beans.applyMove(s,{type:'chooseBid',index:0},rng));
 assert.equal(decision(s).kind,'offer');
 const to=decision(s).seat,from=s.board.offer.from;
 assert.ok(!beans.remoteMoveOK(s,from,{type:'accept'}));assert.ok(beans.remoteMoveOK(s,to,{type:'accept'}));
 assert.ok(beans.applyMove(s,{type:'accept'},rng));assert.equal(s.board.offer,null);
});
