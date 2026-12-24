import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createMemoryStorage} from '../sdk/core/storage.js';
import {parseCharacters} from '../sdk/core/characters.js';
import {makeRng} from '../sdk/core/rng.js';
import {buildRecord,saveRecord,listRecords} from '../sdk/core/records.js';
import {createStandaloneBridge,standaloneLaunchURL,readStandaloneLaunch} from '../platform/core/standalone-bridge.js';
import {listFamilyEntries} from '../sdk/core/family-ledger.js';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const characters=parseCharacters(read('sdk/data/characters.json')).characters;
const games=read('games/index.json').games,achievements=read('platform/data/achievements.json').achievements;
const family={v:1,profiles:[{id:'profile-test-123',name:'내 시험',color:'#2a7de1',initial:'★'},{id:'profile-test-456',name:'아이',color:'#a44983',initial:'🐱'}],activeId:'profile-test-123'};
const create=(storage,opts={})=>createStandaloneBridge({storage,characters,games,achievements,rng:makeRng(9),...opts});
const result=s=>({ranking:s.players.map(p=>({seat:p.seat,rank:p.seat+1,score:30-p.seat}))});
test('standalone uses archive roster, valid seat 0, persistent record and sticky achievements; retries are idempotent',async()=>{
 const storage=createMemoryStorage();
 const old=buildRecord({game:{id:'century-spice-road',version:'0.2.0'},seats:[{seat:0,human:true},{seat:1,characterId:characters[0].id}],result:{ranking:[{seat:0,rank:2,score:1},{seat:1,rank:1,score:2}]}});
 await saveRecord(storage,old);await storage.put('settings','unlocked',{'old-achievement':old.at});
 const bridge=create(storage,{family});
 const session=await bridge.start({gameId:'century-spice-road',count:5,humanSeat:0});
 assert.equal(session.players[0].human,true);
 assert.equal(session.players[0].isBot,false);
 const bots=session.players.slice(1);
 assert.equal(new Set(bots.map(p=>p.characterId)).size,4);
 for(const b of bots){assert(characters.some(c=>c.id===b.characterId&&c.status!=='retired'));assert.equal(typeof b.traits.skill,'number');assert.equal(b.standingUrl,null);}
 await assert.rejects(session.finish({ranking:[{seat:0,rank:1}]}),/인원/);
 const [a,b]=await Promise.all([session.finish(result(session)),session.finish(result(session))]);assert.equal(a.recordId,b.recordId);
 assert.equal((await session.finish(result(session))).recordId,a.recordId);
 const records=await listRecords(storage);assert.equal(records.length,2);assert.deepEqual(records.find(r=>r.id===old.id),old);
 const rec=records.find(r=>r.id===a.recordId);assert.equal(rec.gameId,'century-spice-road');assert.equal(rec.players.length,5);assert.equal(rec.players[0].rank,1);
 const sticky=await storage.get('settings','unlocked');assert(sticky['old-achievement']);assert(sticky['first-win']);assert(sticky['first-game']);
 assert.equal((await listFamilyEntries(storage,family.profiles[0].id)).length,1);
});
test('retry after achievement write failure preserves the same single match',async()=>{
 const storage=createMemoryStorage(),put=storage.put;
 let fail=true;storage.put=async(s,k,v)=>{if(s==='settings'&&k==='unlocked'&&fail){fail=false;throw Error('test write failure');}return put(s,k,v)};
 const bridge=create(storage),s=await bridge.start({gameId:'century-spice-road',count:2});
 await assert.rejects(s.finish(result(s)),/test write failure/);const old=(await listRecords(storage))[0];assert(old);
 const a=await s.finish(result(s));assert.equal(a.recordId,old.id);assert.equal((await listRecords(storage)).length,1);assert((await storage.get('settings','unlocked'))['first-win']);
});
test('reject unregistered game and invalid participants',async()=>{
 const b=create(createMemoryStorage());
 await assert.rejects(b.start({gameId:'azul',count:2}),/규격/);
 await assert.rejects(b.start({gameId:'century-spice-road',count:1}),/규격/);
});

test('archive setup selection round trips exactly, including difficulty and ordered AI ids',async()=>{
 const entry=games.find(g=>g.id==='century-spice-road');
 const ids=characters.filter(c=>c.status!=='retired').slice(0,3).map(c=>c.id);
 const seats=[{seat:0,human:true},...ids.map((characterId,i)=>({seat:i+1,human:false,characterId}))];
 const url=standaloneLaunchURL(entry,seats,'hard','https://example.test/Boardarchive/');
 assert.equal(url.pathname,'/Boardarchive/standalone/century-spice-road/index.html');assert.equal(url.search,'');
 const launch=readStandaloneLaunch(url.hash);assert.deepEqual(launch,{count:4,difficulty:'hard',humanSeat:0,characterIds:ids});
 const storage=createMemoryStorage(),bridge=create(storage),match=await bridge.start({gameId:entry.id,...launch});
 assert.deepEqual(match.players.slice(1).map(p=>p.characterId),ids);
 await match.finish(result(match));const [rec]=await listRecords(storage);assert.equal(rec.difficulty,'hard');
 assert.deepEqual(rec.players.slice(1).map(p=>p.characterId),ids);
 assert.equal(readStandaloneLaunch(''),null);
 assert.equal(readStandaloneLaunch('#ba_start=1&count=3&difficulty=hard&character=x&character=x'),null);
 await assert.rejects(bridge.start({gameId:entry.id,...launch,characterIds:[ids[0],ids[0],ids[2]]}),/캐릭터/);
 await assert.rejects(bridge.start({gameId:entry.id,...launch,characterIds:[ids[0],ids[1],'invalid']}),/캐릭터/);
});
