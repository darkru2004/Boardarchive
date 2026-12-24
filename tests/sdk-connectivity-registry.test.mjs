import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {onlineGuestLimit} from '../sdk/core/online-lobby.js';
const {games}=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url)));
test('every active registered connection game has valid engine and supported capacity',async()=>{
 const entries=games.filter(g=>g.net&&!g.retired&&!g.test);
 assert.equal(new Set(entries.map(g=>g.id)).size,entries.length);
 for(const g of entries){
  if(g.standaloneHtml){
    assert.equal(g.standaloneNetwork,1,g.id);
    assert.match(readFileSync(new URL('../'+g.standaloneHtml,import.meta.url),'utf8'),/BAStandaloneNetwork/);
    for(const suffix of ['.net.test.mjs','.net.browser.py'])assert.ok(readFileSync(new URL(g.id+suffix,import.meta.url)).length);
  }else{
    const m=(await import('../games/'+g.file)).default;
    assert.equal(m.meta.id,g.id);assert.ok(m.meta.net,g.id);
    for(const fn of ['newGame','viewFor','legalMoves','applyMove','botChoose','currentSeat','isOver','mount'])assert.equal(typeof m[fn],'function',g.id+' '+fn);
  }
  const max=Math.min(3,g.players.max-1,g.net.multiGuests||g.net.guests);
  assert.ok(max>=1&&max<=3,g.id);
  for(let n=g.players.min;n<=g.players.max;n++){
   assert.equal(onlineGuestLimit(g,n),n<2?0:Math.min(max,n-1),g.id+' '+n);
  }
  console.log(g.id+' max humans '+(max+1));
 }
 console.log('active registered connection titles: '+entries.length);
});
