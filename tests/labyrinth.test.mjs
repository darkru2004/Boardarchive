import assert from 'node:assert/strict';
import game,{HOME,plan} from '../games/labyrinth.js';
function rng(seed){let x=seed>>>0;const int=n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/4294967296*n);};return {int,shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){let j=int(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}};}
const make=(n,seed,junior=false)=>game.newGame({players:Array.from({length:n},(_,seat)=>({seat,human:seat===0})),options:{junior},rng:rng(seed)});
function check(s){const ts=[...s.board.flat(),s.spare];assert.equal(ts.length,50);assert.equal(new Set(ts.map(t=>t.id)).size,50);assert.equal(ts.filter(t=>t.fixed).length,16);assert.equal(new Set(ts.filter(t=>t.treasure!==null).map(t=>t.treasure)).size,24);assert.equal(new Set(s.pieces.flatMap(p=>[...p.goals,...p.found])).size,24);for(let y=0;y<7;y+=2)for(let x=0;x<7;x+=2)assert(s.board[y][x].fixed);for(const p of s.pieces)assert(p.x>=0&&p.x<7&&p.y>=0&&p.y<7);assert.deepEqual(JSON.parse(JSON.stringify(s)),s);}
{
 const s=make(4,123);check(s);assert.deepEqual(s,make(4,123));
 const m=game.legalMoves(s).find(m=>m.side==='left'&&m.index===1);
 s.pieces[0].x=6;s.pieces[0].y=1;
 const p=plan(s,m);assert.equal(p.pieces[0].x,0);assert.equal(p.pieces[0].y,1);
 assert.throws(()=>game.applyMove(s,{type:'walk',x:0,y:0}));
 game.applyMove(s,m);assert.equal(s.phase,'walk');check(s);
 const current=s.pieces[s.seat];game.applyMove(s,{type:'walk',x:current.x,y:current.y});
 assert(!game.legalMoves(s).some(m=>m.side==='right'&&m.index===1));
}
let completed=0,limited=0,turns=0;
for(const n of [2,3,4])for(const junior of [false,true])for(let seed=1;seed<=20;seed++){
 const r=rng(seed+500),s=make(n,seed,junior);check(s);
 for(let i=0;i<1600&&!game.isOver(s);i++){
  const legal=game.legalMoves(s);assert(legal.length);
  const m=game.botChoose(s,{skill:6},r).move;assert(legal.some(x=>JSON.stringify(x)===JSON.stringify(m)));game.applyMove(s,m,r);check(s);
 }
 if(game.isOver(s)){completed++;assert.deepEqual({x:s.pieces[s.winner].x,y:s.pieces[s.winner].y},HOME[s.winner]);assert.equal(s.pieces[s.winner].goals.length,0);assert.equal(game.result(s).ranking[0].seat,s.winner);}else limited++;
 turns+=s.turn;
}
console.log({completed,limited,meanTurns:turns/120});assert.equal(limited,0,'AI failed to finish within cap');
