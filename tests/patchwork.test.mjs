import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import mod from '../games/patchwork.js';
import {makeRng} from '../core/rng.js';
const chars=JSON.parse(readFileSync(new URL('../data/characters.json',import.meta.url))).characters;
const entry=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url))).games.find(x=>x.id==='patchwork');
assert.equal(entry.version,mod.meta.version);
assert.deepEqual(entry.players,mod.meta.players);
const players=[{seat:0},{seat:1}];
function play(seed,traits){let rng=makeRng(seed),s=mod.newGame({players,rng}),n=0;while(!mod.isOver(s)){let legal=mod.legalMoves(s),t=traits[s.turn],m=t.random?rng.pick(legal):mod.botChoose(s,t,rng).move;assert(legal.some(q=>JSON.stringify(q)===JSON.stringify(m)));assert(mod.applyMove(s,m));assert(++n<151);for(let p of s.players){assert(p.cash>=0);assert.equal(p.grid.filter(x=>x>=0).length,p.area);assert(p.time<=53)}if(n===10)s=JSON.parse(JSON.stringify(s));}assert.equal(s.players[0].time,53);assert.equal(s.players[1].time,53);assert.equal(mod.result(s).ranking.filter(x=>x.rank===1).length,1);return mod.result(s);}
for(let i=0;i<200;i++){const a=chars[i%chars.length].traits,b=chars[(i+7)%chars.length].traits;play(i+1,[a,b]);}
assert.deepEqual(play(123,[chars[0].traits,chars[1].traits]),play(123,[chars[0].traits,chars[1].traits]));
let s=mod.newGame({players,rng:makeRng(1)});let old=JSON.stringify(s);assert.equal(mod.applyMove(s,{kind:'buy',id:99,o:0,x:0,y:0}),false);assert.equal(JSON.stringify(s),old);
console.log('Patchwork: 200 games, JSON roundtrip, deterministic seed, illegal move atomicity OK');

// Drag snap regression: all rectangular orientations from 1x1 to 5x5 on a 9x9 board.
for(let w=1;w<=5;w++)for(let h=1;h<=5;h++)for(let x=0;x<=9-w;x++)for(let y=0;y<=9-h;y++){
  assert.deepEqual(mod.snapAnchor(12+(x+w/2)*37,40+(y+h/2)*37,12,40,37,37,w,h),{x,y});
}
assert.equal(mod.snapAnchor(11,100,12,40,37,37,2,2),null);
assert.equal(mod.snapAnchor(100,100,12,40,0,37,2,2),null);
// Invalid overlap (leather) must not spend a tile or alter state.
const overlap=mod.newGame({players,rng:makeRng(2)});
overlap.pending=1;overlap.players[overlap.turn].grid[0]=0;overlap.players[overlap.turn].area=1;overlap.players[overlap.turn].mask='1';
const snapshot=JSON.stringify(overlap);
assert.equal(mod.applyMove(overlap,{kind:'leather',x:0,y:0}),false);
assert.equal(JSON.stringify(overlap),snapshot);
console.log('Patchwork: 1225 snap coordinates and invalid drop atomicity OK');

// S4: rating bands share policies without mutating character traits or game state.
for(let seed=1;seed<=6;seed++){
  const state=mod.newGame({players,rng:makeRng(seed)}),r=makeRng(seed*17);
  for(let k=0;k<16&&!mod.isOver(state);k++){
    const before=JSON.stringify(state);
    for(const band of [[2,3],[4,5,6],[7,8],[9,10]]){
      const tr={...chars[seed].traits,random:false,skill:band[0]},tb=JSON.stringify(tr);
      const a=mod.botChoose(state,tr,makeRng(k+99));
      assert.equal(JSON.stringify(tr),tb);
      for(const skill of band.slice(1))assert.deepEqual(mod.botChoose(state,{...tr,skill},makeRng(k+99)),a);
      assert(mod.legalMoves(state).some(m=>JSON.stringify(m)===JSON.stringify(a.move)));
    }
    assert.equal(JSON.stringify(state),before);
    assert(mod.applyMove(state,mod.botChoose(state,{skill:8},r).move));
  }
}
console.log('Patchwork: S4 strategy band equivalence and immutability OK');
