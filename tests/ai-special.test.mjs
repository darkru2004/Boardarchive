import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {measureSpecial,bohnanzaQa} from '../tools/ai-special.mjs';
import {buildPlayers} from '../sdk/core/runner.js';
import {parseCharacters} from '../sdk/core/characters.js';
const raw=JSON.parse(readFileSync(new URL('../sdk/data/characters.json',import.meta.url),'utf8'));
const chars=parseCharacters(raw).characters.filter(c=>c.status!=='retired');
const role={id:'embalming-girl',version:'test',players:{min:3,max:6}};
function outcome(winners){
 return {steps:1,result:{ranking:[0,1,2].map(seat=>({seat,rank:winners.includes(seat)?1:2,score:0})),detail:{roles:['alien','criminal','home'],winners}}};
}
const empty=measureSpecial(role,chars,()=>outcome([]),{count:3,blocks:1,seed:1});
assert.equal(empty.noWinner,chars.length);assert.equal(empty.completed,chars.length);assert.equal(empty.observedSeatWinRate,0);
assert.ok(Object.values(empty.perCharacter).every(c=>c.wins===0&&c.played===3&&!('rankPercentile' in c)));
const joint=measureSpecial(role,chars,()=>outcome([0,1]),{count:3,blocks:1,seed:1});
assert.equal(joint.multipleWinners,chars.length);assert.equal(joint.observedSeatWinRate,2/3);
assert.ok(Object.values(joint.perCharacter).every(c=>c.wins===2&&c.played===3&&c.roles.alien.wins===1&&c.roles.home.wins===0));
const invalid=measureSpecial(role,chars,()=>outcome([0,0]),{count:3,blocks:1,seed:1});
assert.equal(invalid.completed,0);assert.equal(invalid.failures.length,chars.length);
assert.throws(()=>bohnanzaQa('missing engine'));
const run=bohnanzaQa(readFileSync(new URL('../games/bohnanza/bohnanza.js',import.meta.url),'utf8'));
const players=buildPlayers(chars.slice(0,3).map((c,seat)=>({seat,human:false,characterId:c.id})),chars,'bohnanza');
const a=run(players,20261205,chars),b=run(players,20261205,chars);
assert.deepEqual(a,b);assert.equal(a.result.ranking.length,3);assert.equal(a.result.ranking[0].rank,1);
assert.throws(()=>run(players,20261205,chars,1));
console.log('Special QA: no winner, joint wins, role breakdown, invalid result, native replay and step limit passed');
