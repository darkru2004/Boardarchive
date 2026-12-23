import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import mod,{C,makiScore,puddingScore,botChoose} from '../games/sushigo/sushigo.js';
import {makeRng} from '../sdk/core/rng.js';
import {contractCheck} from '../sdk/core/runner.js';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const entry=read('../games/index.json').games.find(g=>g.id===mod.meta.id);
const chars=read('../sdk/data/characters.json').characters;
assert.deepEqual(makiScore([5,5,2]),[3,3,0]);
assert.deepEqual(makiScore([5,2,2]),[6,1,1]);
assert.deepEqual(puddingScore([3,0]),[6,0]);
assert.deepEqual(puddingScore([3,0,0,1]),[6,-3,-3,0]);
assert.deepEqual(puddingScore([2,2,2]),[0,0,0]);
const traits={skill:8,risk:5,aggression:5,patience:5,targetMode:'none'};
function check(s){const cards=[...s.deck,...s.discard,...s.hands.flat(),...s.plates.flatMap(p=>p.cards.filter(k=>k!=='pudding')),...Array(s.plates.reduce((a,p)=>a+p.pudding,0)).fill('pudding')];assert.equal(cards.length,108);for(const k of Object.keys(C))assert.equal(cards.filter(x=>x===k).length,C[k].n);}
for(let n=2;n<=5;n++){const rng=makeRng(19+n),s=mod.newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng});let altered=JSON.parse(JSON.stringify(s));altered.hands[1]=altered.hands[1].map(()=> 'squid');altered.deck.reverse();altered.pending[1]=[2];assert.deepEqual(botChoose(s,traits,makeRng(3),{seat:0}),botChoose(altered,traits,makeRng(3),{seat:0}));while(!mod.isOver(s)){const a=botChoose(s,traits,rng,{seat:mod.currentSeat(s)});assert(mod.legalMoves(s).some(m=>JSON.stringify(m)===JSON.stringify(a.move)));mod.applyMove(s,a.move,rng);check(s);}assert.equal(s.history.length,3);}
const report=contractCheck(mod,entry,chars,{games:Number(process.env.SUSHIGO_GAMES||200),seed:7});
assert(report.ok,report.problems.join(' / '));console.log(JSON.stringify(report,null,2));
