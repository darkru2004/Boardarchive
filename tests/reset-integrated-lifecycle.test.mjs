import test from 'node:test';
import assert from 'node:assert/strict';
import {modal} from '../src/ui.js';
import {createSoundScopeCache} from '../core/sounds.js';
import {buildRecord,saveRecordAndClearCampaign} from '../core/records.js';
import {createMemoryStorage,saveCampaign,loadCampaign} from '../core/storage.js';
test('modal close callback runs only once',()=>{const old=globalThis.document;const el=()=>({nodeType:1,append(){},addEventListener(){},setAttribute(){},remove(){}});globalThis.document={body:el(),createElement:el,createTextNode:el};try{let calls=0;const m=modal('test',{onClose:()=>calls++});m.close();m.close();assert.equal(calls,1)}finally{globalThis.document=old}});
test('clearing decoded sound cache invalidates in-flight load',async()=>{const c=createSoundScopeCache(3);await c.load('all',()=>1);let release;const p=c.load('uno',()=>new Promise(r=>release=r));await Promise.resolve();c.clear();release(2);assert.equal(await p,null);assert.equal(c.entries.size,0);assert.equal(await c.load('uno',()=>3),3)});

const resultFixture=()=>buildRecord({game:{id:'onirim',version:'1.0.0'},seats:[{seat:0,human:true,characterId:null}],result:{coop:{won:true}}});
async function recoveryFixture(){const s=createMemoryStorage();await saveCampaign(s,{gameId:'onirim',slot:'auto',gameVersion:'1.0.0',data:{state:{turn:3}}});return s;}
test('result write failure preserves resume slot',async()=>{const s=await recoveryFixture(),put=s.put;s.put=async(...args)=>{if(args[0]==='records')throw Error('quota');return put(...args)};await assert.rejects(saveRecordAndClearCampaign(s,resultFixture(),'auto'),/quota/);assert.equal((await loadCampaign(s,'onirim','auto')).data.state.turn,3);assert.equal((await s.all('records')).length,0)});
test('successful record write precedes resume deletion',async()=>{const s=await recoveryFixture(),r=resultFixture(),del=s.del;s.del=async(...args)=>{assert.deepEqual(await s.get('records',r.id),r);return del(...args)};assert.equal((await saveRecordAndClearCampaign(s,r,'auto')).cleanupError,null);assert.equal(await loadCampaign(s,'onirim','auto'),undefined);assert.deepEqual(await s.get('records',r.id),r)});
test('cleanup failure does not hide a saved result',async()=>{const s=await recoveryFixture(),r=resultFixture();s.del=async()=>{throw Error('delete failed')};const outcome=await saveRecordAndClearCampaign(s,r,'auto');assert.match(outcome.cleanupError.message,/delete failed/);assert.deepEqual(await s.get('records',r.id),r);assert.ok(await loadCampaign(s,'onirim','auto'))});
