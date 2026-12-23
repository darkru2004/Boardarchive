import assert from 'node:assert/strict';
import {createSevenSolo,seven,sevenScore} from '../games/duel-family/shared/games/seven.mjs';
import {leaders,decisions} from '../games/duel-family/shared/data/seven-solo-data.mjs';
import game from '../games/duel-family/7-wonders-duel.js';
import {makeRng} from '../sdk/core/rng.js';
let count=0,actions=0,wins={},recycles=0;
for(const leader of Object.keys(leaders))for(let seed=1;seed<=40;seed++){
 const human=seed%2,l=1-human;let s=createSevenSolo(seed,{leader,human});
 assert.equal(seven.actor(s),human);assert.equal(s.game.players[human].coins,7);
 assert.ok(leaders[leader].progress.every(id=>s.game.players[l].progress.includes(id)));
 for(let n=0;!s.result&&n<150;n++){
  const seat=seven.actor(s),a=seven.legalActions(s,seat),v=seven.view(s,human);
  assert.ok(a.length);assert.equal(v.game.solo.deck,undefined);
  assert.equal(v.game.solo.used,undefined);
  if(seat===l&&s.game.phase==='play'&&!s.flow){assert.equal(a.length,1);assert.equal(a[0].kind,'build');}
  const move=a[(seed+n*13)%a.length];
  const old=s.game.solo.used.length;
  const r=seven.dispatch(s,{seat,revision:s.revision,action:move});assert.ok(r.ok,r.error);
  s=r.state;actions++;if(old===12&&s.game.solo.used.length===1)recycles++;
  if(n%7===0)assert.deepEqual(seven.restore(JSON.parse(JSON.stringify(s))),s);
 }
 assert.ok(s.result,'unfinished '+leader+seed);assert.equal(s.game.players[l].built.length,2);assert.ok(s.game.players[l].built.every(x=>x.foundation===null));wins[s.result.reason]=(wins[s.result.reason]||0)+1;count++;
}
for(const human of [0,1]){const rng=makeRng(23),s=game.newGame({players:[0,1].map(seat=>({seat,human:seat===human})),options:{solo:'bilkis'},rng});for(let i=0;!game.isOver(s)&&i<150;i++){const a=game.currentSeat(s)===human?game.legalMoves(s)[0]:game.botChoose(s,{},rng).move;game.applyMove(s,a,rng);}assert.ok(game.isOver(s));assert.match(game.result(s).summary,/SOLO/);}
assert.ok(recycles>0);console.log('SOLO PASS',JSON.stringify({count,actions,wins,recycles}));
