import test from 'node:test';
import assert from 'node:assert/strict';
import {createSevenCombined,seven,sevenCost,pantheonDefinitions} from '../games/duel-family/shared/games/seven.mjs';
import {agoraDefinitions} from '../games/duel-family/shared/games/agora.mjs';
import research from '../games/duel-family/shared/data/expansion-research.mjs';
const clone=x=>JSON.parse(JSON.stringify(x));
const legal=s=>seven.legalActions(s,seven.actor(s));
const act=(s,a)=>{const r=seven.dispatch(s,{seat:seven.actor(s),revision:s.revision,action:a});assert.ok(r.ok,r.error);return r.state;};
function advance(s,pred){for(let i=0;i<400&&!pred(s);i++){assert.ok(!s.result);s=act(s,legal(s)[0]);}assert.ok(pred(s));return s;}
function installGod(s,id){const g=s.game,z=g.pantheon,seat=seven.actor(s);if(!z.board.some(v=>v?.id===id)){const d=Object.values(z.decks).find(d=>d.includes(id));d.splice(d.indexOf(id),1);const i=z.board.findIndex(v=>v&&v.id!=='gate'&&v.id!=='enki'),old=z.board[i].id;z.decks[pantheonDefinitions.divinities.find(v=>v.id===old).myth].push(old);z.board[i]={id,owner:seat};}g.players[seat].coins=50;return seven.restore(s);}
const activate=(s,id)=>act(s,legal(s).find(a=>a.kind==='activate'&&a.slot===String(s.game.pantheon.board.findIndex(v=>v?.id===id))&&a.offerings.length===0&&!a.protectedSpend));
test('Combined official inventory and stage progression',()=>{
 let s=advance(createSevenCombined(6),s=>s.game.phase==='play'&&!s.flow);assert.equal(s.game.draft.slots.length,25);assert.equal(s.game.progressDisplay.length+s.game.progressUnused.length,15);assert.deepEqual(Object.keys(s.game.pantheon.tokens).sort(),[...research.combined.tokenSlots[1]].sort());
 s=advance(s,s=>s.game.stage===2&&!s.flow);assert.equal(s.game.players.flatMap(p=>p.mythology).length,5);assert.equal(s.game.pantheon.board.filter(Boolean).length,6);assert.deepEqual(Object.keys(s.game.pantheon.tokens).sort(),[...research.combined.tokenSlots[2]].sort());
 s=advance(s,s=>s.game.stage===3&&!s.flow);assert.equal(s.game.draft.slots.length,23);assert.equal(s.game.draft.slots.filter(v=>pantheonDefinitions.cards.some(d=>d.id===v.cardId)).length,3);assert.equal(s.game.draft.slots.filter(v=>agoraDefinitions.cards.some(d=>d.id===v.cardId)).length,3);assert.equal(s.game.players.flatMap(p=>p.offerings).length,3);
});
test('Mars respects Minerva and Poliorcetics; Neptune uses Agora military token effects',()=>{
 let s=installGod(advance(createSevenCombined(21),x=>x.game.stage===2&&!x.flow),'mars'),g=s.game,seat=seven.actor(s),o=1-seat;
 const sign=seat===0?1:-1;g.military=sign;g.pantheon.minerva=3*sign;const all=[g.progressDisplay,g.progressUnused,g.pantheon.enki,...g.players.map(p=>p.progress)];const src=all.find(a=>a.includes('poliorcetics'));src.splice(src.indexOf('poliorcetics'),1);g.players[seat].progress.push('poliorcetics');g.players[o].coins=10;s=activate(seven.restore(s),'mars');assert.equal(s.game.military,2*sign);assert.equal(s.game.pantheon.minerva,null);assert.equal(s.game.players[o].coins,9);
 s=installGod(advance(createSevenCombined(22),x=>x.game.stage===2&&!x.flow),'neptune');s=activate(s,'neptune');s=act(s,{kind:'choose',option:'0@6'});const before=s.game.players.map(p=>p.coins);s=act(s,{kind:'choose',option:'1@3'});assert.equal(s.flow.choice.kind,'agora_influence');assert.deepEqual(s.game.players.map(p=>p.coins),before);
});
test('Conspiracy activation precedes ordinary turn or Pantheon invocation',()=>{
 let s=installGod(advance(createSevenCombined(23),x=>x.game.stage===2&&!x.flow),'tanit');const seat=seven.actor(s),id='blackmail';const q=s.game;q.agora.conspiracyDeck.splice(q.agora.conspiracyDeck.indexOf(id),1);q.players[seven.actor(s)].conspiracies.push({id,prepared:null,used:false});
 s=act(seven.restore(s),legal(s).find(a=>a.kind==='prepare_conspiracy'&&a.id===id));while(s.flow)s=act(s,legal(s)[0]);s=advance(s,x=>seven.actor(x)===seat&&!x.flow);
 s=act(s,legal(s).find(a=>a.kind==='trigger_conspiracy'&&a.id===id));while(s.flow)s=act(s,legal(s).find(a=>a.option==='skip')??legal(s)[0]);assert.equal(seven.actor(s),seat);assert.ok(s.game.agora.triggered);assert.ok(!legal(s).some(a=>a.kind==='trigger_conspiracy'));assert.ok(legal(s).some(a=>a.kind==='activate'));s=activate(s,'tanit');assert.equal(s.game.agora.triggered,false);
});
test('Combined varied 160 games, exact restores, information isolation and action coverage',()=>{
 const totals={games:0,actions:0,activations:0,triggered:0,prepared:0,choices:{},wins:{},usedConspiracies:{},both:0};
 for(let seed=1;seed<=160;seed++){let s=createSevenCombined(seed),rng=seed*733,activated=false,triggered=false;for(let n=0;!s.result;n++){assert.ok(n<500,'deadlock '+seed);const seat=seven.actor(s),a=legal(s);assert.ok(a.length);const other=seven.view(s,1-seat);assert.equal(other.legalActions.length,0);if(other.pending)assert.equal(other.pending.options,undefined);assert.ok(other.game.draft.every(d=>d.face!=='back'||!d.definitionId));assert.ok(other.game.agora.players[seat].every(c=>c.used||!c.id));assert.ok(other.game.players.every(p=>!('conspiracies'in p)));
 rng=(Math.imul(rng,1664525)+1013904223)>>>0;const priority=a.filter(x=>['activate','trigger_conspiracy','prepare_conspiracy'].includes(x.kind)||x.kind==='build'&&agoraDefinitions.cards.some(c=>c.id===s.game.draft.slots.find(v=>v.id===x.slot)?.cardId));const pool=priority.length&&rng%3!==0?priority:a;const move=pool[(rng>>>8)%pool.length];if(move.kind==='activate'){totals.activations++;activated=true;}if(move.kind==='trigger_conspiracy'){totals.triggered++;triggered=true;}if(move.kind==='prepare_conspiracy')totals.prepared++;if(s.flow?.choice){const k=s.flow.choice.kind;totals.choices[k]=(totals.choices[k]??0)+1;}
 const next=act(s,move);assert.deepEqual(seven.restore(clone(next)),next);s=next;totals.actions++;}
 totals.games++;if(activated&&triggered)totals.both++;totals.wins[s.result.reason]=(totals.wins[s.result.reason]??0)+1;for(const c of s.game.players.flatMap(p=>p.conspiracies).filter(c=>c.used))totals.usedConspiracies[c.id]=(totals.usedConspiracies[c.id]??0)+1;}
 assert.ok(totals.both>0);console.log('COMBINED AUDIT',JSON.stringify(totals));
});

test('Combined placement positions independently match recorded BGA Age I/II boards',()=>{
 const expected={1:['r1x-1','r1x3','r3x-5','r3x-1','r3x5'],2:['r1x-5','r1x-1','r1x5']};
 assert.deepEqual(research.combined.tokenSlots,expected);
 assert.equal(research.agora.conspiracies.length,16);
 const coercion=research.agora.conspiracies.find(c=>c.id==='coercion');assert.deepEqual(coercion.colors,['blue','green']);assert.deepEqual(coercion.then,['move_influence']);assert.equal(coercion.noExchangeFallback,'place_influence');
 const coup=research.agora.conspiracies.find(c=>c.id==='coup');assert.equal(coup.amount,2);
});
