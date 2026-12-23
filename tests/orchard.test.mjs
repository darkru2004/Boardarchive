import assert from 'node:assert/strict';
import game, {rules, makeResult} from '../games/orchard/orchard.js';
const g="orchard", colors=rules.colors[g];
assert.equal(game.meta.id,g); assert.deepEqual(game.meta.players,{min:1,max:1}); assert.equal(typeof game.mount,'function');
const t=g==='grove'?colors[0]+'1':colors[0], card={id:1,cells:Array(6).fill(t)};
for(let r=0;r<4;r++){const p=rules.cells(card,r);assert.equal(new Set(p.map(q=>rules.key(q.x,q.y))).size,6);assert.equal(Math.max(...p.map(q=>q.x)),r%2?2:1);assert.equal(Math.max(...p.map(q=>q.y)),r%2?1:2);}
const cards=Array.from({length:18},(_,i)=>({...card,id:i+1}));
let s=rules.start(g,cards,cards.map(c=>c.id));assert.equal(s.hand.length,2);assert.equal(s.placed.length,1);
for(let i=0;i<8;i++){const moves=rules.moves(s,cards[s.hand[0]-1]);assert.ok(moves.length);s=moves[0].vs[0];assert.equal(s.placed.length+s.hand.length+s.deck.length,9);for(const c of colors)assert.ok(Object.values(s.b).filter(z=>z.d?.c===c&&!z.d.wheel).length<=5);}
assert.equal(s.placed.length,9);assert.equal(makeResult(s).ranking[0].score,rules.total(s));
console.log(g+' module smoke OK');
