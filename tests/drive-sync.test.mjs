import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {hashBlob} from '../platform/core/drive-hash.js';
import {mergeDataSnapshots,syncData,syncAssets} from '../platform/core/drive-sync.js';
import {createMemoryStorage} from '../sdk/core/storage.js';
import * as league from '../platform/core/super-league.js';
import {SCHEMA} from '../sdk/core/schema.js';
const record=id=>({v:SCHEMA.record,id,at:'2026-12-17T00:00:00Z',gameId:'azul',gameVersion:'1',players:[{seat:0,human:true,characterId:null,rank:1}]});
const backup=records=>({format:'boardarchive-backup',schemaVersion:SCHEMA.backup,appVersion:'1',exportedAt:'2026-12-17T00:00:00Z',data:{records,portraits:{},campaigns:{},settings:{},superLeague:[]}});
function drive(){
 let n=0;const rows=new Map();let fail=false;const retired=[];
 return {rows,retired,fail:v=>fail=v,list:async kind=>[...rows.values()].filter(x=>x.kind===kind).map(x=>x.file),read:async f=>rows.get(f.id).blob,
 put:async(kind,blob,signature)=>{if(fail)throw Error('failed upload');const id='file-'+(++n),file={id,size:blob.size,version:String(n),sha256Checksum:await hashBlob(blob),appProperties:{baSignature:signature}};rows.set(id,{kind,file,blob});return file;},
 retire:async(kind,f)=>{retired.push(f.id);return rows.delete(f.id);}};
}
test('stream SHA256 equals node crypto',async()=>{
 for(const n of [0,1,55,56,63,64,65,1024*1024+13]){const bytes=Buffer.alloc(n,0x61);assert.equal(await hashBlob(new Blob([bytes])),createHash('sha256').update(bytes).digest('hex'));}
});
test('union deduplicates and rejects divergent records',async()=>{
 const a=record('record-0001'),b=record('record-0002');
 const out=await mergeDataSnapshots([backup([a]),backup([a,b])],league);assert.equal(out.data.records.length,2);
 await assert.rejects(mergeDataSnapshots([backup([a]),backup([{...a,summary:'changed'}])],league),/충돌/);
});
test('two devices union; failed upload preserves old snapshot',async()=>{
 const a=createMemoryStorage(),b=createMemoryStorage(),d=drive();
 await a.put('records','record-0001',record('record-0001'));await b.put('records','record-0002',record('record-0002'));
 await syncData(a,d,{accountId:'same'});assert.equal((await d.list('data')).length,1);
 d.fail(true);await assert.rejects(syncData(b,d,{accountId:'same'}));assert.equal(d.retired.length,0);
 d.fail(false);await syncData(b,d,{accountId:'same'});await syncData(a,d,{accountId:'same'});
 assert.equal((await a.keys('records')).length,2);assert.equal((await b.keys('records')).length,2);assert.equal((await d.list('data')).length,1);
});
test('image sync streaming install and unchanged skip',async()=>{
 const a=createMemoryStorage(),b=createMemoryStorage(),d=drive(),img={dataUrl:'data:image/png;base64,YQ==',updatedAt:'2026-12-17T00:00:00Z'};
 await a.put('portraits','art:azul:card:01',img);await b.put('portraits','art:azul:card:02',img);
 await syncAssets(a,d,{accountId:'same'});await syncAssets(b,d,{accountId:'same'});await syncAssets(a,d,{accountId:'same'});
 assert.equal((await a.keys('portraits')).length,2);assert.equal((await b.keys('portraits')).length,2);assert.equal((await d.list('assets')).length,1);
 assert.equal((await syncAssets(a,d,{accountId:'same'})).skipped,true);
});
test('campaign deletion tombstone stops synced save resurrection',async()=>{
 const a=createMemoryStorage(),b=createMemoryStorage(),d=drive(),save={gameId:'azul',slot:'auto',gameVersion:'1',saveSchema:1,updatedAt:'2026-12-17T00:00:00Z',data:{state:{turn:1}}};
 await a.put('campaigns','azul:auto',save);await syncData(a,d,{accountId:'same'});await syncData(b,d,{accountId:'same'});await a.del('campaigns','azul:auto');await syncData(a,d,{accountId:'same'});await syncData(b,d,{accountId:'same'});assert.equal(await b.get('campaigns','azul:auto'),undefined);
});

test('separate concurrent snapshots are both retained until next merge',async()=>{
 const a=createMemoryStorage(),b=createMemoryStorage(),d=drive();
 await a.put('records','record-0001',record('record-0001'));await b.put('records','record-0002',record('record-0002'));
 const gate=[];let initial=0;const list=d.list;
 d.list=async kind=>{const rows=await list(kind);if(kind==='data'&&initial++<2)await new Promise(resolve=>{gate.push(resolve);if(gate.length===2)gate.forEach(fn=>fn());});return rows;};
 await Promise.all([syncData(a,d,{accountId:'same'}),syncData(b,d,{accountId:'same'})]);
 assert.equal((await d.list('data')).length,2);assert.equal(d.retired.length,0);
 await syncData(a,d,{accountId:'same'});assert.equal((await d.list('data')).length,1);assert.equal((await a.keys('records')).length,2);
});
test('same campaign can advance sequentially, divergent saves stop without deletion',async()=>{
 const a=createMemoryStorage(),b=createMemoryStorage(),d=drive(),save={gameId:'azul',slot:'auto',gameVersion:'1',saveSchema:1,updatedAt:'2026-12-17T00:00:00Z',data:{state:{turn:1}}};
 await a.put('campaigns','azul:auto',save);await syncData(a,d,{accountId:'same'});await syncData(b,d,{accountId:'same'});
 const next={...save,updatedAt:'2026-12-17T00:01:00Z',data:{state:{turn:2}}};
 await a.put('campaigns','azul:auto',next);await syncData(a,d,{accountId:'same'});await syncData(b,d,{accountId:'same'});
 assert.deepEqual(await b.get('campaigns','azul:auto'),next);
 const a3={...next,updatedAt:'2026-12-17T00:02:00Z',data:{state:{turn:3}}},b3={...next,updatedAt:'2026-12-17T00:03:00Z',data:{state:{turn:99}}};
 await a.put('campaigns','azul:auto',a3);await b.put('campaigns','azul:auto',b3);await syncData(a,d,{accountId:'same'});
 const before=d.retired.length;await assert.rejects(syncData(b,d,{accountId:'same'}),/충돌/);assert.equal(d.retired.length,before);assert.deepEqual(await b.get('campaigns','azul:auto'),b3);
});

test('legacy art dates survive upload and restore; numeric dates compare with ISO',async()=>{
 const a=createMemoryStorage(),b=createMemoryStorage(),d=drive(),slot='art:regicide-inferno:back:01';
 const img={dataUrl:'data:image/png;base64,YQ==',updatedAt:'legacy-import'};
 const num={dataUrl:'data:image/png;base64,Yg==',updatedAt:1765929600000};
 const newer={dataUrl:'data:image/png;base64,Yw==',updatedAt:'2026-12-17T00:00:00Z'};
 await a.put('portraits',slot,img);await a.put('portraits','art:azul:card:01',num);
 await b.put('portraits','art:azul:card:01',newer);
 await syncAssets(a,d,{accountId:'same'});await syncAssets(b,d,{accountId:'same'});await syncAssets(a,d,{accountId:'same'});
 assert.deepEqual(await b.get('portraits',slot),img);
 assert.deepEqual(await a.get('portraits','art:azul:card:01'),newer);
 assert.equal((await d.list('assets')).length,1);
});
