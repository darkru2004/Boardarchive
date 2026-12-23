import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {aptitudeRows} from '../platform/core/aptitude.js';
import {getAptitude,aptitudePanel} from '../platform/src/aptitudeview.js';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const snapshot=read('platform/data/aptitude.json'),catalog=read('games/index.json').games,roster=read('sdk/data/characters.json');
const expected=catalog.filter(g=>!g.retired&&g.mode!=='coop'&&g.players.max>1).length;
for(const c of roster.characters.filter(c=>c.status!=='retired')){
 const rows=aptitudeRows(snapshot,catalog,c.id,roster.dataVersion),ready=rows.filter(x=>x.status==='measured');
 assert.equal(rows.length,expected);
 assert.ok(ready.every((r,i)=>i===0||ready[i-1].metric.score>=r.metric.score));
 assert.ok(rows.filter(x=>x.status!=='measured').every(x=>x.metric===null));
}
const char=roster.characters[0].id;
assert.ok(aptitudeRows(null,catalog,char,roster.dataVersion).every(x=>x.status==='pending'));
assert.ok(aptitudeRows(snapshot,catalog,char,roster.dataVersion+1).every(x=>x.status!=='measured'));
const changed=catalog.map(g=>({...g,version:'test-version-changed'}));
assert.ok(aptitudeRows(snapshot,changed,char,roster.dataVersion).every(x=>x.status!=='measured'));
const fake={};let calls=0;
const fetcher=async()=>{calls++;return {ok:true,json:async()=>snapshot};};
await Promise.all([getAptitude(fake,fetcher),getAptitude(fake,fetcher)]);
await getAptitude(fake,fetcher);assert.equal(calls,1);
const retry={};
assert.equal(await getAptitude(retry,async()=>{throw Error('offline');}),null);
assert.equal(await getAptitude(retry,fetcher),snapshot);
// Minimal DOM mock: production h() should render actual text nodes, not HTML.
const previous=globalThis.document;
const node=tag=>({nodeType:1,tag,style:{},children:[],attributes:{},setAttribute(k,v){this.attributes[k]=String(v);},append(...xs){this.children.push(...xs);}});
try{
 globalThis.document={createElement:node,createTextNode:t=>({nodeType:3,textContent:String(t)})};
 const panel=aptitudePanel({games:catalog,charactersVersion:roster.dataVersion},char,snapshot);
 assert.equal(panel.tag,'section');assert.equal(panel.className,'paper dex-aptitude');
 const walk=n=>[n,...(n.children||[]).flatMap(walk)];
 assert.equal(walk(panel).filter(n=>n.attributes?.role==='meter').length,aptitudeRows(snapshot,catalog,char,roster.dataVersion).filter(r=>r.status==='measured').length);
 assert.equal(walk(aptitudePanel({games:catalog,charactersVersion:roster.dataVersion},char,null)).filter(n=>n.attributes?.role==='meter').length,0);
}finally{globalThis.document=previous;}
console.log('Aptitude: roster coverage, sorting, stale guards, fetch cache/retry, and DOM mock passed.');
