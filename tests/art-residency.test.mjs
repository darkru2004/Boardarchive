import test from 'node:test';
import assert from 'node:assert/strict';
import {createMemoryStorage} from '../sdk/core/storage.js';
import {COLD_ART,loadPortraitIndex,loadGameArt,releaseGameArt,artResidency} from '../sdk/core/art-residency.js';
import {artSlots,artList} from '../sdk/src/art.js';
import {assetInventory} from '../sdk/core/presentation-options.js';
const png='data:image/png;base64,AAAA';
async function setup(){
 const storage=createMemoryStorage(),app={storage,portraits:new Map()};
 for(const k of ['game:uno','art:uno:cards:01','art:uno:cards:03','art:splendor:cards:01'])await storage.put('portraits',k,{dataUrl:png});
 return app;
}
test('key-only boot preserves all stored IDs, counts cold slots, loads one game and releases without touching storage',async()=>{
 const app=await setup(),reads=[],get=app.storage.getMany;
 app.storage.getMany=async(s,ks)=>{reads.push([...ks]);return get(s,ks)};
 const before=await app.storage.all('portraits');
 await loadPortraitIndex(app);
 assert.deepEqual(reads,[['game:uno']]);assert.equal(app.portraits.size,4);
 assert.equal(app.portraits.get('art:uno:cards:01'),COLD_ART);
 assert.equal(artResidency(app).resident,0);
 assert.deepEqual(assetInventory([{id:'uno',art:{groups:[{id:'cards',max:3}]}}],app.portraits),[{id:'uno',cover:true,coverSource:'title',groups:1,filled:1,complete:0,partial:1,slots:3,images:2}]);
 assert.equal(await loadGameArt(app,'uno'),true);
 assert.deepEqual(reads[1],['art:uno:cards:01','art:uno:cards:03']);
 assert.deepEqual(artSlots(app,'uno','cards'),[png,null,png]);
 assert.deepEqual(artList(app,'uno','cards'),[png,png]);
 assert.equal(artResidency(app).resident,2);
 await loadGameArt(app,'splendor');assert.equal(app.portraits.get('art:uno:cards:01'),COLD_ART);
 assert.equal(artResidency(app).resident,1);
 releaseGameArt(app);assert.equal(artResidency(app).resident,0);
 assert.deepEqual(await app.storage.all('portraits'),before);
});
test('late load cannot repopulate assets after leaving route',async()=>{
 const app=await setup();await loadPortraitIndex(app);
 const get=app.storage.getMany;let resume;
 app.storage.getMany=async(s,ks)=>{await new Promise(r=>resume=r);return get(s,ks)};
 const task=loadGameArt(app,'uno');releaseGameArt(app);resume();
 assert.equal(await task,false);assert.equal(artResidency(app).resident,0);
});
test('selected key read handles missing values and empty selections without writes',async()=>{
 const app=await setup();
 assert.deepEqual(await app.storage.getMany('portraits',[]),[]);
 assert.deepEqual(await app.storage.getMany('portraits',['missing','game:uno']),[{key:'missing',value:undefined},{key:'game:uno',value:{dataUrl:png}}]);
});
