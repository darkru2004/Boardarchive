// Run: node --experimental-default-type=module tests/four-player-games.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeRng } from '../sdk/core/rng.js';
const {games}=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url)));
let gamesPlayed=0,moves=0,projections=0;
const mIsOver=s=>s.phase==='over';
const masked=a=>Array.isArray(a)&&a.every(x=>x===null||x===-1);
function check(g,s,v,seat){
  assert.ok(v&&typeof v==='object');
  if(Array.isArray(s.deck)&&Array.isArray(v.deck)){if(g.id==='sprawlopolis'){assert.ok(masked(v.deck.slice(0,-1)));assert.equal(v.deck.at(-1),s.deck.at(-1));}else assert.ok(masked(v.deck));}
  if(Array.isArray(s.hands)&&Array.isArray(v.hands)&&!(g.id==='lama'&&s.settlement))
    for(let i=0;i<s.hands.length;i++)if(i===seat)assert.deepEqual(v.hands[i],s.hands[i]);else if(g.id==='suzume-jong')assert.equal(v.hands[i],null);else assert.ok(masked(v.hands[i]));
  if(g.id==='exploding-kittens')for(let i=0;i<s.players.length;i++)if(i!==seat)assert.ok(masked(v.players[i].hand));
  if(g.id==='skyjo')for(let i=0;i<s.boards.length;i++)for(let j=0;j<s.boards[i].length;j++)if(s.boards[i][j]&&!s.boards[i][j].up)assert.equal(v.boards[i][j].v,null);
  if(g.id==='nothanks'){assert.equal(v.humanSeat,seat);assert.equal(v.chips[seat],s.chips[seat]);if(!s.over)for(let i=0;i<s.n;i++)if(i!==seat)assert.equal(v.chips[i],null);}
  if(g.id==='splendor'){assert.ok(v.decks.every(masked));for(let i=0;i<v.players.length;i++)if(i!==seat)assert.ok(v.players[i].res.every(r=>r.open||r.id===null));}
  if(g.id==='six-nimmt'&&s.phase==='choose')assert.equal(v.cards,null);
  if(g.id==='sushigo')assert.ok(v.pending.every(x=>x===null));
  if(g.id==='qwixx')assert.equal(v.pending.length,0);
  if(g.id==='point-salad')assert.ok(v.piles.every(p=>p.slice(1).every(x=>x===null)));
  if(g.id==='flip7')assert.ok(!('deck' in v)&&!('pool' in v));
  if(g.id==='ohanami'){assert.ok(!('deck' in v)&&v.pending.every(x=>x===null));}
  if(g.id==='project-l'){assert.ok(v.game.decks.every(masked)&&!('deck' in v.game));}
  if(g.id==='labyrinth')for(const p of v.pieces){if(p.id===seat)assert.deepEqual(p.goals,s.pieces[seat].goals);else assert.ok(masked(p.goals)&&masked(p.found));}
  if(g.id==='las-vegas'){assert.ok(!('deck' in v)&&!('bank' in v));for(let i=0;i<s.players.length;i++)if(i!==seat&&!mIsOver(s))assert.deepEqual(v.wallets[i],{count:s.wallets[i].length});}
  if(g.id==='qwirkle'){assert.deepEqual(v.hand,s.hands[s.seats.indexOf(seat)]);assert.ok(!('hands' in v)&&!('bag' in v));}
  if(g.id==='suzume-jong'){assert.ok(!('stock' in v));assert.equal(v.stockCount,s.stock.length);if(s.turn!==seat)assert.equal(v.drawn,null);}
  if(g.id==='thirteen-clues'){assert.ok(!('info' in v)&&!('hands' in v));if(s.winner===null)assert.deepEqual(v.cases[seat],[]);assert.deepEqual(v.private,s.private[seat]);assert.ok(v.history.every(e=>!e.audience||e.audience.includes(seat)));}
  if(g.id==='flash-point'){assert.ok(v.poi.every(t=>t.known||t.v===null));assert.ok(masked(v.deck));}
  if(g.id==='mint-delivery'){assert.ok(v.stacks.every(masked)&&masked(v.unused));}
  if(g.id==='bohnanza'){assert.ok(!('memory' in v)&&!('control' in v)&&!('cast' in v));assert.ok(!('rng' in v.board)&&!('deck' in v.board));for(let i=0;i<s.board.players.length;i++)if(i!==seat)assert.ok(!('hand' in v.board.players[i]));}
  if(g.id==='embalming-girl'){assert.ok(!('seed' in v)&&!('journal' in v));assert.ok(v.hands.every((h,i)=>i===seat||masked(h)));assert.ok(v.private.every((p,i)=>i===seat||p.length===0));}
  if(g.id==='azul')assert.ok(!('bag' in v)&&!('discard' in v));
  projections++;
}
for(const g of games.filter(g=>g.net&&!g.standaloneHtml)){
  const m=(await import('../games/'+g.file)).default;
  const configs=g.players.max===2?[[2,2]]:[[Math.max(3,g.players.min),3],[4,4],[Math.min(g.players.max,6),4]];
  for(let a=0;a<configs.length;a++){
    const [n,h]=configs[a];
    for(let seed=0;seed<3;seed++){
      const rng=makeRng(1000+seed+10*a);
      const players=Array.from({length:n},(_,i)=>({seat:i,human:i===seed%n,remote:i!==seed%n&&((i-seed%n+n)%n)<h,name:'P'+i,characterId:i<h?null:'bot',traits:{skill:5}}));
      const s=m.newGame({players,rng,options:{mode:g.id==='cascadia'?'A':g.id==='las-vegas'?'classic':g.id==='suzume-jong'?'quick':g.id==='flash-point'?'family':'base'}});let k=0;
      const views=()=>{for(let i=0;i<n;i++)check(g,s,m.viewFor(s,i),i);};
      while(!m.isOver(s)&&k<1800){
        views();const legal=m.legalMoves(s);assert.ok(legal.length,g.id);
        let mv=['labyrinth','project-l','thirteen-clues','mint-delivery','bohnanza','suzume-jong','flash-point','uno-expansion','uno-all-wild','uno-no-mercy','uno-spin','uno-golf'].includes(g.id)?m.botChoose(s,players[m.currentSeat(s)]?.traits||{skill:5},rng,{seat:m.currentSeat(s)}).move:rng.pick(legal);
        if(g.id==='the-game'&&legal.some(x=>x.kind==='end')&&rng.next()<.35)mv=legal.find(x=>x.kind==='end');
        if(g.id==='nothanks'){assert.ok(m.remoteMoveOK(s,s.turn,{action:mv,seq:s.seq||0}));for(let i=0;i<n;i++)if(i!==s.turn)assert.equal(m.remoteMoveOK(s,i,{action:mv,seq:s.seq||0}),false);}
        assert.ok(legal.some(a=>JSON.stringify(a)===JSON.stringify(mv)),g.id+' bot selected an illegal move');
        assert.notEqual(m.applyMove(s,mv,rng),false,g.id);k++;moves++;
      }
      assert.ok(m.isOver(s),g.id+' did not complete');views();gamesPlayed++;
    }
  }
  console.log(g.id+' PASS');
}
console.log({gamesPlayed,moves,projections});
