import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseCharacters} from '../core/characters.js';
import {makeRng} from '../core/rng.js';
import {createMemoryStorage} from '../core/storage.js';
import {eligibleGames,SL_GAMES,HUMAN,createSeason,createMixedSeason,verifyMixedFixtures,validateSeasonBackup,restoreSeasonBackup,verifyFixtures,pendingFixtures,humanFixture,standings,semifinalRows,finalRows,normalizeResult,acceptResult,makeLeagueRng,putSeason,loadSeason,seasonSession,checkSeasonGame,loadLeagueGame,createBotJob,stepBotJob} from '../core/super-league.js';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const characters=parseCharacters(read('../data/characters.json')).characters;
const games=eligibleGames(read('../games/index.json').games),azul=games.find(g=>g.id==='azul');
const season=(human=false,seed=1)=>createSeason({id:'test',entry:azul,characters,human,seed});
const ranking={ranking:[{seat:0,rank:1,score:30},{seat:1,rank:2,score:22},{seat:2,rank:2,score:22},{seat:3,rank:4,score:0}]};
test('exact regular schedule, human replacement, 4-recommended allowlist',()=>{
 assert.ok(games.length>=1);assert.ok(games.every(g=>SL_GAMES[g.id].recommended.includes(4)&&g.players.min<=4&&g.players.max>=4));
 for(let seed=1;seed<=20;seed++)for(const human of [false,true]){
  const s=season(human,seed);assert.equal(s.matches.length,100);assert.equal(s.pots.flat().includes(HUMAN),human);
  assert.equal(s.matches.filter(m=>m.ids.includes(HUMAN)).length,human?8:0);assert.ok(verifyFixtures(s.pots,s.matches));
 }
});
test('checkpoint RNG equals shared seeded generator and resumes exactly',()=>{
 const a=makeRng(123),b=makeLeagueRng(123);for(let i=0;i<100;i++)assert.equal(a.next(),b.next());
 const c=makeLeagueRng(b.snapshot());for(let i=0;i<100;i++)assert.equal(b.next(),c.next());
});
test('round barrier, tied points, source and duplicate guards, knockout seeding',()=>{
 const s=season(true);const first=pendingFixtures(s)[0],source=first.ids.includes(HUMAN)?'human':'bot';
 assert.throws(()=>acceptResult(s,first.id,ranking,{source:source==='human'?'bot':'human'}));
 acceptResult(s,first.id,ranking,{source});assert.equal(s.round,1);
 assert.equal(acceptResult(s,first.id,ranking,{source}),false);assert.throws(()=>normalizeResult({ranking:[...ranking.ranking.slice(0,3),{seat:3,rank:3,score:0}]}));
 const rows=standings(s);assert.equal(rows.find(x=>x.id===first.ids[1]).points,1.5);
 for(;s.round<15;){for(const m of pendingFixtures(s))acceptResult(s,m.id,ranking,{source:m.ids.includes(HUMAN)?'human':'bot'});}
 assert.equal(s.matches.length,110);assert.ok(s.matches.every(m=>m.result));assert.ok(standings(s).every(r=>r.played===8));
 assert.equal(new Set(semifinalRows(s).flat().map(r=>r.id)).size,16);assert.equal(finalRows(s).length,4);assert.ok(finalRows(s).every(r=>r.played===2));
 assert.throws(()=>checkSeasonGame(s,{...azul,version:'invalid'}));
});
test('serialized checkpoint and results survive reload; normal records untouched',async()=>{
 const s=season(true,14),storage=createMemoryStorage();await putSeason(storage,s);const session=seasonSession(storage,s);
 while(!humanFixture(session.state)){for(const m of pendingFixtures(session.state))await session.settle(m.id,ranking);}
 const m=humanFixture(session.state),bots=pendingFixtures(session.state).filter(x=>x.id!==m.id);
 await Promise.all([session.saveCheckpoint(m.id,{turn:7},123),...bots.map(b=>session.settle(b.id,ranking))]);
 const saved=await loadSeason(storage,s.id);assert.equal(saved.checkpoint.state.turn,7);assert.equal(saved.round,m.round);
 const resumed=seasonSession(storage,saved);await resumed.settle(m.id,ranking,{source:'human'});await resumed.drain();
 const complete=await loadSeason(storage,s.id);assert.equal(complete.round,m.round+1);assert.equal(complete.checkpoint,null);assert.equal((await storage.all('records')).length,0);
});
test('actual module imports and headless games in all enabled titles',async()=>{
 for(const entry of games){
  const m=await loadLeagueGame(entry),s=createSeason({id:'smoke',entry,characters,seed:1234});
  for(const match of pendingFixtures(s).slice(0,2)){
   const job=createBotJob(m,s,match);let result;while(!(result=stepBotJob(m,job,24))){}assert.equal(result.ranking.length,4);assert.ok(job.steps>0);acceptResult(s,match.id,result);
  }
 }
});

test('two-title mixed competition gives every entrant one game per title and seat',()=>{
 const entries=games.filter(g=>['azul','skyjo'].includes(g.id));
 for(let i=1;i<=40;i++){
  const s=createMixedSeason({id:'mixed-test-'+i,entries,characters,human:i%2===0,seed:i});
  assert(verifyMixedFixtures(s.pots,s.matches,s.disciplines.map(g=>g.id)));
  for(;s.round<15;)for(const m of pendingFixtures(s))acceptResult(s,m.id,ranking,{source:m.ids.includes(HUMAN)?'human':'bot'});
  assert.equal(s.matches.length,110);assert.equal(new Set(s.matches.filter(m=>m.round>=13).map(m=>m.gameId)).size,2);
  assert.equal(validateSeasonBackup([s])[0].id,s.id);
 }
});
test('season import preserves current results and advances only matching histories',async()=>{
 const storage=createMemoryStorage(),s=createSeason({id:'restore-season-1',entry:azul,characters,seed:10});
 const first=structuredClone(s);assert.equal((await restoreSeasonBackup(storage,validateSeasonBackup([s]))).added,1);
 for(const m of pendingFixtures(s))acceptResult(s,m.id,ranking);
 assert.equal((await restoreSeasonBackup(storage,validateSeasonBackup([s]))).advanced,1);
 assert.equal((await restoreSeasonBackup(storage,validateSeasonBackup([first]))).kept,1);
 const conflict=structuredClone(first),m=pendingFixtures(conflict)[0];
 acceptResult(conflict,m.id,{ranking:[{seat:0,rank:4},{seat:1,rank:1},{seat:2,rank:2},{seat:3,rank:3}]});
 assert.equal((await restoreSeasonBackup(storage,validateSeasonBackup([conflict]))).conflict,1);
 assert.deepEqual(await loadSeason(storage,s.id),s);
 const broken=structuredClone(s);broken.matches[0].ids.reverse();assert.throws(()=>validateSeasonBackup([broken]));
});

test('restore checkpoint without rolling back local human progress',async()=>{
 const storage=createMemoryStorage(),s=createSeason({id:'restore-human-checkpoint',entry:azul,characters,human:true,seed:9});
 while(!humanFixture(s))for(const m of pendingFixtures(s))acceptResult(s,m.id,ranking);
 const m=humanFixture(s),base=structuredClone(s);await putSeason(storage,base);
 s.checkpoint={matchId:m.id,state:{turn:5},rngState:17};
 assert.equal((await restoreSeasonBackup(storage,validateSeasonBackup([s]))).advanced,1);
 const progressed=structuredClone(s);progressed.checkpoint={matchId:m.id,state:{turn:2},rngState:9};
 const other=pendingFixtures(progressed).find(x=>x.id!==m.id);acceptResult(progressed,other.id,ranking);
 assert.equal((await restoreSeasonBackup(storage,validateSeasonBackup([progressed]))).advanced,1);
 assert.equal((await loadSeason(storage,s.id)).checkpoint.state.turn,5);
});
