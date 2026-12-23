import test from 'node:test';
import assert from 'node:assert/strict';
import {createSeven,createSevenPantheon,seven,sevenScore,sevenCost,pantheonDefinitions} from '../games/duel-family/shared/games/seven.mjs';
const clone=x=>JSON.parse(JSON.stringify(x));
const act=(s,a)=>{const r=seven.dispatch(s,{seat:seven.actor(s),revision:s.revision,action:a});assert.ok(r.ok,r.error);return r.state;};
const choose=(s,option)=>act(s,{kind:'choose',option});
const legal=s=>seven.legalActions(s,seven.actor(s));
function playUntil(s,pred,limit=250){for(let i=0;i<limit&&!pred(s);i++){assert.ok(!s.result);s=act(s,legal(s)[0]);}assert.ok(pred(s));return s;}
function ageTwo(seed=1){return playUntil(createSevenPantheon(seed),s=>s.game.stage===2&&!s.flow);}
function fixture(s,id,seat=0){const g=s.game,z=g.pantheon;const existing=z.board.findIndex(x=>x?.id===id);if(existing<0){const deck=Object.values(z.decks).find(d=>d.includes(id));deck.splice(deck.indexOf(id),1);const slot=z.board.findIndex(v=>v&&v.id!=='gate');const old=z.board[slot].id;const myth=pantheonDefinitions.divinities.find(v=>v.id===old).myth;z.decks[myth].push(old);z.board[slot]={id,owner:seat};if(old==='enki'){g.progressUnused.push(...z.enki);z.enki=[];}}g.turn=seat;g.players[seat].coins=50;return seven.restore(s);}
function activate(s,id){const i=s.game.pantheon.board.findIndex(x=>x?.id===id);const a=legal(s).find(a=>a.kind==='activate'&&a.slot===String(i)&&a.offerings.length===0&&!a.protectedSpend);assert.ok(a);return act(s,a);}
test('base setup remains default; Pantheon setup and hidden projections',()=>{
 assert.equal(createSeven(1).game.pantheon,undefined);
 let s=createSevenPantheon(6);assert.equal(s.game.progressDisplay.length,5);assert.equal(s.game.progressUnused.length,8);
 s=playUntil(s,x=>x.flow?.choice?.kind==='pantheon_place');
 const actor=seven.actor(s),other=1-actor;assert.equal(seven.view(s,other).pending.options,undefined);
 s=act(s,legal(s)[0]);const a=seven.view(s,actor).game.pantheon.board,b=seven.view(s,other).game.pantheon.board;
 assert.ok(a.some(x=>x?.id));assert.ok(b.some(x=>x?.back));assert.ok(!b.some(x=>x?.id));assert.deepEqual(seven.restore(clone(s)),s);
 s=playUntil(s,x=>x.game.stage===2&&!x.flow);assert.equal(s.game.pantheon.board.filter(Boolean).length,6);assert.equal(s.game.pantheon.board.filter(x=>x.id==='gate').length,1);
 assert.equal(s.game.players.flatMap(p=>p.mythology).length,5);assert.equal(Object.keys(s.game.pantheon.tokens).length,3);
});
test('Mars, Minerva, Astarte, Tanit activation and protected payment',()=>{
 let s=fixture(ageTwo(21),'mars');s.game.military=0;s.game.pantheon.minerva=2;let n=s.game.draft.slots.filter(x=>x.cardId).length;s=activate(s,'mars');assert.equal(s.game.military,1);assert.equal(s.game.pantheon.minerva,null);assert.equal(s.game.draft.slots.filter(x=>x.cardId).length,n);
 s=fixture(ageTwo(22),'astarte');s=activate(s,'astarte');assert.equal(s.game.players[0].protectedCoins,7);assert.equal(sevenScore(s.game,0).divinities,7);
 s=fixture(ageTwo(23),'tanit');const before=s.game.players[0].coins,i=s.game.pantheon.board.findIndex(x=>x.id==='tanit');s=activate(s,'tanit');assert.equal(s.game.players[0].coins,before-(3+i)+12);
});
test('Zeus can remove a hidden card, claims its offering, preserves no duplicate locations',()=>{
 let s=fixture(ageTwo(8),'zeus');const slot=Object.keys(s.game.pantheon.tokens)[0],offer=s.game.pantheon.tokens[slot],id=s.game.draft.slots.find(x=>x.id===slot).cardId;s=activate(s,'zeus');assert.equal(s.flow.choice.kind,'pantheon_zeus');s=choose(s,slot);assert.ok(s.game.discard.includes(id));assert.ok(s.game.players[0].offerings.includes(offer));assert.ok(!Object.hasOwn(s.game.pantheon.tokens,slot));assert.deepEqual(seven.restore(clone(s)),s);
});
test('Pantheon stage III replaces guilds and offers temple free chains',()=>{
 let s=playUntil(createSevenPantheon(15),x=>x.game.stage===3&&!x.flow);const g=s.game,ids=g.draft.slots.map(x=>x.cardId);assert.equal(ids.filter(id=>id.startsWith('temple-')&&pantheonDefinitions.cards.some(c=>c.id===id)).length,3);
 const temple=pantheonDefinitions.cards.find(c=>ids.includes(c.id));g.players[0].mythology.push(temple.myth);assert.equal(sevenCost(g,0,temple.id).coins,0);assert.equal(sevenCost(g,0,temple.id).free,true);
});
test('Pantheon seeded full games, save/restore, private views and legal action integrity',()=>{
 const totals={games:0,actions:0,activations:0,choices:{},wins:{}};
 for(let seed=1;seed<=160;seed++){let s=createSevenPantheon(seed),rng=seed*713;for(let n=0;!s.result;n++){assert.ok(n<300,'deadlock '+seed);const seat=seven.actor(s),a=legal(s);assert.ok(a.length);const other=seven.view(s,1-seat);assert.equal(other.legalActions.length,0);if(other.pending)assert.equal(other.pending.options,undefined);assert.ok(other.game.draft.every(d=>d.face!=='back'||!d.definitionId));rng=(Math.imul(rng,1664525)+1013904223)>>>0;const move=a[rng%a.length];if(move.kind==='activate')totals.activations++;if(s.flow?.choice)totals.choices[s.flow.choice.kind]=(totals.choices[s.flow.choice.kind]??0)+1;
 const next=act(s,move);assert.deepEqual(seven.restore(clone(next)),next);s=next;totals.actions++;}
 totals.games++;totals.wins[s.result.reason]=(totals.wins[s.result.reason]??0)+1;}
 assert.ok(totals.activations>0);console.log('PANTHEON AUDIT',JSON.stringify(totals));
});
