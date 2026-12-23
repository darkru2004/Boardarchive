import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import game from '../games/draftosaurus/draftosaurus.js';
import {makeAssetCtx,importAssets} from '../sdk/core/assets.js';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('archive registration and all 17 asset slots plus cover image',async()=>{
 const entries=read('../games/index.json').games,entry=entries.find(g=>g.id===game.meta.id);
 assert.equal(entry.version,game.meta.version);assert.equal(entry.compatVersion,1);assert.equal(entry.art.groups.length,17);
 const ctx=makeAssetCtx(entries,read('../sdk/core/sounds.json')),writes=[];
 const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jHioAAAAASUVORK5CYII=';
 const art=Object.fromEntries(entry.art.groups.map(g=>[g.id,[png]]));
 const r=await importAssets({put:async(...a)=>writes.push(a)},{format:'boardarchive-assets',schemaVersion:1,gameId:entry.id,art,images:{['game:'+entry.id]:png}},ctx);
 assert.equal(r.art,17);assert.equal(r.images,1);assert.deepEqual(r.warnings,[]);assert.equal(writes.length,18);
});
