import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { hostReconnect,joinReconnect,reconnectSecret } from '../src/netroom.js';
const win={crypto:webcrypto},entry={id:'uno'},token=reconnectSecret(win),seen=new Set(),ctl=new AbortController();
const topics=new Map(),waiters=new Map(),offers=new Map();
const relayFactory=(win,spec)=>({
 async post(room,type,text){const key=spec.topic+room+type;const q=topics.get(key)||[];q.push(text);topics.set(key,q);for(const w of waiters.get(key)||[])w();},
 wait(room,type,ms,signal,opts){const key=spec.topic+room+type;return new Promise((resolve,reject)=>{
  const test=()=>{const value=(topics.get(key)||[]).find(t=>!opts.accept||opts.accept(t));if(value){cleanup();resolve(value);}};
  const abort=()=>{cleanup();reject(Error('cancel'));};
  const cleanup=()=>{waiters.get(key)?.delete(test);signal?.removeEventListener('abort',abort);};
  if(signal?.aborted)return abort();if(!waiters.has(key))waiters.set(key,new Set());waiters.get(key).add(test);signal?.addEventListener('abort',abort,{once:true});test();
 });}
});
const link={ready:true,close(){}};
const pause=async()=>{for(let i=0;i<100;i++)await Promise.resolve()};
const connect=async args=>{offers.set(args.relaySpec.topic,args.relaySpec.key);return {link};};
const join=async args=>{return {topic:args.relaySpec.topic,key:args.relaySpec.key};};
async function round(){
 let restored=0;const host=hostReconnect({win,entry,token,signal:ctl.signal,seen,relayFactory,connect,onLink:(l,k)=>{assert.equal(l,link);assert.equal(k,token);restored++;return true;}});
 const result=await joinReconnect({win,entry,token,signal:ctl.signal,relayFactory,join});
 await host;assert.equal(restored,1);assert.equal(offers.get(result.topic),result.key);assert.ok(!result.topic.includes(token));return result;
}
const first=await round(),second=await round();
assert.ok(first.topic!==second.topic);assert.ok(first.key!==second.key);assert.equal(seen.size,2);
const wrong=await joinReconnect({win,entry,token:reconnectSecret(win),signal:ctl.signal,relayFactory,join});
assert.ok(!offers.has(wrong.topic));
const idle=hostReconnect({win,entry,token,signal:ctl.signal,seen,relayFactory,connect,onLink:()=>{throw Error('stale request reused')}});
await pause();ctl.abort();await idle;assert.equal(seen.size,2);
console.log('reconnect private signaling PASS');
