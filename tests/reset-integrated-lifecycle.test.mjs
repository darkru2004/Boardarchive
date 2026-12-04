import test from 'node:test';
import assert from 'node:assert/strict';
import {modal} from '../src/ui.js';
import {createSoundScopeCache} from '../core/sounds.js';
test('modal close callback runs only once',()=>{const old=globalThis.document;const el=()=>({nodeType:1,append(){},addEventListener(){},setAttribute(){},remove(){}});globalThis.document={body:el(),createElement:el,createTextNode:el};try{let calls=0;const m=modal('test',{onClose:()=>calls++});m.close();m.close();assert.equal(calls,1)}finally{globalThis.document=old}});
test('clearing decoded sound cache invalidates in-flight load',async()=>{const c=createSoundScopeCache(3);await c.load('all',()=>1);let release;const p=c.load('uno',()=>new Promise(r=>release=r));await Promise.resolve();c.clear();release(2);assert.equal(await p,null);assert.equal(c.entries.size,0);assert.equal(await c.load('uno',()=>3),3)});
