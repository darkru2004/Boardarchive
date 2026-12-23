import test from 'node:test';
import assert from 'node:assert/strict';
import {gameActivity,matchesGame,matchesPlayers,orderedGames,pinnedGames,ARCHIVE_CATEGORIES,archiveCategory,matchesCategory,categoryGroups,catalogEntries,catalogModes,catalogLaunch,catalogRecords,catalogPins} from '../platform/core/archive-catalog.js';
const g=(id,name,min,max)=>({id,name,players:{min,max}});
const rows=[g('flip7','플립 7',3,6),g('uno','우노',2,4),g('friday','프라이데이',1,1)].map((g,i)=>({g,i}));
const ids=r=>r.map(o=>o.g.id);
test('search normalizes spaces punctuation and Unicode',()=>{assert.ok(matchesGame(rows[0].g,'플립7'));assert.ok(matchesGame(rows[0].g,'FLIP-7'));assert.ok(!matchesGame(rows[1].g,'플립'));assert.ok(matchesGame(rows[2].g,''));});
test('player filter is inclusive and rejects invalid counts',()=>{assert.deepEqual(ids(rows.filter(o=>matchesPlayers(o.g,'4'))),['flip7','uno']);assert.deepEqual(ids(rows.filter(o=>matchesPlayers(o.g,'1'))),['friday']);assert.ok(!matchesPlayers(rows[0].g,'2'));assert.ok(!matchesPlayers(rows[0].g,'oops'));});
test('activity and stable sort do not mutate input',()=>{const rs=[{gameId:'uno',at:'2026-12-01'},{gameId:'uno',at:'2026-12-02'},{gameId:'flip7',at:'2026-12-03'}];const m=gameActivity(rs);assert.deepEqual(m.get('uno'),{count:2,last:'2026-12-02'});assert.deepEqual(ids(orderedGames(rows,'recent',m)),['flip7','uno','friday']);assert.deepEqual(ids(orderedGames(rows,'played',m)),['uno','flip7','friday']);assert.deepEqual(ids(rows),['flip7','uno','friday']);});
test('pinned order is preserved; stale IDs and duplicates ignored without mutation',()=>{const pins=['uno','missing','friday','uno'];assert.deepEqual(ids(pinnedGames(rows,pins)),['uno','friday']);assert.equal(pins.length,4);});

import {readFileSync} from 'node:fs';
test('active registry has exactly one valid category, unique tags and verified metrics or explicit original estimate',()=>{const {games,archivedGames}=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url),'utf8'));const cats=new Set(ARCHIVE_CATEGORIES.map(([id])=>id).filter(id=>id!=='other'));assert.equal(new Set(games.map(g=>g.id)).size,games.length);for(const g of games){assert.ok(cats.has(g.category),g.id);assert.ok(Array.isArray(g.tags)&&g.tags.length&&new Set(g.tags).size===g.tags.length,g.id);assert.ok(g.bgg?.original===true?Number.isFinite(g.bgg.estimatedWeight):Number.isFinite(g.bgg?.rating)&&Number.isFinite(g.bgg?.weight)&&g.bgg.id,g.id);}assert.ok(archivedGames.every(g=>!games.some(a=>a.id===g.id)));});
test('category filtering and grouping preserve membership and ordering',()=>{const sample=[{g:{id:'a',category:'dice'},i:0},{g:{id:'b',category:'card'},i:1},{g:{id:'c',category:'dice'},i:2},{g:{id:'d'},i:3}];assert.deepEqual(ids(sample.filter(o=>matchesCategory(o.g,'dice'))),['a','c']);assert.equal(archiveCategory(sample[3].g),'other');assert.deepEqual(categoryGroups(sample).map(g=>[g.id,ids(g.rows)]),[['card',['b']],['dice',['a','c']],['other',['d']]]);assert.deepEqual(ids(sample),['a','b','c','d']);});

test('UNO catalog groups six modes without changing game identities or source data',()=>{
 const {games}=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url),'utf8'));
 const before=JSON.stringify(games),modes=catalogModes(games,'uno'),rows=catalogEntries(games);
 assert.equal(modes.length,6);assert.equal(rows.length,games.length-5);
 assert.deepEqual(rows.find(g=>g.id==='uno').players,{min:2,max:10});
 assert.deepEqual(games.find(g=>g.id==='uno').players,{min:2,max:4});
 assert.equal(catalogLaunch(games,'uno','데스매치','6').id,'uno-no-mercy');
 assert.equal(catalogLaunch(games,'uno','','10').id,'uno-expansion');
 assert.deepEqual(catalogPins(['uno-spin','flip7','uno','uno-golf'],games),['uno','flip7']);
 const records=[{gameId:'uno-spin',at:'2026-12-11'},{gameId:'uno',at:'2026-12-10'}];
 assert.equal(gameActivity(catalogRecords(records,games)).get('uno').count,2);
 assert.equal(records[0].gameId,'uno-spin');assert.equal(JSON.stringify(games),before);
 for(const id of ['ono-99','lobo-77','dos'])assert.ok(rows.some(g=>g.id===id));
});
