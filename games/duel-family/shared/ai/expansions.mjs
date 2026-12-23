// Expansion policy: exclusively public view, legal actions and remembered personality.
// No simulation of hidden decks, no authoritative game-state access.
import S from '../data/seven-wonders-data.mjs';
import M from '../data/middle-earth-data.mjs';
import R from '../data/expansion-research.mjs';
import {pantheonDefinitions,sevenCost} from '../games/seven.mjs';
import {agoraDefinitions} from '../games/agora.mjs';
import {middleCost} from '../games/middle.mjs';
import {allyDefinitions} from '../games/allies.mjs';
import {policyFor} from './character.mjs';
import layouts from '../data/layouts.mjs';
import {agoraLayouts} from '../core/draft.mjs';
const index=xs=>Object.fromEntries(xs.map(x=>[x.id,x]));
const C=index([...S.cards,...pantheonDefinitions.cards,...agoraDefinitions.cards]),W=index([...S.wonders,...pantheonDefinitions.wonders,...agoraDefinitions.wonders]),T=index([...S.progressTokens,...pantheonDefinitions.progress,...agoraDefinitions.progress]),MC=index(M.cards),ML=index(M.landmarks),MT=index(M.allianceTokens);
const gods=index(R.pantheon.divinities),plots=index(R.agora.conspiracies);
const sum=a=>a.reduce((n,x)=>n+x,0),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),copy=x=>JSON.parse(JSON.stringify(x));
const neutral=()=>({economy:0,pressure:0,symbols:0,position:0,politics:0,utility:0});
const vec=(k,n)=>({...neutral(),[k]:n});
const add=(...vs)=>Object.fromEntries(Object.keys(neutral()).map(k=>[k,sum(vs.map(v=>v?.[k]??0))]));
const scale=(v,n)=>Object.fromEntries(Object.entries(v).map(([k,x])=>[k,x*n]));
const score=(v,w)=>sum(Object.keys(v).map(k=>v[k]*(w[k]??1)));
const weights={balanced:{economy:1,pressure:1,symbols:1,position:1,politics:1,utility:1},builder:{economy:1.55,pressure:.72,symbols:.92,position:1.10,politics:.92,utility:1.0},aggressor:{economy:.85,pressure:1.6,symbols:.9,position:1.20,politics:1.2,utility:1},collector:{economy:1,pressure:.75,symbols:1.65,position:.95,politics:.95,utility:1},tactician:{economy:.95,pressure:1.05,symbols:.92,position:1.35,politics:1.6,utility:1.15},opportunist:{economy:1.0,pressure:1.15,symbols:1.05,position:1,politics:1.1,utility:1.45}};
const defs=(g,s)=>g.kind==='seven'?[...g.players[s].cards.map(x=>C[x]),...g.players[s].progress.map(x=>T[x]),...g.players[s].built.map(x=>W[x.id])]:[...g.players[s].cards.map(x=>MC[x]),...g.players[s].tokens.map(x=>MT[x])];
function symbols(g,s){const p=g.players[s],es=defs(g,s).filter(Boolean).flatMap(d=>d.effects),seven=g.kind==='seven';return [...es.filter(e=>e.op===(seven?'science':'race_symbol')).map(e=>seven?e.symbol:e.race),...(p.divinities?.includes('ishtar')?['law']:[]),...(p.snakeSymbol?[p.snakeSymbol]:[])];}
const influence=(g,s)=>g.agora?.chambers.filter(c=>c.controller===s).length??0;
function ctx(g,s){const seven=g.kind==='seven',p=g.players[s],o=g.players[1-s],sym=symbols(g,s),osym=symbols(g,1-s),left=g.draft.filter(x=>x.face!=='empty').length;return {g,s,p,o,seven,sym,osym,left,early:clamp(((3-g.stage)*20+left)/50,0,1),mil:seven?g.military*(s===0?1:-1):g.ring[s],enemyMil:seven?-g.military*(s===0?1:-1):g.ring[1-s],money:p.coins<3?1.5:p.coins<7?1:.55,senate:influence(g,s),enemySenate:influence(g,1-s)};}
function symValue(c,sym){const n=new Set(c.sym).size;if(!c.sym.includes(sym))return n===5?10000:2.0+n*.85;return c.sym.filter(x=>x===sym).length===1?3.8:.25;}
function unitValue(c,r,n=1,enemy=false){const b=c.g.board?.[r];if(!b)return 0;const s=c.s,o=1-s;if(enemy){const hit=Math.min(n,b.units[o]);return hit*(b.units[o]<=n&&b.fortress!==o?(c.g.presence[o]>=6?7:2.8):1.05);}if(b.units[s]||b.fortress===s)return .8+Math.min(n,2)*.35;if(b.units[o]>=n)return 1.0*n;return (c.g.presence[s]>=6?6.4:2.6)+Math.min(n,2)*.4;}
function advanceValue(c,n){let steps=n;if(c.seven&&c.g.pantheon?.minerva!==null&&c.g.pantheon?.minerva!==undefined){const gap=(c.g.pantheon.minerva-c.g.military)*(c.s===0?1:-1);if(gap>0)steps=Math.min(steps,gap-1);}if(!c.seven)steps=Math.max(0,steps-(c.g.allies?.ringBlocks[c.s]??0));const limit=c.seven?9:14;if(c.mil+steps>=limit)return 10000;return steps*(1.65+Math.max(0,c.mil)*(c.seven?.23:.3));}
function effect(c,e){const op=e.op,n=e.amount??1,early=c.early;switch(op){
case 'produce':case 'produce_skills':case 'produce_choice':case 'produce_skill_choice':case 'trade_discount':case 'discount_resources':case 'receive_opponent_trade':case 'wild_skill':case 'pantheon_discount':case 'pantheon_engineering':return vec('economy',2.2+4*early);
case 'coins':return vec('economy',n*c.money);
case 'coins_per_own':case 'coins_per_max_city':return vec('economy',2.8*c.money);
case 'coins_on_chain':case 'discard_multiplier':return vec('economy',1.5+3*early);
case 'opponent_loses_coin':case 'opponent_loses_coins':case 'enemy_coin_loss':return vec('utility',Math.min(c.o.coins,n)*.75);
case 'science':case 'race_symbol':return vec('symbols',symValue(c,e.symbol??e.race));
case 'choose_unused_progress':return vec('symbols',4.1);case 'choose_race_token':case 'top_alliance':return vec('symbols',3.5+new Set(c.sym).size*.42);
case 'shields':case 'ring_advance':return vec('pressure',advanceValue(c,n));
case 'bonus_shield':case 'pantheon_poliorcetics':return vec('pressure',2+early*4);
case 'vp':return vec('position',n*.84);
case 'vp_per_progress':return vec('position',c.p.progress.length*n+2);
case 'vp_per_max_city':case 'vp_richest_city':return vec('position',4);
case 'pantheon_mysticism':return vec('position',2*((c.p.mythology?.length??0)+(c.p.offerings?.length??0))+2*early);
case 'extra_turn':case 'wonder_extra_turn':return vec('utility',3.6);
case 'build_discard_free':case 'free_discard_build':case 'random_discard_build_free':case 'choose_discard_build_free':return vec('utility',(c.g.discard?.length??c.g.discardCount??0)>0?5.4:0);
case 'agora_politician':return vec('politics',2.6+Math.min(4,c.p.cards.filter(id=>C[id]?.color==='blue').length)*.65+c.senate*.6);
case 'agora_conspirator':case 'agora_conspire':case 'agora_curia':return vec('politics',4.1);
case 'agora_place':case 'agora_move':return vec('politics',c.senate>=5?8:3);
case 'pantheon_theater':return vec('utility',5.8);
case 'place_units':case 'deploy':case 'deploy_split':case 'place_units_split':return vec('position',Math.max(0,...(e.regions??(e.region&&e.region!=='any'?[e.region]:M.regions)).map(r=>unitValue(c,r,n))));
case 'place_fortress':return vec('position',unitValue(c,e.region,2)+1);
case 'move':case 'move_units':return vec('position',Math.min(n,2)*1.4+(c.g.presence?.[c.s]>=5?1.1:0));
case 'remove_enemy_unit':return vec('position',Math.max(0,...M.regions.map(r=>unitValue(c,r,n,true))));
case 'remove_all_enemy_units_one_region':return vec('position',Math.max(0,...M.regions.map(r=>unitValue(c,r,15,true))));
case 'destroy_enemy_fortress':return vec('position',M.regions.some(r=>c.g.board?.[r].fortress===1-c.s)?4:0);
case 'delay_nazgul':return vec('pressure',n*(1+c.enemyMil*.22));
case 'choose_ring_or_deploy':return add(vec('pressure',1.6),vec('position',2.0));
case 'lock_enemy_alliance_stack':return vec('symbols',(c.g.allies?.raceLocks[1-c.s].length??0)<5?2.7+new Set(c.osym).size*.42:0);case 'discard_enemy_alliance':return vec('symbols',c.o.tokens?.length?3.4+new Set(c.osym).size*.5:0);
case 'lock_enemy_landmark':return vec('position',c.g.landmarkMarket.some(id=>!c.g.allies?.landmarkLocks[1-c.s].includes(id))?3.8:0);case 'free_landmark':return vec('position',c.g.landmarkMarket.some(id=>!c.g.allies?.landmarkLocks[c.s].includes(id))?5.2:0);
case 'block_enemy_edge':return vec('position',c.g.allies?.edgeLocks[1-c.s].length<M.regionEdges.length?2.8:0);case 'remove_enemy_unit_each_edge_endpoint':return vec('position',Math.max(0,...M.regionEdges.map(([a,b])=>unitValue(c,a,1,true)+unitValue(c,b,1,true))));
case 'force_random_enemy_ally_reveal_no_enter':return vec('utility',c.g.allies?.hands[1-c.s].some(x=>x.status==='hidden')?3.9:0);case 'copy_enemy_active_ally_exit':return vec('utility',c.g.allies?.hands[1-c.s].some(x=>x.status==='active')?5.2:0);
case 'discard_enemy_grey':case 'steal_enemy_grey':case 'destroy_enemy_card':case 'steal_card':return vec('economy',c.o.cards.some(id=>(c.seven?C:MC)[id]?.color===(e.color??'grey'))?3.6+early:0);
case 'discard_available_no_coins':case 'force_enemy_draft_card':return vec('utility',c.left>1?2.6*n:0);
case 'on_color':case 'on_landmark':return scale(effect(c,e.effect),.7+early);
case 'red_any_region':case 'red_bonus_units':case 'ignore_landmark_surcharge':case 'maneuver_choice':return vec('position',3.4);
default:return neutral();}}
function value(c,d){if(!d)return neutral();let v=add(...d.effects.map(e=>effect(c,e)));if(d.myth){const n=c.p.cards.filter(id=>C[id]?.myth).length;v=add(v,vec('position',[5,7,9][Math.min(n,2)]));}if(d.id==='corruption')v=add(v,vec('economy',3+4*c.early));if(d.id==='organized-crime')v=add(v,vec('politics',3+3*c.early));return v;}
function quote(c,id,special){try{const q=c.seven?sevenCost(c.g,c.s,id,special):middleCost(c.g,c.s,id,special);return Number.isFinite(q.coins)?q.coins:0;}catch{return 0;}}
function godValue(c,id){const d=gods[id];if(!d)return vec('utility',5.4);switch(id){case 'ishtar':return effect(c,{op:'science',symbol:'law'});case 'nisaba':return vec('symbols',Math.max(0,...c.osym.map(s=>symValue(c,s))));case 'astarte':return vec('position',6);case 'baal':return vec('economy',c.o.cards.some(x=>['brown','grey'].includes(C[x]?.color))?6:0);case 'enki':return vec('symbols',5);case 'zeus':return vec('utility',c.left>1?5:2);case 'anubis':return vec('utility',c.o.built.length?5:1);case 'isis':return vec('utility',c.g.discard.length&&c.p.wonders.length>c.p.built.length?7:0);case 'ra':return vec('utility',c.o.wonders.length>c.o.built.length?4.5:0);case 'minerva':return vec('pressure',c.enemyMil>=5?7:3);case 'neptune':return vec(c.g.agora?'politics':'utility',4.6);default:return effect(c,d);}}
function plotValue(c,id){const d=plots[id];if(!d)return neutral();const bonus=d.then?.length?vec('politics',1.6+c.senate*.45):neutral();let v=vec('utility',2.8);switch(d.op){case 'shields':v=effect(c,d);break;case 'influence_sequence':v=vec('politics',5+c.senate*.6);break;case 'steal_half_coins_ceil':v=vec('economy',Math.ceil(c.o.coins/2)*c.money);break;case 'coins_by_influence_both':v=vec('economy',c.g.agora.chambers.reduce((n,x)=>n+x.cubes[c.s],0)*.6+c.g.agora.chambers.reduce((n,x)=>n+x.cubes[1-c.s],0)*.35);break;case 'choose_unused_progress':v=vec('symbols',c.g.progressUnusedCount?4.8:0);break;case 'lock_progress':v=vec('symbols',c.o.progress.length||c.g.progressDisplay.length?4.5:1);break;case 'swap_same_color':v=vec('symbols',c.o.cards.some(x=>d.colors.includes(C[x]?.color))?4.6:1);break;case 'steal_unbuilt_wonder':v=vec('utility',c.o.wonders.length>c.o.built.length?5:0);break;case 'destroy_built_wonder':v=vec('utility',c.o.built.length?5.5:0);break;case 'discard_enemy_card':v=vec('utility',c.o.cards.some(x=>C[x]?.color===d.color)?4.3:0);break;case 'steal_card':v=vec('economy',c.o.cards.some(x=>d.colors.includes(C[x]?.color))?5.3:0);break;case 'free_last_row_non_senator':v=vec('utility',c.g.draft.some(x=>x.row===0&&x.face!=='empty')?5.2:0);break;case 'free_setup_omission':v=vec('utility',4.4+c.g.stage*.45);break;case 'discard_available':v=vec('utility',c.left>1?4.4:c.left?2:0);break;}return add(v,bonus);}
function influenceChoice(c,id){const cs=c.g.agora.chambers;const [a,b]=id.slice(1).split('>').map(Number);const n=cs.map(x=>[...x.cubes]);if(id[0]==='p')n[a][c.s]++;else if(id[0]==='r')n[a][1-c.s]--;else if(id[0]==='m'){n[a][c.s]--;n[b][c.s]++;}else return vec('politics',3.2);const ctl=(v)=>v[0]===v[1]?null:v[0]>v[1]?0:1;const before=cs.map(x=>x.controller),after=n.map(ctl);if(after.every(x=>x===c.s))return vec('politics',10000);let v=0;for(let i=0;i<6;i++){const q=R.agora.senate.chamberVP[i],old=before[i],now=after[i];v+=((now===c.s?1:now===1-c.s?-1:0)-(old===c.s?1:old===1-c.s?-1:0))*(2+q*.5);v+=.18*(n[i][c.s]-cs[i].cubes[c.s]);}return vec('politics',v);}
function pending(c,v,id){const k=v.pending.kind;if(id==='skip')return neutral();if(k==='agora_influence')return influenceChoice(c,id);
 if(k==='pantheon_place'){const [god,i]=id.split('@');return scale(godValue(c,god),1+(c.s===0?5-Number(i):Number(i))*.06);}
 if(['pantheon_gate','pantheon_theater_god'].includes(k))return godValue(c,id);
 if(k==='pantheon_theater_myth')return vec('utility',3.5);
 if(['pantheon_enki','progress','unused_progress','agora_other_progress','agora_other_wrapped'].includes(k))return value(c,T[id]);
 if(k==='pantheon_minerva')return vec('pressure',Math.abs(Number(id)-c.g.military)===1&&Math.sign(Number(id)-c.g.military)===(c.s===0?-1:1)?6:2);
 if(k==='pantheon_snake')return vec('symbols',symValue(c,C[id]?.effects.find(e=>e.op==='science')?.symbol));
 if(k==='pantheon_zeus'||k==='agora_free_slot'||k==='agora_discard_slot'||k==='ally_discard_slot'||k==='ally_force'){const d=c.g.draft.find(x=>x.slotId===id),def=(c.seven?C:MC)[d?.definitionId];return add(scale(value(c,def),.65),vec('utility',c.g.pantheon?.tokens[id]!==undefined?3:1));}
 if(k==='agora_conspire'||k==='agora_curia_trigger')return plotValue(c,id);
 if(k==='agora_swap'){const [a,b]=id.split('@');return add(value(c,C[a]),scale(value(c,C[b]),-.8));}
 if(k==='agora_lock_progress'||k==='agora_steal_card'||k==='agora_discard_enemy'||k==='pantheon_baal'||k==='destroy'||k==='destroy_card'||k==='ally_discard_grey'||k==='ally_steal_grey')return value(c,C[id]??MC[id]??T[id]);
 if(k==='pantheon_isis_wonder'||k==='pantheon_ra'||k==='agora_steal_wonder'||k==='agora_destroy_wonder'||k==='pantheon_anubis')return value(c,W[id.split('@').at(-1)]);
 if(k==='pantheon_isis_card')return vec('utility',2);
 if(k==='ally_copy_exit')return add(...(allyDefinitions[id]?.exit??[]).map(e=>effect(c,e)));
 if(k==='ally_free_landmark')return value(c,ML[id]);
 if(k==='ally_ring_or_deploy')return effect(c,id==='ring'?{op:'ring_advance',amount:1}:{op:'deploy',amount:1});
 if(k==='alliance')return value(c,MT[id]);
 if(k==='recover'||k==='ally_recover'||k==='agora_free_omitted')return value(c,(c.seven?C:MC)[id]);
 if(k==='deploy'||k==='split')return vec('position',sum(id.split('+').map(r=>unitValue(c,r,v.pending.amount??1))));
 if(k==='move'){const [a,b]=id.split('>');return vec('position',unitValue(c,b,1)-(c.g.board[a].units[c.s]===1&&c.g.board[a].fortress!==c.s?3:0));}
 if(k==='remove_unit'||k==='ally_remove_all')return vec('position',unitValue(c,id,k==='ally_remove_all'?15:1,true));
 if(k==='optional')return id==='use'?effect(c,v.pending.effect??{op:'coins',amount:1}):neutral();
 if(k==='next_first')return vec('utility',Number(id)===c.s?2:0);
 if(k==='replay')return vec('utility',id==='use'?4:0);
 if(k==='race_stack'||k==='ally_race'){const known=c.g.knownTokens?.[id]??[];const candidates=known.length?known.slice(0,1):Object.keys(MT).filter(x=>MT[x].race===id&&!c.g.players.some(p=>p.tokens.includes(x)));return candidates.length?scale(add(...candidates.map(x=>value(c,MT[x]))),1/candidates.length):neutral();}
 if(k==='ally_lock_race')return vec('symbols',2+(c.g.allianceCounts?.[id]??0)*.5+c.osym.filter(x=>x===id).length*.7);
 if(k==='ally_discard_alliance')return value(ctx(c.g,1-c.s),MT[id]);
 if(k==='ally_lock_landmark')return value(ctx(c.g,1-c.s),ML[id]);
 if(k==='ally_block_edge'){const [a,b]=id.split('>');return vec('position',1.1+(c.g.board[a].units[1-c.s]+c.g.board[b].units[1-c.s])*.6+unitValue(c,a,1,true)*.3+unitValue(c,b,1,true)*.3);}
 if(k==='ally_random_chapter')return vec('utility',2+Number(id)*.6);
 if(k==='remove_fortress')return vec('position',c.g.board[id].units[1-c.s]===0?4.8:2.3);
 if(k==='maneuver')return id==='move_unit'?effect(c,{op:'move_units',amount:1}):id==='remove_enemy_unit'?effect(c,{op:'remove_enemy_unit',amount:1}):vec('utility',Math.min(1,c.o.coins)*.75);
 if(k==='pantheon_neptune_remove'||k==='pantheon_neptune_apply'){const [s,t]=id.split('@').map(Number);return vec(c.g.agora?'politics':'utility',(k.endsWith('apply')?1:-1)*(s===c.s?1:-1)*(t===6?4:2)+4);}
 if(k==='agora_relocate'){const [from,i,to]=id.split('@').map(Number),a=c.g.agora.chambers[from],b=c.g.agora.chambers[to];return vec('politics',(b.controller===c.s?3:b.controller===null?1:-2)-(a.controller===c.s?2:0));}
 if(k==='agora_conspire_return')return vec('utility',id==='bottom'?1.1:1);
 return vec('utility',1);}
function actionValue(c,v,a){if(v.pending)return pending(c,v,a.option);const g=c.g,draft=g.draft.find(x=>x.slotId===a.slot),d=(c.seven?C:MC)[draft?.definitionId];switch(a.kind){
case 'select_wonder':return value(c,W[a.id]);
case 'discard':return add(vec('economy',(c.seven?2+c.p.cards.filter(id=>C[id]?.color==='yellow').length:g.stage)*c.money),vec('utility',d?1.1:0));
case 'build':return add(value(c,d),vec('economy',-quote(c,d.id,false)*c.money*.8));
case 'wonder':case 'landmark':return add(value(c,(c.seven?W:ML)[a.id]),vec('economy',-quote(c,a.id,true)*c.money*.8));
case 'activate':{const slot=Number(a.slot),id=g.pantheon.board[slot]?.id;const cost=Math.max(0,R.pantheon.slotCost[c.s][slot]*(id==='gate'?2:1)-(c.p.built.some(w=>w.id==='sanctuary')?2:0)-sum(a.offerings??[]));return add(godValue(c,id),vec('economy',-cost*c.money*.65),vec('utility',-(a.offerings?.length??0)*.25));}
case 'prepare_conspiracy':{const v=plotValue(c,a.id);return add(scale(v,.72),vec('utility',g.stage<3?2.0:.8));}
case 'trigger_conspiracy':return add(plotValue(c,a.id),vec('utility',1.1));
case 'ally_enter':case 'ally_exit':{const side=a.kind==='ally_enter'?'enter':'exit',es=allyDefinitions[a.id][side],v=add(...es.map(e=>effect(c,e))),cost=side==='enter'?1:2,power=g.allies.power[c.s],exitPlan=side==='enter'&&g.stage<3?Math.min(2,score(add(...allyDefinitions[a.id].exit.map(e=>effect(c,e))),weights.balanced)*.16):0;return add(scale(v,.9),vec('utility',-(g.stage===3?.2:side==='enter'?1.6:.65)*cost+(g.allies.phase==='after'?1.05:0)+exitPlan+(side==='exit'&&power>=3?.8:0)));}
case 'end_turn':return vec('utility',.7);
default:return neutral();}}
function rng(m){m.rng=(Math.imul(m.rng,1664525)+1013904223)>>>0;return m.rng/4294967296;}
const axis=(t,k,d=5)=>Number.isFinite(t?.[k])?clamp(t[k],0,10):d;
function exposedAfter(c,a){if(!['build','discard','wonder','prepare_conspiracy'].includes(a.kind))return 0;const layout=(c.g.agora?agoraLayouts:layouts)[c.g.stage-1]??[],live=new Set(c.g.draft.filter(d=>d.face!=='empty').map(d=>d.slotId));live.delete(a.slot);return layout.filter(x=>live.has(x.id)&&x.coveredBy.includes(a.slot)&&x.coveredBy.every(id=>!live.has(id))&&c.g.draft.some(d=>d.slotId===x.id&&d.face==='back')).length;}
function visibleThreat(c,a){if(!['build','discard','wonder','prepare_conspiracy'].includes(a.kind))return 0;const d=c.g.draft.find(x=>x.slotId===a.slot);if(d?.face!=='front')return 0;const enemy=ctx(c.g,1-c.s),def=(c.seven?C:MC)[d.definitionId];if(!def)return 0;const v=value(enemy,def),n=score(v,weights.balanced);if(Object.values(v).some(x=>x>=10000))return 8;return Math.min(5,n*.32);}
function personality(c,m,t){const risk=axis(t,'risk'),patience=axis(t,'patience'),aggression=axis(t,'aggression'),bluff=axis(t,'bluff'),skill=axis(t,'skill');const last=m.behavior?.observed??null;
 const snap={stage:c.g.stage,enemyMil:c.enemyMil||0,enemySenate:c.enemySenate,enemySymbols:new Set(c.osym).size,ownMil:c.mil||0,ownSenate:c.senate,ownSymbols:new Set(c.sym).size,ownPresence:c.g.presence?.[c.s]??0,enemyPresence:c.g.presence?.[1-c.s]??0,ownCoins:c.p.coins};
 const pressure=last?Math.max(0,snap.enemyMil-last.enemyMil)*.7+Math.max(0,snap.enemySymbols-last.enemySymbols)*.9+Math.max(0,snap.enemySenate-last.enemySenate)*.6+Math.max(0,snap.enemyPresence-last.enemyPresence)*.5:0;
 const setback=last?Math.max(0,last.ownMil-snap.ownMil)*.65+Math.max(0,last.ownSenate-snap.ownSenate)*.8+Math.max(0,last.ownSymbols-snap.ownSymbols)+Math.max(0,last.ownPresence-snap.ownPresence)*.6:0;
 const progress=last?Math.max(0,snap.ownMil-last.ownMil)*.35+Math.max(0,snap.ownSenate-last.ownSenate)*.5+Math.max(0,snap.ownSymbols-last.ownSymbols)*.7:0;
 const b={...(m.behavior??{}),observed:snap,frustration:clamp((m.behavior?.frustration??0)*.82+setback*(.35+(10-patience)*.06),0,5),confidence:clamp((m.behavior?.confidence??0)*.88+progress-.2*setback,0,4),pressure:clamp((m.behavior?.pressure??0)*.83+pressure,0,6),decisions:m.behavior?.decisions??0,pivots:m.behavior?.pivots??0,reserves:m.behavior?.reserves??0,risks:m.behavior?.risks??0};
 return {risk,patience,aggression,bluff,skill,b};}
function behaviorBias(c,v,a,w,h,goal,urgency){const {risk,patience,aggression,bluff,skill,b}=h;let bonus=0;
 if(!v.pending){const exposure=exposedAfter(c,a);bonus+=exposure*((risk-5)*.18-.13*b.pressure+.08*b.confidence);
 const denial=visibleThreat(c,a);bonus+=denial*((aggression-3)*.055+(urgency?.24:0)+b.frustration*.035);
 if(a.kind==='discard'&&c.p.coins>=6)bonus-=Math.max(0,patience-3)*.08;
 if(a.kind==='build'&&goal==='economy'&&c.g.stage===1)bonus+=.12*patience;
 if(a.kind==='prepare_conspiracy'){bonus+=(patience-5)*.20+(bluff-5)*.12+(c.g.stage===3?-.3:.7);if(c.left<=2&&c.g.stage===3)bonus-=4;}
 if(a.kind==='trigger_conspiracy'){const useful=score(plotValue(c,a.id),w);bonus+=(aggression-5)*.11+(b.frustration*.12);if(!urgency&&useful<4&&c.g.stage<3)bonus-=(patience*.20+1);if(c.g.stage===3&&c.left<6)bonus+=1.5;}
 if(a.kind==='activate'){const id=c.g.pantheon.board[Number(a.slot)]?.id;const val=score(godValue(c,id),w);if(!urgency&&val<4&&c.g.stage<3)bonus-=patience*.16;if(c.p.coins<5&&!(a.offerings?.length)&&c.g.stage<3)bonus-=(10-risk)*.10;}
 if(a.kind==='ally_enter'||a.kind==='ally_exit'){const g=c.g,power=g.allies.power[c.s],hand=g.allies.hands[c.s],active=hand.filter(x=>x.status==='active'),side=a.kind==='ally_enter'?'enter':'exit',now=score(add(...allyDefinitions[a.id][side].map(e=>effect(c,e))),w);
 const future=active.some(x=>score(add(...allyDefinitions[x.id].exit.map(e=>effect(c,e))),w)>4.6);if(a.kind==='ally_enter'&&g.stage<3&&power<=2&&future&&!urgency)bonus-=1.3+patience*.22;
 if(a.kind==='ally_exit'&&now>=4.4)bonus+=.8+patience*.12;
 if(now<1.8&&g.stage<3&&!urgency)bonus-=1.8+patience*.12;
 if(g.allies.phase==='before'&&['arwen','elrond','goldberry','uruk-hai-chief'].includes(a.id))bonus+=(patience-5)*.09;
 if(g.allies.phase==='after'&&g.stage<3&&power<=1&&now<3.5&&!urgency)bonus-=.9+patience*.1;}
 if(a.kind==='end_turn'&&c.g.stage<3)bonus+=patience*.13+(c.g.allies.power[c.s]<=2?.7:0);
 }else if(a.option==='skip'){bonus+=(10-risk)*.045+(b.pressure>3&&aggression<4?.15:0);}
 return bonus;}
export function chooseExpansionHuman(view,memory,traits){const m=copy(memory),c=ctx(view.game,view.actor),profile=m.profile,w={...(weights[profile]??weights.balanced)},policy=policyFor(traits),h=personality(c,m,traits),{risk,patience,aggression,bluff,skill,b}=h;
 if(view.revision===m.lastRevision&&m.last&&view.legalActions.some(a=>JSON.stringify(a)===JSON.stringify(m.last.action)))return {action:copy(m.last.action),memory:m,intent:copy(m.last.intent)};if(view.revision<m.lastRevision)throw Error('STALE_HUMAN_MEMORY');
 const goals=['economy','pressure','symbols','position',...(c.g.agora?['politics']:[])],urgency=c.enemyMil>=(c.seven?6:11)||new Set(c.osym).size>=5||c.enemySenate>=5||(!c.seven&&c.g.presence[1-c.s]>=6);
 const opportunity=!view.pending&&c.g.phase!=='wonder_draft'&&c.g.allies?.phase!=='after'&&!c.g.agora?.triggered;
 w.pressure*=.9+aggression*.025;w.utility*=.91+bluff*.018;w.economy*=.91+patience*.018;
 const goalScores={economy:1.8*c.early+(c.p.coins<4?1.2:0),pressure:1+Math.max(0,c.mil)*.40+(aggression-5)*.07,symbols:1+new Set(c.sym).size*.78,position:1+(c.g.stage-1)*.65,politics:1+c.senate*.72};
 const prev=m.goal,ranked=[...goals].sort((a,b)=>goalScores[b]*w[b]-goalScores[a]*w[a]);let goal=ranked[0];
 if(prev&&goals.includes(prev)){const persistence=.55+patience*.10+(m.goalAge??0)*.025+b.confidence*.13;const gap=goalScores[goal]*w[goal]-goalScores[prev]*w[prev];if(!opportunity||(!urgency&&m.stage===c.g.stage&&gap<persistence))goal=prev;}
 const changed=!!prev&&prev!==goal;if(opportunity){m.goalAge=changed?0:(m.goalAge??0)+1;b.decisions++;if(changed)b.pivots++;}m.goal=goal;m.stage=c.g.stage;w[goal]*=1.17+patience*.013+b.confidence*.018;
 const rows=view.legalActions.map(a=>{const v=actionValue(c,view,a);let n=Object.values(v).some(x=>x>=10000)?10000:score(v,w);if(n<10000){n+=behaviorBias(c,view,a,w,h,goal,urgency);
 if(urgency&&a.kind==='discard'&&c.g.draft.find(x=>x.slotId===a.slot)?.definitionId){const d=(c.seven?C:MC)[c.g.draft.find(x=>x.slotId===a.slot).definitionId];if(d?.effects.some(e=>e.op===(c.seven?'shields':'ring_advance')||e.op===(c.seven?'science':'race_symbol')))n+=2.2+skill*.12;}if(urgency&&v.politics>0&&c.enemySenate>=5)n+=v.politics*.85;}
 return {a,n};}).sort((a,b)=>b.n-a.n);
 const best=rows[0].n,margin=(skill<=3?3.1:skill<=6?1.9:1.0)*(profile==='opportunist'?1.2:1)*(1+b.frustration*.055+(risk-5)*.025),pool=rows.filter(x=>x.n>=best-(best>=10000?0:urgency?margin*.50:margin)).slice(0,skill<=3?7:skill<=6?5:4);const ws=pool.map(x=>Math.exp((x.n-best)/Math.max(.25,margin*(.65+skill*.012))));let r=rng(m)*sum(ws),i=0;while(i<ws.length-1&&(r-=ws[i])>0)i++;const a=pool[i].a;
 if(a.kind==='end_turn')b.reserves++;if(exposedAfter(c,a)>0)b.risks++;b.lastDecision=a.kind;m.behavior=b;
 const labels={economy:'경제 성장',pressure:'군사·반지 압박',symbols:'상징 수집',position:'판세 확보',politics:'정치 장악'};const reason=best>=10000?'tactical':urgency?'defend':view.pending?'resolve':a.kind==='end_turn'?'reserve':a.kind==='prepare_conspiracy'?'prepare':changed?'pivot':a.kind==='discard'?'discard':'plan';
 const intent={goal,goalChanged:changed,pressure:urgency?'urgent':b.pressure>=3?'rising':'calm',reason,alternatives:pool.length,scoreGap:best-pool[i].n,delayMs:Math.round((view.pending?180:480+pool.length*100+(changed?110:0)+b.pressure*18)*(policy?.patienceScale??1)+rng(m)*150),label:labels[goal]};
 m.previous={coins:c.o.coins,symbols:new Set(c.osym).size,production:0,cards:c.o.cards.length,attack:c.enemyMil||0,position:c.seven?c.g.scores[1-c.s].total:c.g.presence[1-c.s]};m.pressure=b.pressure;m.turns+=view.pending?0:1;m.lastRevision=view.revision;m.last={action:copy(a),intent:copy(intent)};return {action:copy(a),memory:m,intent};}
