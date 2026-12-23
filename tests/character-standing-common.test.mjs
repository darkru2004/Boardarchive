import test from 'node:test';
import assert from 'node:assert/strict';
import {createStandingAvatars,standingEventMood,characterPortrait} from '../sdk/core/character-standing.js';
const pack=Array.from({length:5},(_,i)=>'data:image/webp;base64,'+['AAAA','BBBB','CCCC','DDDD','EEEE'][i]);
const node=()=>({textContent:'AI',style:{},dataset:{}});
test('shared fixed-slot portraits use public mood events and keep humans unchanged',()=>{
 const refreshed=[];const c=createStandingAvatars({players:[{characterId:'bot'},{human:true,characterId:'bot'},{remote:true,characterId:'bot'}],commonArt:()=>pack,refresh:s=>refreshed.push(s),ImageCtor:null,setTimer:()=>123,clearTimer:()=>{}});
 assert.equal(c.paint(node(),0).dataset.standingMood,'0');
 c.event(0,'good');assert.equal(c.paint(node(),0).dataset.standingMood,'1');
 c.event(0,'bad');assert.equal(c.paint(node(),0).dataset.standingMood,'3');
 c.event(0,'thinking');assert.equal(c.paint(node(),0).dataset.standingMood,'2');
 c.finish({ranking:[{seat:0,rank:2}]});c.event(0,'good');assert.equal(c.paint(node(),0).dataset.standingMood,'4');
 assert.equal(c.paint(node(),1).textContent,'AI');assert.equal(c.paint(node(),2).textContent,'AI');
 c.reset(0);assert.equal(c.paint(node(),0).dataset.standingMood,'0');
 c.dispose();assert.equal(c.paint(node(),0).textContent,'AI');
 assert.equal(standingEventMood('unknown'),null);assert.ok(refreshed.length);
});
test('incomplete art and disabled specialized renderer retain original avatar',()=>{
 for(const [enabled,p] of [[true,pack.slice(0,4)],[false,pack]]){
  const c=createStandingAvatars({players:[{characterId:'bot'}],commonArt:()=>p,enabled,ImageCtor:null});assert.equal(c.paint(node(),0).textContent,'AI');c.dispose();
 }
});

test('neutral is canonical profile and old portrait stays available as fallback',()=>{
 const old='data:image/jpeg;base64,AAAA', neutral=pack[0];const images=new Map([['bot',old]]);
 assert.deepEqual(characterPortrait(images,'bot'),{src:old,standing:false});images.set('standing:bot:neutral',neutral);
 assert.deepEqual(characterPortrait(images,'bot'),{src:neutral,standing:true});assert.equal(images.get('bot'),old);
 images.set('standing:bot:neutral','invalid');assert.deepEqual(characterPortrait(images,'bot'),{src:old,standing:false});assert.equal(characterPortrait(images,'missing'),null);
});

test('local chosen profile uses standing moods without assigning an AI identity',()=>{
 const players=[{human:true,characterId:null,profileBadge:{avatarCharacterId:'chosen'}},{human:true,characterId:'bot'},{remote:true,profileBadge:{avatarCharacterId:'chosen'}}];
 const requested=[];const c=createStandingAvatars({players,commonArt:id=>{requested.push(id);return pack;},ImageCtor:null,setTimer:()=>1,clearTimer:()=>{}});
 assert.equal(c.paint(node(),0).dataset.standingMood,'0');c.set(0,2);assert.equal(c.paint(node(),0).dataset.standingMood,'2');c.finish({ranking:[{seat:0,rank:1}]});assert.equal(c.paint(node(),0).dataset.standingMood,'1');
 assert.equal(c.paint(node(),1).textContent,'AI');assert.equal(c.paint(node(),2).textContent,'AI');assert.deepEqual(requested,['chosen']);assert.equal(players[0].characterId,null);c.dispose();
});
