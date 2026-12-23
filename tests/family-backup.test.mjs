import test from 'node:test';
import assert from 'node:assert/strict';
import {createMemoryStorage} from '../sdk/core/storage.js';
import {newFamily,saveFamily,loadFamily,localFamilyIdentity} from '../sdk/core/family-profile.js';
import {newFamilyMatch,saveFamilyEntry,listFamilyEntries,familyProgress,familyStats,validateFamilyRow} from '../sdk/core/family-ledger.js';
import {exportBackup,importBackup} from '../sdk/core/backup.js';
async function fixture(){
 const storage=createMemoryStorage(),family=newFamily();await saveFamily(storage,family);
 const identity=localFamilyIdentity(family);
 for(let i=0;i<11;i++){
  const match=newFamilyMatch([{seat:0,human:true,familyRole:'parent'},{seat:1,remote:true,familyRole:'child'}]);
  await saveFamilyEntry(storage,{identity,match,end:{id:match.id,at:'2026-12-05T00:00:00Z',assistedSeats:i===10?[1]:[]},result:{ranking:[{seat:0,rank:i%2+1},{seat:1,rank:2-i%2}]},seat:0,gameId:'game-'+i%3,gameVersion:'1',network:true});
 }
 return {storage,family};
}
test('growth rewards completed games equally, excludes AI takeover and duplicate delivery',async()=>{
 const {storage,family}=await fixture(),rows=await listFamilyEntries(storage,family.activeId);
 const g=familyProgress([...rows,rows[0]]);assert.equal(g.xp,100);assert.equal(g.level,2);assert.equal(g.levelXp,0);
 assert.equal(g.achievements.find(a=>a.id==='family-ten').unlocked,true);
 assert.equal(g.achievements.find(a=>a.id==='variety').unlocked,true);
 assert.equal(familyStats(rows).head.played,10);assert.equal(familyStats(rows).assisted,1);
 assert.equal(validateFamilyRow({...rows[0],gameId:'constructor'}),null);
});
test('data-only backup restores profile IDs, all rows and level on a clean device',async()=>{
 const {storage,family}=await fixture(),b=await exportBackup(storage,{images:false}),dest=createMemoryStorage();
 assert.equal(b.data.family.entries.length,11);
 const summary=await importBackup(dest,b);assert.equal(summary.family.added,11);
 assert.deepEqual(await loadFamily(dest),family);
 assert.equal(familyProgress(await listFamilyEntries(dest,family.activeId)).xp,100);
 assert.equal((await importBackup(dest,b)).family.skipped,11);
});
test('merge remaps independent IDs by family role, keeps local names and selection',async()=>{
 const {storage}=await fixture(),b=await exportBackup(storage),dest=createMemoryStorage(),f=newFamily();
 f.profiles[0].name='아빠별명';f.activeId=f.profiles[1].id;await saveFamily(dest,f);
 await importBackup(dest,b);assert.deepEqual(await loadFamily(dest),f);
 assert.equal((await listFamilyEntries(dest,f.profiles[0].id)).length,11);
 assert.equal((await importBackup(dest,b)).family.skipped,11);
});
test('old backup preserves family; corrupt family fails before destructive replace',async()=>{
 const {storage,family}=await fixture(),b=await exportBackup(storage),old=structuredClone(b);delete old.data.family;
 await importBackup(storage,old,{mode:'replace'});assert.deepEqual(await loadFamily(storage),family);
 assert.equal((await listFamilyEntries(storage,family.activeId)).length,11);
 const bad=structuredClone(b);bad.data.family.entries[0].role='child';await storage.put('records','untouched',{marker:true});
 await assert.rejects(()=>importBackup(storage,bad,{mode:'replace'}));assert.deepEqual(await storage.get('records','untouched'),{marker:true});
 const dest=createMemoryStorage();await saveFamily(dest,newFamily());await importBackup(dest,b,{mode:'replace'});
 assert.deepEqual(await loadFamily(dest),family);
});
