import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import core from '../games/draftosaurus/draftosaurus-rules.js';
import ai from '../games/draftosaurus/draftosaurus-ai.js';
import {validateDialoguePack} from '../sdk/core/dialogue.js';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const manifest=read('../docs/draftosaurus-art-manifest.json'),pack=read('../games/draftosaurus/dialogue/draftosaurus.json'),roster=read('../sdk/data/characters.json').characters.filter(c=>c.status==='active');
assert.equal(manifest.id,'draftosaurus');assert.equal(manifest.art.groups.length,17);assert.equal(new Set(manifest.art.groups.map(g=>g.id)).size,17);for(const t of core.types)assert.ok(manifest.art.groups.some(g=>g.id===t));
assert.equal(manifest.dialoguePack,true);assert.equal(roster.length,20);assert.deepEqual(validateDialoguePack(pack,'draftosaurus',roster.map(c=>c.id)),[]);
assert.equal(Object.keys(pack.events).length,6);for(const e of Object.values(pack.events)){assert.equal(Object.keys(e.lines).length,20);for(const c of roster)assert.ok(e.lines[c.id]?.length);}
const profiles=[{marinaMap:core.species.slice().reverse(),aerialSpecies:'trex'},{marinaMap:core.species.slice(),aerialSpecies:'stegosaurus'}];
let s=core.newGame({count:2,marina:true,aerial:true,boardProfiles:profiles});
assert.equal(core.marinaEdgesFor(s,0)[0][2],'diplodocus');assert.equal(core.marinaEdgesFor(s,1)[0][2],'trex');assert.equal(core.effect(s,'m:0:1',0),'species:trex');assert.equal(core.effect(s,'m:0:1',1),'species:stegosaurus');
assert.throws(()=>core.newGame({count:2,boardProfiles:[{}]}));assert.throws(()=>core.newGame({count:2,boardProfiles:[{marinaMap:Array(6).fill('trex')},{}]}));
let seriesGames=0;
for(let n=2;n<=5;n++)for(let seed=1;seed<=8;seed++){s=core.newGame({count:n,seed,series:true});let seenWinter=false;while(s.phase!=='done'){let p=s.pending.findIndex(x=>!x);assert.ok(p>=0);let action=ai.choose(core.viewFor(s,p),p,'normal',roster[(p+seed)%roster.length].traits);assert.ok(core.submit(s,p,action,s.turn));assert.ok(core.invariant(s));if(s.mode.side==='winter')seenWinter=true;assert.ok(s.turn<=26);}assert.ok(seenWinter);assert.equal(s.series.summer.length,n);for(let i=0;i<n;i++)assert.equal(core.result(s).scores[i].total,s.series.summer[i].total+core.score(s,i).total);seriesGames++;}
console.log('Draftosaurus pre-art checks: 17 assets, 20 characters, 6 events, '+seriesGames+' seasonal series');
