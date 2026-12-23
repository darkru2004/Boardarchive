import test from 'node:test';
import assert from 'node:assert/strict';
import {indexedArt,registeredArtNumber,requestedArtSlot,coverSource} from '../sdk/core/art-slot.js';
import {artList,artSlots} from '../sdk/src/art.js';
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

test('explicit numbered uploads do not silently fill unrelated holes',()=>{
 const g={id:'card-r',max:18};
 assert.equal(requestedArtSlot(g,'card-r-03.png'),3);
 assert.equal(requestedArtSlot(g,'card-r_03-v2.webp'),3);
 assert.equal(requestedArtSlot(g,'card-r-99.png'),null);
 assert.equal(requestedArtSlot(g,'card-r-00.png'),null);
 assert.equal(requestedArtSlot(g,'card-r.png'),undefined);
 assert.equal(requestedArtSlot(g,'03.png'),3);
 assert.equal(registeredArtNumber('art:t:card-r:100','art:t:card-r:',104),100);
 assert.equal(registeredArtNumber('art:t:card-r:1e2','art:t:card-r:',104),null);
});
test('explicit gallery cover wins, registered art cover is fallback, orphan art never used',()=>{
 const entry={id:'a',art:{groups:[{id:'cover',max:1}]}};
 const map=new Map([['art:a:cover:01',Symbol('cold')]]);
 assert.equal(coverSource(entry,map),'slot');
 map.set('game:a',a);assert.equal(coverSource(entry,map),'title');
 map.delete('game:a');assert.equal(coverSource({id:'a'},map),'none');
});

test('single-slot art rejects explicit out-of-range numbers but accepts unnumbered replacement',()=>{
 const g={id:'frame',max:1};assert.equal(requestedArtSlot(g,'frame.png'),1);assert.equal(requestedArtSlot(g,'frame-01.png'),1);assert.equal(requestedArtSlot(g,'frame-02.png'),null);assert.equal(requestedArtSlot(g,'frame-00.png'),null);assert.equal(requestedArtSlot(g,'unrelated.png'),1);
 assert.equal(requestedArtSlot({id:'num-0',max:1},'num-0.png'),1);
});
