// Run: node --experimental-default-type=module tests/online-variants.test.mjs
import assert from 'node:assert/strict';
import {makeRng} from '../sdk/core/rng.js';
const configs=[['the-game',['fire','extreme','expert','expert-hard']],['flip7',['vengeance','brutal']],['qwixx',['color','number','big','doubleA','doubleB','bonusA','bonusB','steps','chain','xchange']],['azul',['gray']]];
let games=0,moves=0,views=0;
for(const [id,modes] of configs){
 const m=(await import('../games/'+id+'/'+id+'.js')).default;
 for(const mode of modes)for(let seed=0;seed<3;seed++){
  const rng=makeRng(426+seed),players=Array.from({length:4},(_,seat)=>({seat,human:seat===0,remote:seat!==0,name:'P'+seat,traits:{skill:5}}));
  const s=m.newGame({players,rng,mode,options:{mode:mode==='expert-hard'?'expert':mode,hard:mode==='expert-hard'}});
  assert.equal(s.mode,mode==='expert-hard'?'expert':mode);
  let k=0;
  while(!m.isOver(s)&&k<3000){
   const legal=m.legalMoves(s);assert.ok(legal.length,id+' '+mode);
   for(let i=0;i<4;i++){
    const v=m.viewFor(s,i);
    if(id==='the-game'){assert.ok(v.deck.every(x=>x===null));assert.ok(v.hands.every((h,j)=>j===i||h.every(x=>x===null||x===-1)));}
    if(id==='flip7')assert.ok(!('deck' in v)&&!('pool' in v));
    if(id==='qwixx')assert.equal(v.pending.length,0);
    if(id==='azul')assert.ok(!('bag' in v)&&!('discard' in v));
    views++;
   }
   let a=rng.pick(legal);
   if(id==='the-game'&&legal.some(x=>x.kind==='end')&&rng.next()<.35)a=legal.find(x=>x.kind==='end');
   assert.notEqual(m.applyMove(s,a,rng),false,id+' '+mode);k++;moves++;
  }
  assert.ok(m.isOver(s),id+' '+mode+' step cap');games++;
  console.log(id+' '+mode+' seed '+seed+' PASS');
 }
}
console.log({games,moves,views});
