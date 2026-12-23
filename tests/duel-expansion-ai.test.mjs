import test from 'node:test';
import assert from 'node:assert/strict';
import {createSevenPantheon,createSevenAgora,createSevenCombined,seven} from '../games/duel-family/shared/games/seven.mjs';
import {createMiddleAllies,middle} from '../games/duel-family/shared/games/middle.mjs';
import {chooseHuman,createHumanMemory} from '../games/duel-family/shared/ai/human.mjs';
import {characterIds,profileFor} from '../games/duel-family/shared/ai/character.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const clone=x=>JSON.parse(JSON.stringify(x));
const modes=[['pantheon',createSevenPantheon,seven,'seven'],['agora',createSevenAgora,seven,'seven'],['combined',createSevenCombined,seven,'seven'],['allies',createMiddleAllies,middle,'middle']];
test('All twenty character profiles cover all four expansion modes, use only observations, and remain legal',()=>{
 const results={};for(const [name,make,engine,kind] of modes){const audit={games:0,actions:0,restores:0,wins:{},kinds:{},goals:{},characters:{}};
 for(let seed=1;seed<=60;seed++){let s=make(seed),ids=[characterIds[(seed-1)%20],characterIds[(seed+8)%20]],mem=ids.map((id,i)=>createHumanMemory({profile:profileFor(kind,id),seed:seed*37+i}));for(let i=0;i<400&&!s.result;i++){const seat=engine.actor(s),v=engine.view(s,seat),before=JSON.stringify(v),m=JSON.stringify(mem[seat]),traits={skill:(seed+seat)%10+1,risk:(seed*3)%11,aggression:(seed*7)%11,patience:(seed*5)%11};assert.ok(v.legalActions.length);
 const d=chooseHuman(v,mem[seat],traits);assert.equal(JSON.stringify(v),before);assert.equal(JSON.stringify(mem[seat]),m);assert.ok(v.legalActions.some(a=>same(a,d.action)));assert.deepEqual(chooseHuman(clone(v),clone(mem[seat]),traits),d);assert.deepEqual(chooseHuman(v,d.memory,traits),d);mem[seat]=d.memory;assert.ok(Number.isFinite(d.intent.scoreGap));assert.ok(Number.isFinite(d.intent.delayMs));audit.kinds[d.action.kind]=(audit.kinds[d.action.kind]??0)+1;audit.goals[d.intent.goal]=(audit.goals[d.intent.goal]??0)+1;
 const next=engine.dispatch(s,{seat,revision:s.revision,action:d.action});assert.ok(next.ok,next.error);s=next.state;audit.actions++;if(i%7===0){assert.deepEqual(engine.restore(clone(s)),s);audit.restores++;}}
 assert.ok(s.result,name+' seed '+seed+' did not terminate');audit.games++;audit.wins[s.result.reason]=(audit.wins[s.result.reason]??0)+1;for(const id of ids)audit.characters[id]=(audit.characters[id]??0)+1;}
 assert.equal(Object.keys(audit.characters).length,20);results[name]=audit;}
 console.log('EXPANSION PERSONALITY AUDIT',JSON.stringify(results));});
test('Distinct personality priorities in an identical public tactical position',()=>{
 const state=createSevenCombined(15),view=seven.view(state,seven.actor(state));const ids=['rapi','eren','frieren','levi','scarlet','stark'];const decisions=ids.map((id,i)=>chooseHuman(view,createHumanMemory({profile:profileFor('seven',id),seed:23}),{skill:5}));assert.ok(decisions.every(d=>view.legalActions.some(a=>same(a,d.action))));assert.ok(new Set(decisions.map(d=>d.intent.goal)).size>=2);console.log('PROFILE SAMPLE',JSON.stringify(ids.map((id,i)=>({id,goal:decisions[i].intent.goal,action:decisions[i].action}))));});

test('Personality memory is observation-derived, persistent, and trait-sensitive',()=>{
 let s=createSevenCombined(71),v=seven.view(s,seven.actor(s));const m=createHumanMemory({profile:'balanced',seed:97});
 const a=chooseHuman(v,m,{skill:5,risk:0,patience:10,aggression:1,bluff:1}),b=chooseHuman(v,m,{skill:5,risk:10,patience:0,aggression:10,bluff:8});assert.ok(a.memory.behavior&&b.memory.behavior);assert.notEqual(a.intent.delayMs,b.intent.delayMs);
 assert.deepEqual(chooseHuman(v,clone(a.memory),{skill:5,risk:0,patience:10,aggression:1,bluff:1}),a);
 s=seven.dispatch(s,{seat:seven.actor(s),revision:s.revision,action:a.action}).state;
 // Observe a new revision with an opponent's publicly visible pressure change.
 const next=clone(v);next.revision++;next.game.military=next.actor===0?-5:5;const d=chooseHuman(next,a.memory,{skill:5,risk:0,patience:10,aggression:1,bluff:1});assert.ok(d.memory.behavior.pressure>0);assert.ok(d.memory.behavior.frustration>0);assert.ok(d.memory.behavior.observed.enemyMil===5);
 assert.ok(next.legalActions.some(x=>same(x,d.action)));
});
