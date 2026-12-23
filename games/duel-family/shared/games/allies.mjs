import research from '../data/expansion-research.mjs';
import {choice,pick,copy,remove} from './shared.mjs';
const A=research.allies;
export const allyDefinitions=Object.fromEntries([...A.fellowship,...A.sauron].map(d=>[d.id,d]));
export const allyFactions=[A.fellowship.map(d=>d.id),A.sauron.map(d=>d.id)];
const edgeKey=(a,b)=>[a,b].sort().join('>');
export function initAllies(g){g.allies={hands:allyFactions.map(ids=>pick(g,ids).slice(0,3).map(id=>({id,status:'hidden'}))),power:[1,1],spent:0,slots:[],called:false,phase:'before',ringBlocks:[0,0],raceLocks:[[],[]],landmarkLocks:[[],[]],edgeLocks:[[],[]],forced:[null,null]};}
export function setupAlliesChapter(g){g.allies.slots=[...A.tokenSlots[g.stage]];g.allies.forced=[null,null];}
export function allyReveal(g,s){const z=g.allies;if(!z)return;for(const id of g.reveal)if(z.slots.includes(id)){remove(z.slots,id);z.power[s]++;}}
export const edgeAllowed=(g,s,a,b)=>!g.allies?.edgeLocks[s].includes(edgeKey(a,b));
export const raceAllowed=(g,s,r)=>!g.allies?.raceLocks[s].includes(r);
export const landmarkAllowed=(g,s,id)=>!g.allies?.landmarkLocks[s].includes(id);
export function allyActions(g,s){const z=g.allies;if(z.called)return [];return z.hands[s].flatMap(c=>c.status==='hidden'&&z.power[s]>=1?[{kind:'ally_enter',id:c.id}]:c.status==='active'&&z.power[s]>=2?[{kind:'ally_exit',id:c.id}]:[]);}
export function forceFilter(g,s,actions){const z=g.allies,f=z.forced[s];if(!f)return actions;const a=actions.filter(a=>a.slot===f.slot&&f.allowed.includes(a.kind));return a.length?a:actions;}
export function startAlly(g,s,a){const z=g.allies,c=z.hands[s].find(c=>c.id===a.id),enter=a.kind==='ally_enter',n=enter?1:2;z.called=true;z.power[s]-=n;z.spent+=n;c.status=enter?'active':'spent';return {continuation:'ally',effects:allyEffects(a.id,enter?'enter':'exit')};}
function allyEffects(id,side){return allyDefinitions[id][side].map(e=>({op:'ally_effect',effect:e}));}
function opts(s,kind,ids,meta={}){return ids.length?choice(s,kind,ids,meta):{};}
function normal(op,params={}){return {effects:[{op,...params}]};}
function takeAlliance(g,s,id,h){const r=h.T[id].race;remove(g.stacks[r],id);g.knownTokens[r]=g.knownTokens[r].filter(x=>x!==id);g.players[s].tokens.push(id);return {effects:h.T[id].effects};}
export function applyAllyEffect(g,e,s,h){const z=g.allies,o=1-s,p=g.players[s],enemy=g.players[o];if(e.op==='ally_discard_step'){const ids=h.available(g);return opts(s,'ally_discard_slot',ids,{remaining:e.remaining});}if(e.op!=='ally_effect')throw Error('UNKNOWN_ALLY_OPCODE');const d=e.effect;
 switch(d.op){
 case 'delay_nazgul':z.ringBlocks[o]+=d.amount;return {};
 case 'coins':h.gain(g,s,d.amount);return {};
 case 'enemy_coin_loss':h.loss(g,o,d.amount);return {};
 case 'top_alliance':return opts(s,'ally_race',d.races.filter(r=>raceAllowed(g,s,r)&&g.stacks[r].length));
 case 'random_discard_build_free':return opts(s,'ally_random_chapter',[...new Set(g.discard.map(id=>String(h.C[id].stage)))].sort());
 case 'choose_discard_build_free':return opts(s,'ally_recover',g.discard);
 case 'remove_enemy_unit':return normal('remove_enemy_unit',{amount:d.amount});
 case 'remove_all_enemy_units_one_region':return opts(s,'ally_remove_all',h.regions.filter(r=>g.board[r].units[o]>0));
 case 'deploy':return normal('place_units',{region:'any',amount:d.amount});
 case 'deploy_split':return normal('place_units_split',{amount:d.amount});
 case 'move':return normal('move_units',{amount:d.amount});
 case 'discard_available_no_coins':return {effects:[{op:'ally_discard_step',remaining:d.amount}]};
 case 'choose_ring_or_deploy':return choice(s,'ally_ring_or_deploy',['ring','deploy']);
 case 'ring_advance':return normal('ring_advance',{amount:d.amount,accepted:true});
 case 'lock_enemy_alliance_stack':return opts(s,'ally_lock_race',h.races.filter(r=>!z.raceLocks[o].includes(r)&&g.stacks[r].length));
 case 'discard_enemy_alliance':return opts(s,'ally_discard_alliance',enemy.tokens);
 case 'lock_enemy_landmark':return opts(s,'ally_lock_landmark',g.landmarkMarket.filter(id=>!z.landmarkLocks[o].includes(id)));
 case 'free_landmark':return opts(s,'ally_free_landmark',g.landmarkMarket.filter(id=>landmarkAllowed(g,s,id)));
 case 'block_enemy_edge':return opts(s,'ally_block_edge',h.edges.map(([a,b])=>edgeKey(a,b)).filter(id=>!z.edgeLocks[o].includes(id)),{removeAtEnds:!!d.useSpentPowerTokens});
 case 'remove_enemy_unit_each_edge_endpoint':return {}; // resolved atomically by the chosen exit edge
 case 'force_random_enemy_ally_reveal_no_enter':{const hidden=z.hands[o].filter(c=>c.status==='hidden');if(hidden.length)pick(g,hidden)[0].status='active';return {};}
 case 'copy_enemy_active_ally_exit':return opts(s,'ally_copy_exit',z.hands[o].filter(c=>c.status==='active').map(c=>c.id));
 case 'discard_enemy_grey':return opts(s,'ally_discard_grey',enemy.cards.filter(id=>['grey','gray'].includes(h.C[id].color)));
 case 'steal_enemy_grey':return opts(s,'ally_steal_grey',enemy.cards.filter(id=>['grey','gray'].includes(h.C[id].color)));
 case 'force_enemy_draft_card':return opts(s,'ally_force',h.available(g),{allowed:d.allowed});
 default:throw Error('UNKNOWN_ALLY_EFFECT '+d.op);
 }}
export function resolveAlly(g,c,id,s,h){const z=g.allies,o=1-s,p=g.players[s],enemy=g.players[o];switch(c.kind){
 case 'ally_race':return takeAlliance(g,s,g.stacks[id][0],h);
 case 'ally_random_chapter':{const card=pick(g,g.discard.filter(x=>h.C[x].stage===Number(id)))[0];remove(g.discard,card);return {effects:h.card(g,s,card)};}
 case 'ally_recover':remove(g.discard,id);return {effects:h.card(g,s,id)};
 case 'ally_remove_all':g.board[id].units[o]=0;return {};
 case 'ally_discard_slot':{g.discard.push(h.take(g,id));h.revealFor(g,s);return c.remaining>1?{effects:[{op:'ally_discard_step',remaining:c.remaining-1}]}:{};}
 case 'ally_ring_or_deploy':return id==='ring'?normal('ring_advance',{amount:1,accepted:true}):normal('place_units',{region:'any',amount:1});
 case 'ally_lock_race':z.raceLocks[o].push(id);return {};
 case 'ally_discard_alliance':remove(enemy.tokens,id);return {};
 case 'ally_lock_landmark':z.landmarkLocks[o].push(id);return {};
 case 'ally_free_landmark':return {effects:h.landmark(g,s,id,true)};
 case 'ally_block_edge':z.edgeLocks[o].push(id);if(c.removeAtEnds)for(const r of id.split('>'))g.board[r].units[o]=Math.max(0,g.board[r].units[o]-1);return {};
 case 'ally_copy_exit':return {effects:allyEffects(id,'exit')};
 case 'ally_discard_grey':remove(enemy.cards,id);g.discard.push(id);return {};
 case 'ally_steal_grey':remove(enemy.cards,id);p.cards.push(id);return {};
 case 'ally_force':z.forced[o]={slot:id,allowed:c.allowed};return {};
 default:throw Error('UNKNOWN_ALLY_CHOICE '+c.kind);
 }}
export function allyView(g,s){const z=g.allies;return {hands:z.hands.map((cs,i)=>cs.map(c=>i===s||c.status!=='hidden'?copy(c):{status:'hidden',back:true})),power:[...z.power],slots:[...z.slots],spent:z.spent,phase:z.phase,called:z.called,ringBlocks:[...z.ringBlocks],raceLocks:copy(z.raceLocks),landmarkLocks:copy(z.landmarkLocks),edgeLocks:copy(z.edgeLocks),forced:copy(z.forced)};}
export function validateAllies(g){const z=g.allies,all=z.hands.flat();if(z.hands.some((cs,s)=>cs.length!==3||cs.some(c=>!allyFactions[s].includes(c.id)||!['hidden','active','spent'].includes(c.status)))||new Set(all.map(c=>c.id)).size!==6||z.power.some(n=>!Number.isInteger(n)||n<0)||!Number.isInteger(z.spent)||z.spent<0||z.power.reduce((a,b)=>a+b,0)+z.spent+z.slots.length+(3-g.stage)*2!==8||!['before','after'].includes(z.phase)||z.slots.some(id=>!g.draft.slots.some(v=>v.id===id&&v.cardId)))throw Error('INVALID_ALLIES_STATE');}
