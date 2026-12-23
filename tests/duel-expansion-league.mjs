// Full round robin: 190 unordered character pairs, both seats, each expansion mode.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSevenPantheon,createSevenAgora,createSevenCombined,seven} from '../games/duel-family/shared/games/seven.mjs';
import {createMiddleAllies,middle} from '../games/duel-family/shared/games/middle.mjs';
import {chooseHuman,createHumanMemory} from '../games/duel-family/shared/ai/human.mjs';
import {characterIds,profileFor} from '../games/duel-family/shared/ai/character.mjs';
const chars=JSON.parse(readFileSync(new URL('../sdk/data/characters.json',import.meta.url))).characters.filter(x=>x.status!=='retired');
assert.deepEqual(chars.map(x=>x.id).sort(),[...characterIds].sort());
const modes={pantheon:[createSevenPantheon,seven,'seven'],agora:[createSevenAgora,seven,'seven'],combined:[createSevenCombined,seven,'seven'],allies:[createMiddleAllies,middle,'middle']};
const mode=process.argv[2];assert.ok(modes[mode],'unknown mode');
const [make,engine,kind]=modes[mode];
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),inc=(a,k)=>a[k]=(a[k]??0)+1;
const stats=Object.fromEntries(chars.map(c=>[c.id,{profile:profileFor(kind,c.id),skill:c.traits.skill,random:c.traits.random===true,games:0,wins:0,draws:0,losses:0,seatGames:[0,0],seatWins:[0,0],actions:0,decisions:0,goalChanges:0,goals:{},moves:{},winReasons:{},reserves:0,riskActions:0,pressureDecisions:0,normalDecisions:0,scoreGapSum:0}]));
const totals={mode,games:0,actions:0,restoreChecks:0,privacyChecks:0,illegal:0,wins:{},seatWins:[0,0],pairs:0,characters:stats};
for(let i=0;i<chars.length;i++)for(let j=i+1;j<chars.length;j++){
 totals.pairs++;
 const seed=101000+i*100+j;
 for(let swap=0;swap<2;swap++){
  const lineup=swap?[chars[j],chars[i]]:[chars[i],chars[j]];
  let state=make(seed),rnd=(seed^0x916b34)>>>0;
  const random=()=>{rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;return rnd/4294967296;};
  const memories=lineup.map(c=>createHumanMemory({profile:profileFor(kind,c.id),seed:seed+characterIds.indexOf(c.id)*133}));
  for(let step=0;!state.result;step++){
   assert.ok(step<500,mode+' '+lineup.map(c=>c.id).join('/')+' '+seed+' nonterminating');
   const seat=engine.actor(state),c=lineup[seat],st=stats[c.id],v=engine.view(state,seat),a=v.legalActions;assert.ok(a.length);
   let move;
   if(c.traits.random===true){move=a[Math.floor(random()*a.length)];}
   else{const prev=memories[seat].goal,d=chooseHuman(v,memories[seat],c.traits);move=d.action;assert.ok(Number.isFinite(d.intent.scoreGap)&&Number.isFinite(d.intent.delayMs));st.decisions++;inc(st.goals,d.intent.goal);if(prev&&prev!==d.intent.goal)st.goalChanges++;
    if(step%29===0){assert.deepEqual(chooseHuman(JSON.parse(JSON.stringify(v)),JSON.parse(JSON.stringify(memories[seat])),c.traits),d);}
    const before=memories[seat].behavior??{},after=d.memory.behavior??{};st.reserves+=Math.max(0,(after.reserves??0)-(before.reserves??0));st.riskActions+=Math.max(0,(after.risks??0)-(before.risks??0));st.normalDecisions+=Math.max(0,(after.decisions??0)-(before.decisions??0));if(d.intent.pressure!=='calm')st.pressureDecisions++;st.scoreGapSum+=d.intent.scoreGap;memories[seat]=d.memory;
   }
   assert.ok(a.some(x=>same(x,move)),mode+' illegal action '+JSON.stringify(move));
   if(step%13===0){const opponent=engine.view(state,1-seat);assert.equal(opponent.legalActions.length,0);if(opponent.pending)assert.equal(opponent.pending.options,undefined);assert.ok(opponent.game.draft.every(d=>d.face!=='back'||!d.definitionId));if(opponent.game.allies)assert.ok(opponent.game.allies.hands[seat].every(c=>c.status!=='hidden'||!c.id));if(opponent.game.agora)assert.ok(opponent.game.agora.players[seat].every(c=>c.used||!c.id));totals.privacyChecks++;assert.deepEqual(engine.restore(JSON.parse(JSON.stringify(state))),state);totals.restoreChecks++;}
   const next=engine.dispatch(state,{seat,revision:state.revision,action:move});assert.ok(next.ok,next.error);state=next.state;st.actions++;inc(st.moves,move.kind);totals.actions++;
  }
  totals.games++;inc(totals.wins,state.result.reason);
  for(let seat=0;seat<2;seat++){const st=stats[lineup[seat].id];st.games++;st.seatGames[seat]++;if(state.result.winner===null)st.draws++;else if(state.result.winner===seat){st.wins++;st.seatWins[seat]++;inc(st.winReasons,state.result.reason);totals.seatWins[seat]++;}else st.losses++;}
 }
}
assert.equal(totals.pairs,190);assert.equal(totals.games,380);for(const st of Object.values(stats)){assert.equal(st.games,38);assert.deepEqual(st.seatGames,[19,19]);assert.equal(st.wins+st.losses+st.draws,38);}
const ranking=Object.entries(stats).map(([id,s])=>({id,skill:s.skill,profile:s.profile,games:s.games,wins:s.wins,draws:s.draws,losses:s.losses,rate:Math.round((s.wins+s.draws*.5)/s.games*1000)/10,seatWins:s.seatWins,goalChanges:s.goalChanges,reserves:s.reserves,riskActions:s.riskActions,pressureDecisions:s.pressureDecisions,normalDecisions:s.normalDecisions,meanScoreGap:s.decisions?Math.round(s.scoreGapSum/s.decisions*100)/100:0,goals:s.goals,moves:s.moves,winReasons:s.winReasons})).sort((a,b)=>b.rate-a.rate||a.id.localeCompare(b.id));
console.log('ROUND_ROBIN_SUMMARY '+JSON.stringify({mode,games:totals.games,pairs:totals.pairs,actions:totals.actions,restoreChecks:totals.restoreChecks,privacyChecks:totals.privacyChecks,illegal:totals.illegal,winReasons:totals.wins,seatWins:totals.seatWins,ranking}));
