import test from 'node:test';
import assert from 'node:assert/strict';
import {newFamily,validateFamily,saveFamily,loadFamily,activeBadge,profileBadge,attachFamilyBadges} from '../core/family-profile.js';
import {createMemoryStorage} from '../core/storage.js';
import {guestPlayers} from '../src/netguest.js';
test('two independent profiles persist and switch without touching records',async()=>{
 const storage=createMemoryStorage();await storage.put('records','old',{keep:true});
 assert.equal(await loadFamily(storage),null);
 const f=newFamily();assert.notEqual(f.profiles[0].id,f.profiles[1].id);
 await saveFamily(storage,f);assert.equal(activeBadge(await loadFamily(storage)).name,'아빠');
 f.activeId=f.profiles[1].id;f.profiles[1].name='토끼';await saveFamily(storage,f);
 assert.equal(activeBadge(await loadFamily(storage)).name,'토끼');assert.deepEqual(await storage.get('records','old'),{keep:true});
 assert.equal(validateFamily({...f,activeId:'missing'}),null);
 await assert.rejects(()=>saveFamily(storage,{...f,profiles:[f.profiles[0],f.profiles[0]]}));
});
test('public projection drops private fields and rejects invalid badge input',()=>{
 const p=newFamily().profiles[0];assert.deepEqual(profileBadge({...p,email:'private',photo:'secret',extra:'x'}),{name:p.name,color:p.color,initial:p.initial});
 for(const patch of [{name:'<script>'},{name:'too-long-name-123'},{color:'url(evil)'},{initial:'fake'}])assert.equal(profileBadge({...p,...patch}),null);
});
test('randomized seat mapping preserves rules and old-client fallback',()=>{
 const [a,b]=newFamily().profiles;const seats=[{seat:0,remote:true,guest:0,characterId:null},{seat:1,human:false,characterId:'bot'},{seat:2,human:true,characterId:null}];
 const r=attachFamilyBadges(seats,a,[b]);assert.equal(r[0].name,b.name);assert.equal(r[2].name,a.name);assert.equal(r[1],seats[1]);assert.equal(r[0].profileBadge.id,undefined);
 assert.deepEqual(attachFamilyBadges(seats,null,[]),seats);
 const start={seat:0,players:[{seat:0,remote:true,name:b.name,color:b.color,initial:b.initial},{seat:1,remote:true,name:a.name,color:a.color,initial:a.initial}]};
 assert.equal(guestPlayers(start,b)[0].name,b.name);assert.equal(guestPlayers(start,b)[1].name,a.name);assert.equal(guestPlayers(start)[0].name,'나');
});
