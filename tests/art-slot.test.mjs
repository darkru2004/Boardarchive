import test from 'node:test';
import assert from 'node:assert/strict';
import {indexedArt} from '../core/art-slot.js';
import {artList,artSlots} from '../src/art.js';
const a='data:image/png;base64,AAAA', c='data:image/png;base64,CCCC';
test('indexed art keeps a missing middle slot and never falls back to compact art',()=>{
 const app={portraits:new Map([['art:test:tile:01',a],['art:test:tile:03',c]])};
 const ctx={artAt:g=>artSlots(app,'test',g),art:g=>artList(app,'test',g)};
 assert.deepEqual(ctx.art('tile'),[a,c]);
 assert.deepEqual(indexedArt(ctx,'tile',3),[a,null,c]);
 assert.deepEqual(indexedArt({...ctx,artAt:()=>[]},'tile',3),[]);
});
test('legacy compact lists are allowed only when the full indexed group is supplied',()=>{
 assert.deepEqual(indexedArt({art:()=>[a,c]},'tile',3),[]);
 assert.deepEqual(indexedArt({art:()=>[a,a,c]},'tile',3),[a,a,c]);
 assert.deepEqual(indexedArt({art:()=>[c]},'bg',1),[c]);
 assert.deepEqual(indexedArt({},'tile',3),[]);
 assert.deepEqual(indexedArt({artAt:()=>{throw Error('missing')}},'tile',3),[]);
});
test('sparse arrays, cold/non-image sentinels and excess entries cannot displace slots',()=>{
 const sparse=[];sparse[2]=c;sparse[3]=a;
 assert.deepEqual(indexedArt({artAt:()=>sparse},'tile',3),[null,null,c]);
 assert.deepEqual(indexedArt({artAt:()=>[false,{},c]},'tile',3),[null,null,c]);
 assert.deepEqual(indexedArt({artAt:()=>[a]},'tile',0),[]);
});
