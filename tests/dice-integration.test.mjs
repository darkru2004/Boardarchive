import assert from 'node:assert/strict';
import {DiceWorld,topFace} from '../sdk/core/dice.js';
import {qwixxSpecs,flashSpecs,boardDieSvg,presentationSeed} from '../sdk/src/dice-presenter.js';
let count=0;
for(let seed=0;seed<100;seed++){let specs=qwixxSpecs([1,2,3,4,5,6].map(v=>(v+seed)%6+1),seed%16);assert.equal(specs.length,6-(seed%16).toString(2).replace(/0/g,'').length);let w=new DiceWorld(specs,{seed,width:8.2,height:4.6});while(!w.done)w.step();for(const d of w.dice){assert.equal(topFace(d),d.target);count++}}
for(let a=1;a<=6;a++)for(let b=1;b<=8;b++){let w=new DiceWorld(flashSpecs([a,b]),{seed:a*10+b,width:6,height:4});while(!w.done)w.step();for(const d of w.dice){assert.equal(topFace(d),d.target);count++}}
for(const n of [-1,0,1,3,6,10,15])assert(boardDieSvg(n,'#a94e45').includes('>'+n+'</text>'));
assert.equal(presentationSeed('same'),presentationSeed('same'));console.log({count});
