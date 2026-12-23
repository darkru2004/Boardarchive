import test from 'node:test';
import assert from 'node:assert/strict';
import {createMemoryStorage} from '../sdk/core/storage.js';
import {listScope,listAll,migrateBgm} from '../sdk/core/sounds.js';
test('sound reads only requested scope and excludes BGM for effect decoding',async()=>{
 const st=createMemoryStorage(),blob=new Blob(['fixture']);
 for(const key of ['snd:all:ui.tap','snd:all:bgm.main','snd:uno:card.draw','snd:splendor:card.draw','other'])await st.put('settings',key,{files:[{blob}]});
 const get=st.getMany,reads=[];
 st.getMany=async(s,ks)=>{reads.push([...ks]);return get(s,ks)};
 st.all=async()=>{throw Error('whole settings cloned')};
 assert.deepEqual([...(await listScope(st,'all',s=>!s.startsWith('bgm.'))).keys()],['ui.tap']);
 assert.deepEqual(reads[0],['snd:all:ui.tap']);
 assert.deepEqual([...(await listScope(st,'uno')).keys()],['card.draw']);
 assert.deepEqual(reads[1],['snd:uno:card.draw']);
 assert.equal((await listAll(st)).length,4);
 assert.equal(await migrateBgm(st),0);
 assert.deepEqual(reads.at(-1),[]);
});
