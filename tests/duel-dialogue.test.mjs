import {dialoguePackPath} from '../sdk/core/dialogue.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateDialoguePack,loadDialoguePack,makeDialogue} from '../sdk/core/dialogue.js';
import {verifySpec,auditPack} from '../tools/dialogue-authoring.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const roster=read('sdk/data/characters.json'),master=read('sdk/data/dialogue/profiles.json'),ids=roster.characters.map(c=>c.id),lookup=id=>roster.characters.find(c=>c.id===id);
const reg=read('games/index.json');
for(const id of ['7-wonders-duel','duel-middle-earth']){
 const entry=reg.games.find(g=>g.id===id);assert.equal(entry.dialoguePack,true);
 const pack=read(dialoguePackPath(id)),spec=verifySpec(read('tools/dialogue-events/'+id+'.json'),roster,master),audit=auditPack(pack,roster,spec);
 assert.deepEqual(audit.errors,[]);assert.deepEqual(audit.missing,[]);assert.ok(audit.general>=roster.characters.filter(c=>c.status!=='retired').length*6);assert.deepEqual(validateDialoguePack(pack,id,ids),[]);
 assert.deepEqual(await loadDialoguePack(entry,ids,async path=>({ok:path===dialoguePackPath(id),json:async()=>pack})),pack);
 for(const c of roster.characters.filter(c=>c.status!=='retired')){
  let ms=10000;const d=makeDialogue({gameId:id,players:[{seat:0,human:true},{seat:1,characterId:c.id}],lookup,pack,random:()=>0,now:()=>ms});
  for(const event of Object.keys(pack.events)){ms+=10000;const t=d.say(1,event,{eventId:event,...(event==='pressure'?{targetSeat:0}:{})});assert(pack.events[event].lines[c.id].includes(t),id+' '+c.id+' '+event);assert.equal(d.say(1,event,{eventId:event,...(event==='pressure'?{targetSeat:0}:{})}),null);}
  assert.equal(d.say(0,'build',{eventId:99}),null);d.dispose();
 }
 console.log(id,JSON.stringify({lines:audit.general,covered:audit.covered,warnings:audit.warnings}));
}
assert.deepEqual(validateDialoguePack({schemaVersion:1,gameId:'../bad',events:{}},'../bad',ids),['invalid dialogue pack header']);
console.log('PASS both Duel dialogue packs');
