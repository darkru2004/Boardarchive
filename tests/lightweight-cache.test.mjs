import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
test('install caches every manifest entry with at most six concurrent requests',async()=>{
 const files=['./',...Array.from({length:38},(_,i)=>'games/'+i+'.js'),'src/app.js'];
 const events={},done=[];let active=0,peak=0,skipped=false;
 const cache={async add(req){active++;peak=Math.max(peak,active);await new Promise(r=>setImmediate(r));done.push(req.url);active--}};
 const ctx={self:{addEventListener:(n,f)=>events[n]=f,skipWaiting:async()=>{skipped=true}},caches:{open:async()=>cache},fetch:async()=>({json:async()=>({files})}),Request:class{constructor(url){this.url=url}},Promise,Array,Math,Number};
 vm.runInNewContext(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),ctx);
 let work;events.install({waitUntil:p=>{work=p}});await work;
 assert.equal(peak,6);assert.equal(skipped,true);
 assert.deepEqual([...done].sort(),[...files].sort());
});
