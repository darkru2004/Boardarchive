import test from 'node:test';
import assert from 'node:assert/strict';
import {createMiddle,createMiddleAllies,middle,allyDefinitions} from '../games/duel-family/shared/games/middle.mjs';
import {allyFactions,edgeAllowed,raceAllowed,landmarkAllowed} from '../games/duel-family/shared/games/allies.mjs';
import research from '../games/duel-family/shared/data/expansion-research.mjs';
const clone=x=>JSON.parse(JSON.stringify(x));
const legal=s=>middle.legalActions(s,middle.actor(s));
const act=(s,a)=>{assert.ok(a,'missing action');const r=middle.dispatch(s,{seat:middle.actor(s),revision:s.revision,action:a});assert.ok(r.ok,r.error);return r.state;};
const resolve=s=>{for(let i=0;s.flow&&!s.result;i++){assert.ok(i<100);s=act(s,legal(s).find(a=>a.option!=='skip')??legal(s)[0]);}return s;};
function fixture(id,side='enter'){const s=createMiddleAllies(31),g=s.game,z=g.allies,seat=allyFactions.findIndex(ids=>ids.includes(id));g.turn=seat;z.hands[seat]=[id,...allyFactions[seat].filter(x=>x!==id).slice(0,2)].map((id,i)=>({id,status:i===0&&side==='exit'?'active':'hidden'}));z.power=seat===0?[2,0]:[0,2];return middle.restore(s);}
const call=(s,id,side='enter')=>act(s,legal(s).find(a=>a.kind==='ally_'+side&&a.id===id));
test('Allies inventory, positions and seat-safe hidden hand',()=>{
 assert.equal(createMiddle(1).game.allies,undefined);const s=createMiddleAllies(9);assert.deepEqual(s.game.allies.power,[1,1]);assert.equal(Object.keys(allyDefinitions).length,14);
 assert.deepEqual(s.game.allies.slots,research.allies.tokenSlots[1]);for(let seat=0;seat<2;seat++){const v=middle.view(s,seat);assert.equal(v.game.allies.hands[seat].length,3);assert.ok(v.game.allies.hands[seat].every(c=>c.id));assert.ok(v.game.allies.hands[1-seat].every(c=>c.back&&!c.id));}
 assert.deepEqual(middle.restore(clone(s)),s);
});
test('Before and after turn ally calls, only once per turn',()=>{
 let s=fixture('goldberry');const seat=middle.actor(s);const coins=s.game.players[seat].coins,n=s.game.draft.slots.filter(v=>v.cardId).length;s=resolve(call(s,'goldberry'));assert.equal(middle.actor(s),seat);assert.equal(s.game.players[seat].coins,coins+3);assert.equal(s.game.draft.slots.filter(v=>v.cardId).length,n);assert.ok(!legal(s).some(a=>a.kind.startsWith('ally_')));s=resolve(act(s,legal(s).find(a=>a.kind==='discard')));assert.equal(middle.actor(s),1-seat);assert.equal(s.game.allies.called,false);
 s=fixture('goldberry');s=resolve(act(s,legal(s).find(a=>a.kind==='discard')));assert.equal(s.game.allies.phase,'after');assert.ok(legal(s).some(a=>a.kind==='end_turn'));s=resolve(call(s,'goldberry'));assert.equal(s.game.allies.phase,'before');assert.equal(middle.actor(s),1-seat);
});
test('Persistent restrictions and Warg revelation',()=>{
 let s=resolve(call(fixture('shelob'),'shelob'));const r=s.game.allies.raceLocks[0][0];assert.ok(r&&!raceAllowed(s.game,0,r)&&raceAllowed(s.game,1,r));
 s=resolve(call(fixture('balrog'),'balrog'));const e=s.game.allies.edgeLocks[0][0];assert.ok(e&&!edgeAllowed(s.game,0,...e.split('>'))&&edgeAllowed(s.game,1,...e.split('>')));
 s=resolve(call(fixture('uruk-hai-chief'),'uruk-hai-chief'));const l=s.game.allies.landmarkLocks[0][0];assert.ok(l&&!landmarkAllowed(s.game,0,l)&&landmarkAllowed(s.game,1,l));
 s=resolve(call(fixture('tom-bombadil'),'tom-bombadil'));assert.equal(s.game.allies.ringBlocks[1],1);
 s=resolve(call(fixture('warg'),'warg'));assert.equal(s.game.allies.hands[0].filter(c=>c.status==='active').length,1);assert.equal(s.game.allies.power[0],0);
});
test('Grima forces only designated card while victim may still call an ally',()=>{
 let s=fixture('grima');s.game.allies.power=[1,1];s=resolve(call(s,'grima'));const forced=s.game.allies.forced[0];assert.ok(forced);const other=legal(s).find(a=>a.kind==='discard'&&a.slot!==forced.slot);s=resolve(act(s,other));assert.equal(middle.actor(s),0);assert.ok(legal(s).some(a=>a.kind==='ally_enter'));assert.ok(legal(s).filter(a=>!a.kind.startsWith('ally_')).every(a=>a.slot===forced.slot&&forced.allowed.includes(a.kind)));
});
test('All 28 ally enter/exit dispatches are reachable and restore safely',()=>{
 let count=0;for(const id of Object.keys(allyDefinitions))for(const side of ['enter','exit']){let s=fixture(id,side);s=resolve(call(s,id,side));assert.deepEqual(middle.restore(clone(s)),s);count++;}assert.equal(count,28);
});
test('Allies 200 seeded complete matches, hidden information and power conservation',()=>{
 const totals={games:0,actions:0,enter:0,exit:0,after:0,choices:{},effects:{},wins:{}};
 for(let seed=1;seed<=200;seed++){let s=createMiddleAllies(seed),rng=seed*839;for(let n=0;!s.result;n++){assert.ok(n<500,'deadlock '+seed);const seat=middle.actor(s),a=legal(s);assert.ok(a.length);const enemy=middle.view(s,1-seat);assert.equal(enemy.legalActions.length,0);if(enemy.pending)assert.equal(enemy.pending.options,undefined);assert.ok(enemy.game.allies.hands[seat].every(c=>c.status!=='hidden'||!c.id));assert.ok(enemy.game.draft.every(v=>v.face!=='back'||!v.definitionId));
 rng=(Math.imul(rng,1664525)+1013904223)>>>0;const calls=a.filter(a=>a.kind.startsWith('ally_'));const pool=calls.length&&rng%3!==0?calls:a;const move=pool[(rng>>>8)%pool.length];if(move.kind.startsWith('ally_')){const side=move.kind==='ally_enter'?'enter':'exit';totals[side]++;if(s.game.allies.phase==='after')totals.after++;const k=move.id+':'+side;totals.effects[k]=(totals.effects[k]??0)+1;}if(s.flow?.choice){const k=s.flow.choice.kind;totals.choices[k]=(totals.choices[k]??0)+1;}const next=act(s,move);assert.deepEqual(middle.restore(clone(next)),next);s=next;totals.actions++;}
 totals.games++;totals.wins[s.result.reason]=(totals.wins[s.result.reason]??0)+1;}
 assert.ok(totals.enter>0&&totals.exit>0&&totals.after>0);console.log('ALLIES AUDIT',JSON.stringify(totals));
});
