import test from 'node:test';
import assert from 'node:assert/strict';
import {createSeven,createSevenAgora,createSevenCombined,seven,sevenCost,sevenScore} from '../games/duel-family/shared/games/seven.mjs';
import {agoraDefinitions,controller,controlCount} from '../games/duel-family/shared/games/agora.mjs';
import {agoraLayouts,availableSlots,takeCard,draftView,createAgoraDraft} from '../games/duel-family/shared/core/draft.mjs';
const clone=x=>JSON.parse(JSON.stringify(x));
const legal=s=>seven.legalActions(s,seven.actor(s));
const act=(s,a)=>{const r=seven.dispatch(s,{seat:seven.actor(s),revision:s.revision,action:a});assert.ok(r.ok,r.error);return r.state;};
function advance(s,pred){for(let i=0;i<350&&!pred(s);i++){assert.ok(!s.result);s=act(s,legal(s)[0]);}assert.ok(pred(s));return s;}
test('Agora official deck sizes, topology and initial visibility',()=>{
 assert.deepEqual(agoraLayouts.map(x=>x.length),[25,25,23]);assert.equal(agoraDefinitions.cards.length,13);assert.equal(createSeven(1).game.agora,undefined);
 let s=advance(createSevenAgora(7),s=>s.game.phase==='play'&&!s.flow);assert.equal(s.game.draft.slots.length,25);
 assert.equal(s.game.draft.slots.filter(x=>agoraDefinitions.cards.some(c=>c.id===x.cardId)).length,5);
 assert.equal(availableSlots(s.game.draft).length,7);
 assert.equal(s.game.agora.chambers.flatMap(c=>c.decrees).filter(d=>d.faceUp).length,3);
 assert.equal(s.game.progressDisplay.length+s.game.progressUnused.length,12);
 assert.equal(seven.view(s,0).game.agora.chambers.flatMap(c=>c.decrees).filter(d=>d.back).length,3);
});
test('Senator cost and political supremacy; chamber score',()=>{
 let s=advance(createSevenAgora(8),s=>s.game.phase==='play'&&!s.flow),g=s.game;
 const id=agoraDefinitions.cards[0].id;assert.equal(sevenCost(g,0,id).coins,0);g.players[0].cards.push(id);assert.equal(sevenCost(g,0,id).coins,1);g.players[0].progress.push('corruption');assert.equal(sevenCost(g,0,id).coins,0);g.players[0].cards.pop();g.players[0].progress.pop();
 g.agora.chambers.forEach((c,i)=>{c.cubes=[1,0];c.decrees.forEach(d=>d.faceUp=true);});assert.equal(controlCount(g,0),6);assert.equal(sevenScore(g,0).senate,12);assert.equal(seven.init(g).result.reason,'political');assert.equal(seven.init(g).result.winner,0);
});
test('Conspiracy preparation is hidden and triggering is an additional action',()=>{
 let s=advance(createSevenAgora(11),x=>x.game.phase==='play'&&!x.flow);let g=s.game,seat=seven.actor(s),id='blackmail';
 g.agora.conspiracyDeck.splice(g.agora.conspiracyDeck.indexOf(id),1);g.players[seat].conspiracies.push({id,prepared:null,used:false});s=seven.restore(s);
 let a=legal(s).find(x=>x.kind==='prepare_conspiracy'&&x.id===id);assert.ok(a);s=act(s,a);const enemy=seven.view(s,1-seat).game.agora.players[seat][0];assert.deepEqual(enemy,{back:true,prepared:true,used:false});
 s=advance(s,x=>seven.actor(x)===seat&&!x.flow);a=legal(s).find(x=>x.kind==='trigger_conspiracy'&&x.id===id);assert.ok(a);const n=s.game.draft.slots.filter(x=>x.cardId).length;s=act(s,a);while(s.flow)s=act(s,legal(s).find(x=>x.option==='skip')??legal(s)[0]);assert.equal(seven.actor(s),seat);assert.equal(s.game.draft.slots.filter(x=>x.cardId).length,n);assert.ok(!legal(s).some(x=>x.kind==='trigger_conspiracy'));assert.equal(seven.view(s,1-seat).game.agora.players[seat][0].id,id);
});
test('Agora 160 seeded matches with varied actions, privacy and exact restore',()=>{
 const totals={games:0,actions:0,prepared:0,triggered:0,senate:0,choices:{},wins:{},usedConspiracies:{}};
 for(let seed=1;seed<=160;seed++){let s=createSevenAgora(seed),rng=seed*719;for(let n=0;!s.result;n++){assert.ok(n<420,'deadlock '+seed);const seat=seven.actor(s),a=legal(s);assert.ok(a.length);const other=seven.view(s,1-seat);assert.equal(other.legalActions.length,0);if(other.pending)assert.equal(other.pending.options,undefined);assert.ok(other.game.draft.every(d=>d.face!=='back'||!d.definitionId));assert.ok(other.game.players.every(p=>!('conspiracies'in p)));assert.ok(other.game.agora.players[seat].every(c=>c.used||!c.id));
 rng=(Math.imul(rng,1664525)+1013904223)>>>0;const preferred=a.filter(x=>x.kind==='trigger_conspiracy'||x.kind==='build'&&agoraDefinitions.cards.some(c=>c.id===s.game.draft.slots.find(d=>d.id===x.slot)?.cardId)||x.kind==='prepare_conspiracy');const pool=preferred.length&&rng%3!==0?preferred:a;const move=pool[(rng>>>8)%pool.length];
 if(move.kind==='prepare_conspiracy')totals.prepared++;if(move.kind==='trigger_conspiracy')totals.triggered++;if(s.flow?.choice){const k=s.flow.choice.kind;totals.choices[k]=(totals.choices[k]??0)+1;if(k==='agora_influence')totals.senate++;}
 const next=act(s,move);assert.deepEqual(seven.restore(clone(next)),next);s=next;totals.actions++;}
 totals.games++;totals.wins[s.result.reason]=(totals.wins[s.result.reason]??0)+1;for(const c of s.game.players.flatMap(p=>p.conspiracies).filter(c=>c.used))totals.usedConspiracies[c.id]=(totals.usedConspiracies[c.id]??0)+1;}
 assert.ok(totals.prepared>0&&totals.triggered>0&&totals.senate>0);console.log('AGORA AUDIT',JSON.stringify(totals));
});

test('Curia Julia triggers Turn of Events after a foundation uncovers a facedown card, in both expansion modes',()=>{
 for(const make of [createSevenAgora,createSevenCombined]){
  let s=advance(make(11),x=>x.game.phase==='play'&&!x.flow);
  const revealable=x=>availableSlots(x.game.draft).find(id=>takeCard(x.game.draft,id).revealed.length>0);
  for(let i=0;!revealable(s)&&i<10;i++){
   s=act(s,legal(s).find(a=>a.kind==='discard'));
   while(s.flow&&!s.result)s=act(s,legal(s).find(a=>a.option==='skip')??legal(s)[0]);
  }
  const slot=revealable(s);assert.ok(slot,'fixture must uncover a new card');
  const g=s.game,seat=seven.actor(s),p=g.players[seat],id='turn-of-events';
  for(const q of g.players){q.wonders=q.wonders.filter(w=>w!=='curia-julia');q.conspiracies=q.conspiracies.filter(a=>a.id!==id);}
  g.agora.conspiracyDeck=g.agora.conspiracyDeck.filter(a=>a!==id);
  p.wonders.push('curia-julia');p.coins=50;p.conspiracies.push({id,prepared:null,used:false});
  s=seven.restore(s);s=act(s,legal(s).find(a=>a.kind==='wonder'&&a.id==='curia-julia'&&a.slot===slot));
  assert.equal(s.flow.choice.kind,'agora_curia_trigger');assert.ok(s.game.reveal.length>0);
  s=act(s,{kind:'choose',option:id});
  let discards=0;
  while(s.flow&&!s.result){
   if(s.flow.choice.kind==='agora_discard_slot'){
    const opts=legal(s).filter(a=>a.option!=='skip');assert.ok(opts.length);
    assert.equal(s.game.reveal.length,0);
    assert.ok(opts.every(a=>s.game.draft.slots.find(v=>v.id===a.option).faceUp));
    s=act(s,opts[0]);discards++;
   }else s=act(s,legal(s).find(a=>a.option==='skip')??legal(s)[0]);
  }
  assert.equal(discards,2);assert.deepEqual(seven.restore(clone(s)),s);
 }
});

test('Physical senator deck counts and public back type (not hidden identity)',()=>{
 const politicians=agoraDefinitions.cards.filter(c=>c.section!==null),conspirators=agoraDefinitions.cards.filter(c=>c.section===null);
 assert.deepEqual([0,1,2].map(i=>politicians.filter(c=>c.section===i).length),[2,3,2]);assert.equal(conspirators.length,6);
 const ids=Array.from({length:25},(_,i)=>'building-'+i);ids[3]='politician-0-1';ids[4]='conspirator-1';
 const d=createAgoraDraft(1,ids),v=draftView(d);for(const i of [3,4]){assert.equal(v[i].face,'back');assert.equal(v[i].backKey,'agora-senator');assert.equal(v[i].definitionId,undefined);assert.equal(v[i].cardId,undefined);}
 assert.equal(v[5].backKey,'age-1');
});
