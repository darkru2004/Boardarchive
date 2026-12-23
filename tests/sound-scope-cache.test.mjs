import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoundScopeCache} from '../sdk/core/sounds.js';
test('decoded common scope pinned and game scopes evicted LRU',async()=>{const c=createSoundScopeCache(3);for(const k of ['all','a','b','c'])await c.load(k,()=>k);await c.load('a',()=>{throw Error('cache miss')});await c.load('d',()=>4);assert.deepEqual([...c.entries.keys()],['all','c','a','d'])});
test('parallel requests share one decode',async()=>{const c=createSoundScopeCache();let calls=0;const fn=async()=>++calls;const a=c.load('a',fn),b=c.load('a',fn);assert.equal(a,b);assert.deepEqual(await Promise.all([a,b]),[1,1]);assert.equal(calls,1)});
test('forget invalidates an in-flight decode before replacement',async()=>{const c=createSoundScopeCache();let release;const a=c.load('a',()=>new Promise(r=>release=r));await Promise.resolve();c.forget('a');const b=c.load('a',()=>2);release(1);assert.equal(await a,null);assert.equal(await b,2);assert.equal(c.entries.get('a'),2)});
test('failed decode does not poison retry',async()=>{const c=createSoundScopeCache();await assert.rejects(c.load('a',()=>{throw Error('decode')}),/decode/);assert.equal(await c.load('a',()=>3),3)});
