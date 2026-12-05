// Stage 5: observation-only policies. No authoritative state, seed or hidden deck input.
import S from '../data/seven-wonders-data.mjs';
import M from '../data/middle-earth-data.mjs';
import layouts from '../data/layouts.mjs';
import {sevenCost} from '../games/seven.mjs';
import {middleCost} from '../games/middle.mjs';
const index=xs=>Object.fromEntries(xs.map(x=>[x.id,x]));
const SC=index(S.cards), SW=index(S.wonders), ST=index(S.progressTokens), MC=index(M.cards), ML=index(M.landmarks), MT=index(M.allianceTokens);
const sum=xs=>xs.reduce((a,b)=>a+b,0), clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const neighbors=Object.fromEntries(M.regions.map(r=>[r,M.regionEdges.filter(e=>e.includes(r)).map(e=>e.find(x=>x!==r))]));
const terminalValue=10000;
function context(g,s){const seven=g.kind==='seven',p=g.players[s],o=g.players[1-s],C=seven?SC:MC, own=p.cards.map(id=>C[id]), enemy=o.cards.map(id=>C[id]);const bonus=seven?p.progress.map(id=>ST[id]):p.tokens.map(id=>MT[id]);const es=[...own,...bonus,...(seven?p.built.map(b=>SW[b.id]):[])].flatMap(d=>d.effects);const oes=[...enemy,...(seven?o.progress.map(id=>ST[id]):o.tokens.map(id=>MT[id])),...(seven?o.built.map(b=>SW[b.id]):[])].flatMap(d=>d.effects);const symbol=seven?'science':'race_symbol', field=seven?'symbol':'race'; const symbols=es.filter(e=>e.op===symbol).map(e=>e[field]);const osymbols=oes.filter(e=>e.op===symbol).map(e=>e[field]);const fixed={};for(const e of es){if(e.op==='produce')fixed[e.resource]=(fixed[e.resource]??0)+e.amount;if(e.op==='produce_skills')for(const [k,n] of Object.entries(e.skills))fixed[k]=(fixed[k]??0)+n;}const left=g.draft.filter(c=>c.face!=='empty').length, horizon=(3-g.stage)*20+left;return {g,s,p,o,seven,C,own,enemy,es,oes,symbols,osymbols,fixed,left,horizon,early:clamp(horizon/48,0,1),has:op=>es.some(e=>e.op===op),mil:seven?g.military*(s===0?1:-1):0};}
const liquidity=c=>c.seven?(c.p.coins<3?1.25:c.p.coins<7?.86:c.p.coins<14?.52:.34):(c.p.coins<2?1.25:c.p.coins<5?.85:c.p.coins<9?.55:.25);
function boardValue(c,board){const s=c.s,o=1-s, presence=[0,0], units=[0,0], forts=[0,0];let reach=[new Set(),new Set()];for(const r of M.regions){const b=board[r];for(let i=0;i<2;i++){if(b.units[i]||b.fortress===i)presence[i]++;units[i]+=b.units[i];if(b.fortress===i)forts[i]++;if(b.units[i])for(const n of neighbors[r])if(!board[n].units[i]&&board[n].fortress!==i)reach[i].add(n);}}if(presence[s]===7)return terminalValue;if(presence[o]===7)return -terminalValue;const val=n=>[0,2,4.3,7,10.2,15,23,10000][n];return val(presence[s])-val(presence[o])*1.12+(units[s]-units[o])*.48+(forts[s]-forts[o])*1.35+(reach[s].size-reach[o].size)*.28;}
function boardDelta(c,op,r,n=1){const board=Object.fromEntries(Object.entries(c.g.board).map(([k,b])=>[k,{units:[...b.units],fortress:b.fortress}]));const s=c.s,o=1-s,base=boardValue(c,board);const add=(r,n)=>{const b=board[r];b.units[s]+=Math.max(0,Math.min(n,15-sum(Object.values(board).map(x=>x.units[s]))));const hit=Math.min(...b.units);b.units=b.units.map(x=>x-hit);};if(op==='deploy')add(r,n);if(op==='split')for(const x of r.split('+'))add(x,1);if(op==='move'){const [a,b]=r.split('>');board[a].units[s]--;add(b,1);}if(op==='remove_unit')board[r].units[o]--;if(op==='remove_fortress')board[r].fortress=null;if(op==='fortress'&&board[r].fortress===null)board[r].fortress=s;const after=boardValue(c,board);return after>=terminalValue?terminalValue:after-base;}
function moveBest(c){return Math.max(0,...M.regions.flatMap(r=>c.g.board[r].units[c.s]?neighbors[r].map(n=>boardDelta(c,'move',r+'>'+n)):[]));}
function removeBest(c,fort=false){return Math.max(0,...M.regions.filter(r=>fort?c.g.board[r].fortress===1-c.s:c.g.board[r].units[1-c.s]>0).map(r=>boardDelta(c,fort?'remove_fortress':'remove_unit',r)));}
function symbolValue(c,sym){const distinct=new Set(c.symbols),n=distinct.size;if(!distinct.has(sym)&&n===5)return terminalValue;if(c.seven){if(distinct.has(sym))return c.g.progressDisplay.length&&c.symbols.filter(x=>x===sym).length===1?4.6:0.4;return [2.1,2.5,3.3,5,10,10000][n];}if(distinct.has(sym))return !c.p.paired.includes(sym)&&sym!=='eagle'?3.6:0.3;return [2.5,3.2,5.0,5.8,11,10000][n];}
function ringValue(c,n){const x=c.g.ring[c.s];if(x+n>=14)return terminalValue;let v=n*(1.45+x*.12+c.g.ring[1-c.s]*.09);for(const t of M.ringTrack.bonusPositions)if(x<t&&x+n>=t)v+=t===9?3:1.6;return v;}
function shieldValue(c,n){if(c.mil+n>=9)return terminalValue;return n*(1.15+Math.max(0,Math.abs(c.mil)-2)*.27)+(c.mil<0?0.4*n:0)+[3,6].filter(t=>c.mil<t&&c.mil+n>=t&&!c.g.loot[c.s].includes(t)).length*1.8;}
function effect(c,e,origin){const early=c.early,money=liquidity(c),stage=c.g.stage;switch(e.op){
case 'produce':return e.amount*(1.2+4.7*early)/(1+(c.fixed[e.resource]??0)*.65);
case 'produce_skills':return sum(Object.entries(e.skills).map(([k,n])=>n*(1+3.5*early)/(1+(c.fixed[k]??0)*.75)));
case 'produce_choice':case 'produce_skill_choice':return e.amount*(1.4+4.7*early);
case 'trade_discount':return sum(e.resources.map(k=>(c.fixed[k]??0)>0?.65:1.5))*(.6+2*early);
case 'coins':return (c.seven?e.amount:Math.min(e.amount,c.g.reserve))*money;
case 'opponent_loses_coins':case 'opponent_loses_coin':return Math.min(c.o.coins,e.amount)*(c.o.coins<5?.9:.38);
case 'coins_per_own':return (e.category==='wonder'?c.p.built.length:c.own.filter(d=>d.color===e.category).length+(origin?.color===e.category?1:0))*e.amount*money;
case 'coins_per_max_city':case 'vp_per_max_city':{let n=Math.max(...[c.p,c.o].map(p=>sum(e.categories.map(k=>k==='wonder'?p.built.length:p.cards.filter(id=>c.C[id].color===k).length))));return n*e.amount*(e.op==='vp_per_max_city'?1:money);}
case 'vp_richest_city':return Math.max(c.p.coins,c.o.coins)/e.divisor;
case 'vp':return e.amount*(.72+.28*(1-early));
case 'vp_per_progress':return (c.p.progress.length+1+early)*e.amount;
case 'science':return symbolValue(c,e.symbol);
case 'race_symbol':return symbolValue(c,e.race);
case 'shields':return shieldValue(c,e.amount+(origin?.color==='red'&&c.has('bonus_shield')?1:0));
case 'ring_advance':return ringValue(c,e.amount);
case 'extra_turn':return c.left<=1&&c.seven?0:3.7;
case 'discount_resources':return 1.5+5*early;
case 'receive_opponent_trade':return 2+5*early;
case 'bonus_shield':return 2.5+4*early+Math.max(0,c.mil)*.4;
case 'wonder_extra_turn':return (c.p.wonders.length-c.p.built.length)*2.2;
case 'coins_on_chain':return e.amount*(.7+early);
case 'destroy_enemy_card':return c.enemy.some(d=>d.color===e.color)?1.4+3.6*early:0;
case 'choose_unused_progress':return 5+early*2;
case 'build_discard_free':return c.seven?Math.max(0,...c.g.discard.map(id=>Math.min(12,definitionValue(c,SC[id],false)))):4+stage;
case 'place_fortress':return Math.max(0,boardDelta(c,'fortress',e.region));
case 'place_units':{const rs=e.red||origin?.color==='red' ? (c.has('red_any_region')?M.regions:e.regions??[e.region]):e.regions??(e.region==='any'?M.regions:[e.region]);const n=e.amount+(origin?.color==='red'&&c.has('red_bonus_units')?1:0);return Math.max(0,...rs.filter(r=>c.g.board[r]).map(r=>boardDelta(c,'deploy',r,n)));}
case 'place_units_split':return Math.max(0,...M.regions.flatMap(a=>M.regions.map(b=>boardDelta(c,'split',a+'+'+b))));
case 'move_units':return moveBest(c)*Math.min(e.amount,2.2);
case 'remove_enemy_unit':return removeBest(c)*e.amount;
case 'destroy_enemy_fortress':return removeBest(c,true);
case 'choose_race_token':return 4.5;
case 'on_color':return 1.4+early*6+(e.color==='blue'&&c.g.ring[c.s]>7?2:0);
case 'on_landmark':return 2.8+3*early;
case 'red_any_region':return 3+4*early;
case 'wild_skill':return 2+5*early;
case 'ignore_landmark_surcharge':return 2+early*2;
case 'red_bonus_units':return 2+3*early;
case 'discard_multiplier':return 1.8+early*3;
case 'maneuver_choice':return Math.max(moveBest(c),removeBest(c),.5)*e.amount;
default:throw Error('UNHANDLED_AI_EFFECT '+e.op);}}
function definitionValue(c,d,chain=true){if(!d)return 0;let v=sum(d.effects.map(e=>effect(c,e,d)));if(chain){if(c.seven&&SC[d.id]&&S.cards.some(x=>x.chainFrom===d.id))v+=1.5*c.early;if(!c.seven&&d.chainGrants)v+=1.4*c.early;}if(!c.seven&&MC[d.id])for(const e of c.es)if(e.op==='on_color'&&e.color===d.color)v+=effect(c,e.effect,d);return v;}
function quote(c,id,special=false){return c.seven?sevenCost(c.g,c.s,id,special):middleCost(c.g,c.s,id,special);}
function net(c,d,special=false){const q=quote(c,d.id,special);if(!q.affordable)return -Infinity;let v=definitionValue(c,d);if(c.seven&&special&&c.has('wonder_extra_turn')&&!d.effects.some(e=>e.op==='extra_turn'))v+=3.7;if(!c.seven&&special)for(const e of c.es)if(e.op==='on_landmark')v+=effect(c,e.effect);if(q.free){for(const e of c.es)if(e.op==='coins_on_chain')v+=effect(c,{op:'coins',amount:e.amount});}return v>=terminalValue?terminalValue:v-q.coins*liquidity(c)*.92;}
function wonderDraft(c,id){const d=SW[id];return sum(d.effects.map(e=>e.op==='produce_choice'?6.5:e.op==='extra_turn'?5:e.op==='coins'?e.amount*.65:e.op==='vp'?e.amount*.65:e.op==='shields'?e.amount*2:e.op==='build_discard_free'?5:e.op==='choose_unused_progress'?5:3))-.3*(d.cost.coins+sum(Object.values(d.cost.resources)));}
function pendingScore(c,v,a){const opt=a.option,k=v.pending.kind;if(opt==='skip')return 0;switch(k){case 'progress':case 'unused_progress':return definitionValue(c,ST[opt]);case 'alliance':return definitionValue(c,MT[opt]);case 'race_stack':{const ids=Object.keys(MT).filter(id=>MT[id].race===opt&&!c.g.players.some(p=>p.tokens.includes(id)));const known=c.g.knownTokens[opt]??[];const pool=known.length>=2?known.slice(0,2):ids;return pool.length?sum(pool.map(id=>definitionValue(c,MT[id])))/pool.length:0;}case 'destroy':case 'destroy_card':return 1+definitionValue(context(c.g,1-c.s),c.C[opt]);case 'recover':return definitionValue(c,c.C[opt]);case 'next_first':return Number(opt)===c.s?2:0;case 'replay':return opt==='use'?4:0;case 'optional':return opt==='use'?Math.max(.01,effect(c,v.pending.effect)):0;case 'deploy':return boardDelta(c,'deploy',opt,v.pending.amount??1);case 'split':return boardDelta(c,'split',opt);case 'move':return boardDelta(c,'move',opt)-.01;case 'remove_unit':return boardDelta(c,'remove_unit',opt);case 'remove_fortress':return boardDelta(c,'remove_fortress',opt);case 'maneuver':return opt==='move_unit'?moveBest(c):opt==='remove_enemy_unit'?removeBest(c):Math.min(c.o.coins,1)*.65;default:throw Error('UNKNOWN_AI_CHOICE '+k);}}
// Only visible geometry; back cards have no definitions and no guessed true identities.
function availableAfter(g,slot){const live=new Set(g.draft.filter(x=>x.face!=='empty'&&x.slotId!==slot).map(x=>x.slotId));return layouts[g.stage-1].filter(x=>live.has(x.id)&&x.coveredBy.every(id=>!live.has(id))).map(x=>x.id);}
function extra(c,d,special){if(c.seven&&c.left===1)return false;if(d.effects.some(e=>e.op==='extra_turn'))return true;if(c.seven)return special&&c.has('wonder_extra_turn');return c.es.some(e=>(special&&e.op==='on_landmark'||!special&&e.op==='on_color'&&e.color===d.color)&&e.effect.op==='extra_turn')||d.effects.some(e=>e.op==='ring_advance'&&c.g.ring[c.s]<9&&c.g.ring[c.s]+e.amount>=9);}
export function chooseAction(view,{level='normal',random=()=>.5,explain=false}={}){if(!['easy','normal'].includes(level)||typeof random!=='function')throw Error('INVALID_AI_OPTIONS');if(!view.legalActions?.length)return null;const c=context(view.game,view.actor),o=context(view.game,1-view.actor);const actions=view.legalActions;const draft=Object.fromEntries(c.g.draft.map(x=>[x.slotId,x]));const own={},opp={};if(!view.pending&&c.g.phase!=='wonder_draft')for(const d of c.g.draft){if(d.face==='front'){own[d.slotId]=net(c,c.C[d.definitionId]);opp[d.slotId]=net(o,c.C[d.definitionId]);}}const specialCache={};const scored=actions.map(a=>{let value;if(view.pending)value=pendingScore(c,view,a);else if(a.kind==='select_wonder')value=wonderDraft(c,a.id);else{const d=a.slot?c.C[draft[a.slot].definitionId]:null;const special=a.kind==='wonder'||a.kind==='landmark';const target=special?(c.seven?SW:ML)[a.id]:d;if(a.kind==='discard'){const gain=c.seven?2+c.own.filter(x=>x.color==='yellow').length:c.g.stage*(c.has('discard_multiplier')?2:1);value=gain*liquidity(c)-1.0;}else if(special){value=specialCache[a.id]??=net(c,target,true);if(c.seven&&d)value-=Math.max(0,own[a.slot]??0)*.17;}else value=own[a.slot];if(level==='normal'&&value<terminalValue){const denial=a.slot?Math.max(0,opp[a.slot]??0):0;value+=denial>=terminalValue?60:Math.min(denial,14)*.32;const next=availableAfter(c.g,a.slot),again=a.kind!=='discard'&&extra(c,target,special);const otherBest=Math.max(0,...next.map(id=>opp[id]??0));const newBest=Math.max(0,...next.filter(id=>!draft[id].selectable).map(id=>opp[id]??0));const unknown=next.filter(id=>draft[id].face==='back').length;if(again)value+=Math.min(10,Math.max(0,...next.map(id=>own[id]??0)))*.36+unknown*.45;else value-=otherBest>=terminalValue?9000:Math.min(otherBest,15)*.21+Math.min(newBest,12)*.24+unknown*.7;if(a.kind==='landmark'&&!again&&otherBest>=terminalValue)value-=100;}}return {action:a,value};});const best=Math.max(...scored.map(x=>x.value));const noise=level==='easy'?.85:.08;let winner=scored[0],top=-Infinity;for(const x of scored){const jitter=best>=terminalValue||x.value<=-8000?0:(random()-.5)*noise;const val=x.value+jitter;if(val>top){top=val;winner=x;}}return explain?{action:winner.action,score:winner.value,ranked:scored.sort((a,b)=>b.value-a.value)}:winner.action;}
export function baseline(view,random,mode='random'){const a=view.legalActions;if(!a.length)return null;const filtered=mode==='build'?a.filter(x=>x.kind!=='discard'&&x.option!=='skip'):a;const pool=filtered.length?filtered:a;return pool[Math.floor(random()*pool.length)];}
