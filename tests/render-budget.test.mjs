import test from 'node:test';
import assert from 'node:assert/strict';
import {createFrameGate,canvasDpr,appendBounded} from '../sdk/core/render-budget.js';
test('120 and 144 Hz display draw budgets remain at most about 60 Hz',()=>{for(const hz of [60,90,120,144,240]){const gate=createFrameGate();let draws=0;for(let i=0;i<hz;i++)draws+=Number(gate(i*1000/hz));assert.ok(draws>=59&&draws<=61,hz+': '+draws)}});
test('missed frames never create a backlog',()=>{const gate=createFrameGate();assert.equal(gate(0),true);assert.equal(gate(1),false);assert.equal(gate(5000),true);assert.equal(gate(5001),false);assert.equal(gate(0),true)});
test('pixel ceilings preserve normal low-DPR screens',()=>{assert.equal(canvasDpr(390,844,1,true),1);assert.equal(canvasDpr(412,915,3,true),1.5);for(const coarse of [false,true]){const d=canvasDpr(2560,1440,3,coarse);assert.ok(2560*1440*d*d<=(coarse?2000000:4000000)+1)}});
test('particle cap preserves newest order without unbounded accumulation',()=>{const a=[1,2,3];appendBounded(a,[4,5],4);assert.deepEqual(a,[2,3,4,5]);appendBounded(a,[6,7,8,9,10],4);assert.deepEqual(a,[7,8,9,10])});
