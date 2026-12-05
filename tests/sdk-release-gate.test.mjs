import test from 'node:test';
import assert from 'node:assert/strict';
import {newActiveEntries,registryErrors} from '../tools/sdk-intake.mjs';
import {readFileSync} from 'node:fs';
const games=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url))).games;
test('current registry valid and no stale candidate intake',()=>{
 assert.deepEqual(registryErrors(games),[]);
 assert.deepEqual(newActiveEntries(games,games),[]);
});
test('new active and reactivated games require intake',()=>{
 const old=[{id:'a'},{id:'b',retired:true},{id:'c',test:true}];
 const next=[{id:'a'},{id:'b'},{id:'c'},{id:'d'},{id:'e',retired:true},{id:'f',test:true}];
 assert.deepEqual(newActiveEntries(old,next).map(g=>g.id),['b','c','d']);
});
test('duplicate ID, unsafe entry, absent compat and theme fail',()=>{
 const g={id:'brand-new-game-fixture',file:'../bad.js',compatVersion:0};
 const errors=registryErrors([g,g]);
 assert.ok(errors.some(e=>e.includes('duplicate')));
 assert.ok(errors.some(e=>e.includes('invalid entry file')));
 assert.ok(errors.some(e=>e.includes('invalid compatVersion')));
 assert.ok(errors.some(e=>e.includes('recommended theme')));
});
