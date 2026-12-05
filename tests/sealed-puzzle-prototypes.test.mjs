import test from 'node:test';import assert from 'node:assert/strict';
import {CATALOG,initialPuzzle,reference,check,restorePuzzle,act,mapConnected} from '../games/sealed-puzzle/puzzles.js';
import {move} from '../games/sealed-puzzle/transforms.js';
for(const p of CATALOG)test(p.id+' reference, initial rejection, wrong input, save roundtrip',()=>{const {s,answer}=reference(p);assert.equal(check(p,initialPuzzle(p),answer).ok,false);assert.equal(check(p,s,answer).ok,true);if(p.answer)assert.equal(check(p,s,'000').ok,false);assert.deepEqual(restorePuzzle(p,JSON.parse(JSON.stringify(s))),s);});
test('overlay alignment and order both matter',()=>{const p=CATALOG[0],{s,answer}=reference(p);assert(!check(p,move(s,'b',650,600),answer).ok);assert(!check(p,act(p,s,'b','lower'),answer).ok);});
test('map disconnection rejects despite correct orientations',()=>{const p=CATALOG[3],{s}=reference(p);assert(mapConnected(s));assert(!mapConnected(move(s,'b',800,300)));});
test('locked transforms cannot alter puzzle stock',()=>{for(const p of CATALOG){const s=initialPuzzle(p);assert.equal(act(p,s,s.cards[0].id,'mode'),s);}});
