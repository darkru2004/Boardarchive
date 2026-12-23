import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import game from '../games/yahtzee/yahtzee.js';
import {makeRng} from '../sdk/core/rng.js';
import {makeNetHost,makeNetGuest,memoryLinkPair} from '../sdk/core/netplay.js';
import {validateDialoguePack} from '../sdk/core/dialogue.js';
import {auditPack,verifySpec} from '../tools/dialogue-authoring.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
test('registered pack: 20 characters, all eight public events, 180 authored lines',()=>{
 const pack=read('games/yahtzee/dialogue/yahtzee.json'),roster=read('sdk/data/characters.json'),master=read('sdk/data/dialogue/profiles.json'),spec=verifySpec(read('tools/dialogue-events/yahtzee.json'),roster,master);
 assert.deepEqual(validateDialoguePack(pack,'yahtzee',roster.characters.map(p=>p.id)),[]);
 const audit=auditPack(pack,roster,spec);assert.deepEqual(audit.errors,[]);assert.deepEqual(audit.missing,[]);assert.equal(audit.general,180);
 assert.equal(read('games/index.json').games.find(g=>g.id==='yahtzee').dialoguePack,true);
});
test('actual core host/guest 2/3/4 seats, invalid/stale moves, disconnect and credentialed rejoin',()=>{
 let moves=0,rejects=0,reconnects=0,finished=0;
 for(let n=2;n<=4;n++)for(let variant=0;variant<4;variant++){
  const players=Array.from({length:n},(_,seat)=>({seat,name:'P'+seat,human:seat===0,remote:seat>0}));
  const state=game.newGame({players}),rng=makeRng(n*1024+variant),links=[],guests=[],ends=[];
  const tokens=Array.from({length:n},(_,i)=>String(i).padStart(32,'0'));
  for(let i=1;i<n;i++){const [a,b]=memoryLinkPair({async:false});links[i]=a;guests[i]=makeNetGuest({link:b});}
  const host=makeNetHost({guests:links.flatMap((link,seat)=>link?[{seat,link,resumeToken:tokens[seat]}]:[]),viewFor:game.viewFor,players});
  const bindGuest=i=>{guests[i].on('reject',()=>rejects++);guests[i].on('end',r=>ends[i]=r)};
  for(let i=1;i<n;i++)bindGuest(i);
  host.onMove((seat,m)=>{if(!host.isRemote(seat)||!game.remoteMoveOK(state,seat,m))return false;game.applyMove(state,m,rng);moves++;host.publish(state);return true});
  host.publish(state);
  const sequence=()=>state.turn*4+state.rolls;
  if(variant===1||variant===3){links[1].close();assert.equal(host.isRemote(1),false)}
  while(!game.isOver(state)){
   const i=game.currentSeat(state),seq=sequence(),legal=game.legalMoves(state);assert.ok(legal.length);
   if(i>0&&host.isRemote(i)){
    assert.deepEqual(guests[i].view,game.viewFor(state,i));
    if(moves%23===0){let old=JSON.stringify(state);guests[i].move({type:'roll',mask:31,seq});assert.equal(JSON.stringify(state),old);guests[i].move({...legal[0],seq:seq-1});assert.equal(JSON.stringify(state),old)}
    guests[i].move({...rng.pick(legal),seq});assert.ok(sequence()>seq);
   }else{const m=variant===2&&i===0?game.botChoose(state,{skill:8},rng).move:rng.pick(legal);game.applyMove(state,m,rng);moves++;host.publish(state)}
   if(variant===3&&state.turn>=n*3&&!host.isRemote(1)){const [a,b]=memoryLinkPair({async:false});guests[1]=makeNetGuest({link:b});bindGuest(1);assert.equal(host.reattach(1,a,'a'.repeat(32)),false);assert.equal(host.reattach(1,a,tokens[1]),true);assert.deepEqual(guests[1].view,game.viewFor(state,1));reconnects++;}
  }
  const res=game.result(state);host.end(res);for(let i=1;i<n;i++)if(host.isRemote(i))assert.deepEqual(ends[i],res);finished++;host.close();
 }
 assert.equal(finished,12);assert.equal(reconnects,3);assert.ok(rejects>0);console.log({finished,moves,rejects,reconnects});
});
