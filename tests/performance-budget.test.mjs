import test from 'node:test';
import assert from 'node:assert/strict';
import {limits,evaluateBudget,measureBudget} from '../tools/performance-budget.mjs';
import {readFileSync} from 'node:fs';
test('actual release payload stays within scaling budgets',()=>{
 const r=evaluateBudget(measureBudget());console.log('PERFORMANCE_BUDGET '+JSON.stringify(r));
 assert.deepEqual(r.violations,[]);
 assert.equal(r.metrics.totalPrecacheBytes,r.metrics.sharedBytes+r.metrics.gameBytes);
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
 const m=JSON.parse(readFileSync(new URL('../precache.json',import.meta.url)));assert(!m.files.some(f=>f.startsWith('assets/common/backgrounds/')));
});
