import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../core/super-league.js';
import {OFFICIAL_FROM,officialRecords,preseasonRecords,seasonClasses} from '../core/career.js';
import {careerFrom,competitionHistory,headToHead} from '../core/career-projection.js';

const characters=Array.from({length:50},(_,i)=>({id:'c-'+i,name:'C'+i}));
const seedOrder=['@human',...characters.slice(0,49).map(c=>c.id)];
const pots=Array.from({length:5},(_,i)=>seedOrder.slice(i*10,i*10+10));
function season(id,gameId,recordClass='official',createdAt='2026-12-17T00:00:00Z'){
 const s={v:1,id:id.padEnd(8,'0'),gameId,gameFile:engine.SL_GAMES[gameId].file,gameVersion:'1',compatVersion:1,createdAt,recordClass,seed:123,human:true,omitted:'c-49',roster:characters,pots,seedOrder,round:1,matches:engine.leagueFixtures(pots,123)};
 while(s.round<=14){
  for(const m of s.matches.filter(m=>m.round===s.round)){
   const order=m.ids.slice().sort((a,b)=>seedOrder.indexOf(a)-seedOrder.indexOf(b));
   engine.acceptResult(s,m.id,{ranking:m.ids.map((id,seat)=>({seat,rank:order.indexOf(id)+1}))},{source:m.ids.includes('@human')?'human':'bot'});
  }
 }
 return s;
}
const record=(id,at,extra={})=>({v:1,id,at,gameId:'azul',gameVersion:'1',mode:'solo',players:[{seat:0,human:true,characterId:null,rank:1},{seat:1,human:false,characterId:'c-0',rank:2}],...extra});

test('official archive preserves preseason, excludes legacy cup and practice without writes',()=>{
 const old=record('old-0001','2026-12-16T05:19:00Z'),now=record('new-0001',OFFICIAL_FROM),practice=record('test-001',OFFICIAL_FROM,{recordClass:'practice'}),cup=record('cup-0001',OFFICIAL_FROM,{clubCup:{}});
 const all=[old,now,practice,cup],snapshot=structuredClone(all);
 assert.deepEqual(officialRecords(all),[now]);assert.deepEqual(preseasonRecords(all),[old,practice,cup]);assert.deepEqual(all,snapshot);
 const s=season('first','azul','official','2026-12-16T02:43:11Z');delete s.recordClass;
 const later={...s,id:'old-test',createdAt:'2026-12-16T04:00:00Z'};
 assert.equal(seasonClasses([later,s]).get(s.id),'official');assert.equal(seasonClasses([later,s]).get(later.id),'preseason');
 const career=careerFrom([now,now],[s,s],characters,x=>engine.finalRows(x)[0].id);
 assert.equal(career.counts.ordinary,1);assert.equal(career.counts.league,110);assert.equal(career.rows.length,51);
 assert.equal(career.rows[0].league.played,12);assert.equal(career.rows[0].championships,1);
});

test('only valid completed official regular seasons rate players; finals are honors',()=>{
 const a=season('first','azul','official','2026-12-16T02:43:11Z'),b=season('second','skyjo'),p=season('practice','azul','practice'),bad=season('bad','azul');
 bad.matches.pop();
 const data=competitionHistory([a,a,b,p,bad],characters,engine),me=data.overall.find(x=>x.id==='@human'),az=data.disciplines.get('azul').find(x=>x.id==='@human');
 assert.equal(data.honors.length,2);assert.equal(data.disciplines.size,2);
 assert.equal(az.played,8);assert.equal(me.played,16);assert.equal(me.score,100);assert.equal(me.provisional,false);
 assert.equal(data.overall.find(x=>x.id==='c-49').rank,null);
 assert.equal(competitionHistory([a],characters,engine).overall[0].provisional,true);
 assert(data.honors.every(h=>h.champion==='@human'));
});

test('pairwise comparisons separate league and ordinary, exclude practice and duplicates',()=>{
 const s=season('first-id','azul','official','2026-12-16T02:43:11Z'),p=season('practice-id','azul','practice');
 const r=record('new-0001',OFFICIAL_FROM);
 const data=headToHead([r,r],[s,s,p],characters);
 const me=data.filter(x=>x.a==='@human'&&x.source==='league');
 assert.equal(me.reduce((n,x)=>n+x.win+x.draw+x.loss,0),36);
 const pair=data.find(x=>x.a==='@human'&&x.b==='c-0'&&x.source==='ordinary');assert.equal(pair.win,1);
 assert.equal(data.find(x=>x.a==='c-0'&&x.b==='@human'&&x.source==='ordinary').loss,1);
});

test('invalid local season cannot pollute career or pairwise history',()=>{
 const s=season('broken-1','azul');s.matches[0].ids.reverse();
 assert.equal(careerFrom([],[s],characters).counts.league,0);
 assert.equal(headToHead([],[s],characters).length,0);
 assert.equal(competitionHistory([s],characters,engine).honors.length,0);
});
