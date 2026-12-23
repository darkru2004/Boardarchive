import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const scope='https://example.test/Boardarchive/';
const url=f=>new URL(f,scope).href;
const files=['./',...Array.from({length:38},(_,i)=>'games/'+i+'.js'),'platform/src/app.js'];
function fixture({fail=null}={}){
 const events={},done=[],entries=new Map();let active=0,peak=0,skipped=false,offline=false;
 const key=req=>typeof req==='string'?url(req):req.url;
 const cache={
  async add(req){active++;peak=Math.max(peak,active);try{await new Promise(r=>setImmediate(r));if(req.url===fail)throw Error('network');done.push(req.url);entries.set(req.url,new Response('file'))}finally{active--}},
  async put(req,res){entries.set(key(req),res)},
  async keys(){return [...entries.keys()].map(k=>new Request(k))},
  async delete(req){return entries.delete(key(req))},
  async match(req,{ignoreSearch=false}={}){const k=key(req);if(entries.has(k))return entries.get(k);if(ignoreSearch){const u=new URL(k);return [...entries].find(([v])=>new URL(v).pathname===u.pathname&&new URL(v).origin===u.origin)?.[1]}}
 };
 const ctx={self:{registration:{scope},addEventListener:(n,f)=>events[n]=f,skipWaiting:async()=>{skipped=true}},location:new URL(scope),caches:{open:async()=>cache},fetch:async()=>{if(offline)throw Error('offline');return new Response(JSON.stringify({files,build:'test'}))},Request,Response,URL,console,Promise,Array,Math,Number,Set};
 vm.runInNewContext(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),ctx);
 return {entries,done,async install(){let work;events.install({waitUntil:p=>{work=p}});await work},async get(f){let work;events.fetch({request:new Request(url(f)),respondWith:p=>{work=p}});return work},offline(){offline=true},get peak(){return peak},get skipped(){return skipped}};
}
test('install retains manifest and bounds concurrency; prunes only retired scoped static files and probes',async()=>{
 const x=fixture();for(const f of ['games/retired.js','precache.json?t=1','sdk/assets/ui/rc1/panel.webp','sdk/assets/common/backgrounds/wood_walnut.webp','../other/games/x.js','platform/src/app.js?v=3','custom-route'])x.entries.set(url(f),new Response('old'));
 await x.install();
 assert.equal(x.peak,6);assert.equal(x.skipped,true);assert.deepEqual([...x.done].sort(),files.map(url).sort());
 assert(!x.entries.has(url('games/retired.js')));assert(!x.entries.has(url('precache.json?t=1')));
 for(const f of ['sdk/assets/ui/rc1/panel.webp','sdk/assets/common/backgrounds/wood_walnut.webp','../other/games/x.js','platform/src/app.js?v=3','custom-route','precache.json'])assert(x.entries.has(url(f)),f);
});
test('partial installation preserves existing cache and manifest',async()=>{
 const x=fixture({fail:url('games/0.js')});x.entries.set(url('games/retired.js'),new Response('old'));x.entries.set(url('precache.json'),new Response('old manifest'));
 await x.install();assert(x.entries.has(url('games/retired.js')));assert.equal(await x.entries.get(url('precache.json')).text(),'old manifest');
});
test('repeated update checks retain one manifest cache key and offline fallback',async()=>{
 const x=fixture();await x.install();
 for(let i=0;i<30;i++)assert.equal((await (await x.get('precache.json?t='+i)).json()).build,'test');
 assert.deepEqual([...x.entries.keys()].filter(k=>new URL(k).pathname.endsWith('/precache.json')),[url('precache.json')]);
 x.offline();assert.equal((await (await x.get('precache.json?t=offline')).json()).build,'test');
});

test('shared texture is cached on demand, retained across installation and usable offline',async()=>{
 const x=fixture(),path='sdk/assets/common/backgrounds/wood_walnut.webp';await x.install();assert(!x.entries.has(url(path)));await x.get(path);assert(x.entries.has(url(path)));await x.install();assert(x.entries.has(url(path)));x.offline();assert((await x.get(path)).ok);
});
