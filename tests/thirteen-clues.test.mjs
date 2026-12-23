import assert from 'node:assert/strict';
import api,{newGame,legalMoves,applyMove,botChoose,seeded,viewFor,infer} from '../games/thirteen-clues/thirteen-clues.js';
for(let n=2;n<=6;n++){
 const rng=seeded(342+n),s=newGame({players:Array.from({length:n},(_,seat)=>({seat,human:false})),options:{secret:n>2},rng});let steps=0;
 while(!api.isOver(s)&&steps<350){
  let i=s.turn,v=viewFor(s,i);
  if(s.phase==='play'){assert.equal(v.cases[i].length,0);assert(!Object.hasOwn(v,'info'));assert(infer(v).some(h=>JSON.stringify(h.guess)===JSON.stringify(s.cases[i])));}
  let {move}=botChoose(s,{skill:6,risk:5},rng,{seat:i});
  assert(legalMoves(s).some(m=>JSON.stringify(m)===JSON.stringify(move)));
  applyMove(s,move,rng);steps++;
  if(n>2)assert.equal(s.supply+s.chips.reduce((a,b)=>a+b,0),8);
  if(s.phase!=='setup'){let all=s.cases.flat().concat(s.private.flat(),s.info);assert.equal(new Set(all).size,3*(n+4));}
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 }
 assert.notEqual(s.winner,null);assert.equal(api.result(s).ranking.filter(x=>x.rank===1).length,1);
 console.log(n+' players: '+steps+' steps, OK');
}
