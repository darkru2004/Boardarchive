// Independent normalized topology inventory derived from public tile facts.
// Reference: https://github.com/yksen/Carcassonne/blob/main/tileSets.py
// Reference blob SHA: e188c9bcb67d509243dfcdc85dd72da9825c7cb1
// Official C3.1 inventory / garden designation: https://cundco.de/media/26/95/90/1773929268/CC_BigBox_3.1_rule.pdf?ts=1773929331#page=22
import assert from 'node:assert/strict';
import {TILES,BASE_IDS,GARDEN_IDS,rotated,validateTiles} from './tiles.mjs';
const expected={
  "0/1||4567|0|0": 2,
  "0/2||2367|0|0": 3,
  "0123|||1|0": 1,
  "012|3|6/7|0|0": 1,
  "012|3|6/7|1|0": 2,
  "012||67|0|0": 3,
  "012||67|1|0": 1,
  "01|23|47/56|0|0": 3,
  "01|23|47/56|1|0": 2,
  "01||4567|0|0": 3,
  "01||4567|1|0": 2,
  "02||23/67|0|0": 1,
  "02||23/67|1|0": 2,
  "0|1/2/3|27/34/56|0|0": 3,
  "0|12|2567/34|0|0": 3,
  "0|13|27/3456|0|0": 4,
  "0|23|2347/56|0|0": 3,
  "0||234567|0|0": 5,
  "|0/1/2/3|07/12/34/56|0|0": 1,
  "|0/1/2|0567/12/34|0|0": 4,
  "|01|034567/12|0|0": 9,
  "|02|0567/1234|0|0": 8,
  "|0|01234567|0|1": 2,
  "||01234567|0|1": 4
};
function signature(t){return ['city','road','field'].map(type=>t.groups.filter(g=>g.type===type).map(g=>g.ports.slice().sort((a,b)=>a-b).join('')).sort().join('/')).join('|')+'|'+t.groups.reduce((n,g)=>n+(g.shield||0),0)+'|'+Number(t.groups.some(g=>g.type==='monastery'));}
const actual={};assert.equal(validateTiles(),72);assert.equal(BASE_IDS.length,24);
const officialCounts=[2,4,1,4,5,2,1,3,2,3,3,3,2,3,2,3,1,3,2,1,8,9,4,1];
for(const [i,id] of BASE_IDS.entries()){
 const t=TILES[id];assert.equal(t.count,officialCounts[i],id);
 const key=[0,1,2,3].map(r=>signature(rotated(id,r))).sort()[0];actual[key]=(actual[key]||0)+t.count;
 for(let r=0;r<4;r++){
  const v=rotated(id,r);
  for(const [i,g] of v.groups.entries()){
   assert.equal(new Set(g.ports).size,g.ports.length,id);
   if(g.type==='field'){
    // City contact checked independently by walking physical edge endpoints.
    const touching=[];for(const [j,c] of v.groups.entries())if(c.type==='city'&&c.ports.some(d=>g.ports.includes((d*2+7)%8)||g.ports.includes((d*2+2)%8)))touching.push(j);
    assert.deepEqual(g.cities,touching,id+' field '+i);
   }
  }
 }
}
assert.deepEqual(actual,expected);assert.deepEqual(GARDEN_IDS,['E','H','I','M','N','R','U','V']);
for(const id of GARDEN_IDS){const variant=TILES[id+'-g'];assert.equal(variant.count,0);assert.deepEqual(variant.edges,TILES[id].edges);assert.deepEqual(variant.groups.slice(0,-1),TILES[id].groups);assert.equal(variant.groups.at(-1).type,'garden');}
console.log(JSON.stringify({baseTypes:24,baseTiles:72,rotationComparisons:96,gardens:8,topologyMismatches:0}));
