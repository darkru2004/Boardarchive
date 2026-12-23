import test from 'node:test';
import assert from 'node:assert/strict';
import {limits,evaluateBudget,measureBudget,gameAssetOwner} from '../tools/performance-budget.mjs';
import {readFileSync,statSync} from 'node:fs';
test('actual release payload stays within scaling budgets',()=>{
 const r=evaluateBudget(measureBudget());console.log('PERFORMANCE_BUDGET '+JSON.stringify(r));
 assert.deepEqual(r.violations,[]);
 assert.equal(r.metrics.totalPrecacheBytes,r.metrics.sharedBytes+r.metrics.gameBytes);
 const m=JSON.parse(readFileSync(new URL('../precache.json',import.meta.url)));
 const bytes=m.files.filter(f=>/^(games\/draftosaurus\/assets\/(?:original|tokens)\/|games\/suzume-jong\/assets\/fx\/)/.test(f)).reduce((sum,f)=>sum+statSync(new URL('../'+f,import.meta.url)).size,0);
 assert.equal(r.metrics.gameAssetBytes,bytes);
 assert(bytes>0);
});
test('100-game budget scales game data but never shared shell or shared UI',()=>{
 const a=limits(43),b=limits(100);
 assert.equal(b.sharedBytes,a.sharedBytes);assert.equal(b.uiMediaBytes,a.uiMediaBytes);
 assert.equal(b.gameBytes-a.gameBytes,57*128*1024);
 assert.equal(b.registryBytes-a.registryBytes,57*8*1024);
 const metrics={registered:100,...b};
 assert.deepEqual(evaluateBudget(metrics).violations,[]);
 for(const key of Object.keys(b))assert.equal(evaluateBudget({...metrics,[key]:b[key]+1}).violations[0].metric,key);
 assert.equal(evaluateBudget({...metrics,sharedBytes:NaN}).violations[0].metric,'sharedBytes');
});

test('shared background textures are not preloaded with the shell',()=>{
 const m=JSON.parse(readFileSync(new URL('../precache.json',import.meta.url)));assert(!m.files.some(f=>f.startsWith('sdk/assets/common/backgrounds/')));
});

test('only explicitly owned game media can use the per-game budget',()=>{
 assert.equal(gameAssetOwner('games/draftosaurus/assets/original/board-summer.webp'),'draftosaurus');
 assert.equal(gameAssetOwner('games/draftosaurus/assets/tokens/trex.png'),'draftosaurus');
 assert.equal(gameAssetOwner('games/suzume-jong/assets/fx/star_07.png'),'suzume-jong');
 for(const file of ['sdk/assets/common/backgrounds/a.webp','sdk/assets/ui/a.png','sdk/assets/other-game/a.png','games/draftosaurus/assets/original/code.js','games/suzume-jong/assets/fx-next/a.png','platform/src/app.js','games/draftosaurus/draftosaurus-rules.js','labs/token/lab.js'])assert.equal(gameAssetOwner(file),null);
});
