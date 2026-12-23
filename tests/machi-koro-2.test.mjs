import assert from 'node:assert/strict';
import {cards,C,newGame,legalMoves,applyMove,botChoose,isOver,price,viewFor,remoteMoveOK,settlement} from '../games/machi-koro-2/machi-koro-2-engine.js';
const rngFor=(seed)=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const game=(n=3,promo=false)=>newGame({players:Array.from({length:n},(_,seat)=>({seat})),options:{promo},rng:rngFor(123)});
const inventory=s=>{const counts={};const add=(id,n=1)=>counts[id]=(counts[id]||0)+n;for(const d of s.decks)for(const id of d)add(id);for(const m of s.market)for(const [id,n] of Object.entries(m))add(id,n);for(const p of s.players){for(const [id,n] of Object.entries(p.city))add(id,n);for(const id of p.landmarks)add(id)}return counts};
assert.equal(cards.length,43);assert.equal(cards.reduce((a,c)=>a+c.count,0),109);assert.equal(cards.filter(c=>c.row!==2).reduce((a,c)=>a+c.count,0),86);
{
 const s=game();assert(s.market.every(m=>Object.keys(m).length===5));assert(legalMoves(s).every(m=>m.type==='pass'||C[m.id].row!==2));for(let i=0;i<9;i++)applyMove(s,{type:'pass'},rngFor(i));assert.equal(s.phase,'roll');assert.equal(s.seat,s.start);
}
{
 const s=game();s.phase='roll';s.seat=0;s.players[0].coins=3;s.players[0].city={bakery:1};s.players[1].city={cafe:2};s.players[2].city={cafe:1};applyMove(s,{type:'roll',dice:1},()=>.34);assert.equal(s.players[2].coins,7);assert.equal(s.players[1].coins,6);assert.equal(s.players[0].coins,2);assert.equal(s.phase,'build');
}
{
 const s=game();s.phase='roll';s.seat=0;s.players[0].city={business:1};s.players[1].city={bakery:1};applyMove(s,{type:'roll',dice:1},()=>.9);assert.equal(s.phase,'swap');applyMove(s,{type:'swap',give:'business',take:'bakery',target:1},rngFor(4));assert.equal(s.players[0].city.bakery,1);assert.equal(s.players[1].city.business,1);assert.equal(s.phase,'build');
}
{
 const s=game();s.phase='roll';s.seat=0;s.players[0].city={wheat:1};s.players[1].landmarks=['moving','amusement'];applyMove(s,{type:'roll',dice:2},()=>0);assert.equal(s.phase,'move-company');assert.equal(s.players[0].coins,6);applyMove(s,{type:'give',id:'wheat'},rngFor(4));assert.equal(s.players[2].city.wheat,1);applyMove(s,{type:'pass'},rngFor(4));assert.equal(s.seat,0);assert.equal(s.phase,'roll');
}
{
 const s=game();s.phase='build';s.seat=0;s.players[0].coins=100;s.players[1].landmarks=['museum'];assert.equal(price(s,'loan'),Infinity);s.players[2].landmarks=['park'];assert.equal(price(s,'loan'),10);s.players[0].landmarks=['loan'];s.players[2].landmarks=['observatory'];assert.equal(price(s,'launch'),31);
}
{
 const s=game(2,true);s.phase='roll';s.seat=0;s.players[1].landmarks=['charter','tech'];applyMove(s,{type:'roll',dice:2},()=>.99);assert.equal(s.players[0].coins,13);assert(!s.last.some(e=>e.id==='charter'));
}
for(let n=2;n<=5;n++)for(const promo of [false,true])for(let seed=0;seed<100;seed++){
 const rng=rngFor(1+seed+n*10000+(promo?100000:0));const s=newGame({players:Array.from({length:n},(_,seat)=>({seat})),options:{promo},rng});let step=0;
 while(!isOver(s)&&step++<1500){
  const move=botChoose(s,{skill:1+step%10},rng).move;
  const view=viewFor(s,s.seat);
  assert.equal(Object.hasOwn(view,'decks'),false);
  assert.deepEqual(view.deckCounts,s.decks.map(d=>d.length));
  assert(legalMoves(view).some(a=>JSON.stringify(a)===JSON.stringify(move)));
  assert(remoteMoveOK(s,s.seat,{...move,seq:s.serial}));
  assert(!remoteMoveOK(s,(s.seat+1)%n,{...move,seq:s.serial}));
  assert(!remoteMoveOK(s,s.seat,{...move,seq:s.serial-1}));
  applyMove(s,move,rng);
  for(const q of s.stats.players){assert.equal(q.opening+q.bank+q.charged-q.paid-q.facilityCost-q.landmarkCost+q.park,s.players[q.seat].coins);assert.equal(q.bank+q.charged+Math.max(0,q.park),Object.values(q.cards).reduce((a,r)=>a+r.income,0));assert.equal(q.facilityCost+q.landmarkCost,Object.values(q.cards).reduce((a,r)=>a+r.spent,0));assert.equal(q.charged,q.receivedFrom.reduce((a,b)=>a+b,0));assert.equal(q.paid,q.paidTo.reduce((a,b)=>a+b,0));assert.equal(q.one+q.two,q.rolls.reduce((a,b)=>a+b,0))}
  assert(s.players.every(p=>Number.isInteger(p.coins)&&p.coins>=0));const counts=inventory(s);for(const c of cards)assert.equal(counts[c.id]||0,c.promo&&!promo?0:c.count);
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);assert(s.market.every((m,row)=>Object.keys(m).length<=5&&(Object.keys(m).length===5||!s.decks[row].length)));
 }
 assert(isOver(s),'simulation failed to finish');assert.deepEqual(settlement(viewFor(s,0)),settlement(s));assert.equal(s.stats.partial,false);
}
console.log('Machi Koro 2: 800 seeded games, inventory and targeted rules');

{
 const s=game();s.phase='roll';s.seat=0;s.players[0].coins=0;s.players[1].city={cafe:2};delete s.stats;s.serial=5;
 applyMove(s,{type:'roll',dice:1},()=>.34);
 assert.equal(s.stats.partial,true);assert.equal(s.stats.players[0].opening,0);
 assert.equal(s.stats.players[1].cards.cafe.activations,2);assert.equal(s.stats.players[1].cards.cafe.income,0);
 assert.equal(s.stats.players[0].cards.relief.income,1);
 assert.equal(s.stats.rolls[3],1);assert(!Object.hasOwn(viewFor(s,1),'stats'));
}
{
 const s=game(2);s.phase='build';s.seat=0;s.players[0].coins=40;s.players[1].coins=0;
 s.market[2]={park:1};delete s.stats;s.serial=3;
 applyMove(s,{type:'buy',id:'park'},rngFor(12));
 const z=settlement(s);assert.equal(z.players[0].landmarkCost,12);assert.equal(z.players[0].park,-14);assert.equal(z.players[1].park,14);assert.equal(z.players[1].cards.find(x=>x.id==='park').income,14);
}
