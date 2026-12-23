import research from '../data/expansion-research.mjs';
import {pick,choice,remove,sum,copy} from './shared.mjs';
const A=research.agora;
const ix=a=>Object.fromEntries(a.map(x=>[x.id,x]));
export const decrees=ix(A.decrees),conspiracies=ix(A.conspiracies);
const senator=(id,section=null)=>({id,name:id,color:'senator',senator:true,section,cost:{coins:0,resources:{}},effects:[{op:section===null?'agora_conspirator':'agora_politician',section}]});
export const agoraDefinitions={
 cards:[...A.politicianSectionsCandidate.flatMap((n,i)=>Array.from({length:n},(_,j)=>senator('politician-'+i+'-'+(j+1),i))),...Array.from({length:6},(_,i)=>senator('conspirator-'+(i+1)))],
 wonders:A.wonders.map(w=>({id:w.id,name:w.id,cost:{coins:0,resources:w.cost},effects:w.id==='knossos'?[{op:'agora_place'},{op:'agora_move'},{op:'vp',amount:3}]:[{op:'agora_curia'},{op:'coins',amount:6},{op:'extra_turn'}]})),
 progress:A.progress.map(p=>({id:p.id,effects:[]}))
};
export function initAgora(g){const ds=pick(g,A.decrees.map(d=>d.id));g.agora={chambers:ds.slice(0,6).map((id,i)=>({cubes:[0,0],decrees:[{id,faceUp:A.senate.initialDecreeFaceUp[i]}]})),senators:pick(g,agoraDefinitions.cards.map(c=>c.id)),conspiracyDeck:pick(g,A.conspiracies.map(c=>c.id)),locked:[],destroyedWonders:[],triggered:false};for(const p of g.players)p.conspiracies=[];}
export const controller=c=>c.cubes[0]===c.cubes[1]?null:c.cubes[0]>c.cubes[1]?0:1;
export const controlCount=(g,s)=>g.agora.chambers.filter(c=>controller(c)===s).length;
export const senateVP=(g,s)=>sum(g.agora.chambers.map((c,i)=>controller(c)===s?A.senate.chamberVP[i]:0));
export const ownedDecrees=(g,s)=>g.agora?.chambers.filter(c=>controller(c)===s).flatMap(c=>c.decrees.map(d=>d.id))??[];
const totalCubes=(g,s)=>sum(g.agora.chambers.map(c=>c.cubes[s]));
function influenceOptions(g,s,type,section=null){const cs=g.agora.chambers,opts=[];
 if((type==='place'||type==='both')&&totalCubes(g,s)<12)for(let i=0;i<6;i++)if(section===null||Math.floor(i/2)===section)opts.push('p'+i);
 if(type==='move'||type==='both')for(let i=0;i<6;i++)if(cs[i].cubes[s])for(const j of [i-1,i+1])if(j>=0&&j<6)opts.push('m'+i+'>'+j);
 if(type==='remove')for(let i=0;i<6;i++)if(cs[i].cubes[1-s])opts.push('r'+i);
 return opts;}
function influence(g,s,type,section=null,extra=[]){const opts=[...influenceOptions(g,s,type,section),...extra];return opts.length?choice(s,'agora_influence',[...opts,'skip']):{};}
function controlChange(g,before){const after=g.agora.chambers.map(c=>controller(c));let delta=0;for(let i=0;i<6;i++)if(g.agora.chambers[i].decrees.some(d=>d.id==='shield')&&before[i]!==after[i])delta+=(after[i]===null?0:after[i]===0?1:-1)-(before[i]===null?0:before[i]===0?1:-1);return delta;}
function mutateInfluence(g,s,id){const cs=g.agora.chambers,before=cs.map(controller);if(id[0]==='p'){const c=cs[+id[1]];c.cubes[s]++;c.decrees.forEach(d=>d.faceUp=true);}else if(id[0]==='r')cs[+id[1]].cubes[1-s]--;else if(id[0]==='m'){const [a,b]=id.slice(1).split('>').map(Number);cs[a].cubes[s]--;cs[b].cubes[s]++;cs[b].decrees.forEach(d=>d.faceUp=true);}const n=controlChange(g,before);return n?{effects:[{op:'agora_military_delta',delta:n}]}:{};}
function conspire(g,s){const z=g.agora,p=g.players[s],ids=z.conspiracyDeck.slice(0,2);if(!ids.length)return {};if(p.progress.includes('organized-crime')||ids.length===1){for(const id of ids){remove(z.conspiracyDeck,id);p.conspiracies.push({id,prepared:null,used:false});}return {};}return choice(s,'agora_conspire',ids);}
export function agoraActions(g,s,slots){const p=g.players[s],out=[];for(const slot of slots)for(const c of p.conspiracies)if(!c.used&&c.prepared===null)out.push({kind:'prepare_conspiracy',slot,id:c.id});if(!g.agora.triggered)for(const c of p.conspiracies)if(!c.used&&c.prepared!==null)out.push({kind:'trigger_conspiracy',id:c.id});return out;}
function trigger(g,s,id){const c=g.players[s].conspiracies.find(c=>c.id===id);c.used=true;return {effects:[{op:'agora_conspiracy',id}]};}
export function startAgoraAction(g,s,a,h){if(a.kind==='prepare_conspiracy'){g.players[s].conspiracies.find(c=>c.id===a.id).prepared=h.take(g,a.slot);return {};}g.agora.triggered=true;return {...trigger(g,s,a.id),continuation:'agora_trigger'};}
export function agoraEffect(g,e,s,h){const p=g.players[s],o=g.players[1-s],z=g.agora,es=(...xs)=>({effects:xs.map(op=>({op}))});
 switch(e.op){
 case 'agora_politician':{const blue=p.cards.filter(id=>h.C[id].color==='blue').length+(ownedDecrees(g,s).includes('senate-blue')?2:0),n=blue>=4?3:blue>=2?2:1;return {effects:Array.from({length:n},()=>({op:'agora_senate',section:e.section}))};}
 case 'agora_senate':return influence(g,s,'both',e.section);
 case 'agora_conspirator':return {effects:[{op:'agora_conspirator_choice'},...(ownedDecrees(g,s).includes('conspirator-replay')?[{op:'extra_turn'}]:[])]};
 case 'agora_conspirator_choice':return influence(g,s,'place',null,z.conspiracyDeck.length?['conspire']:[]);
 case 'agora_place':return influence(g,s,'place');
 case 'agora_move':return influence(g,s,'move');
 case 'agora_remove':return influence(g,s,'remove');
 case 'agora_conspire':return conspire(g,s);
 case 'agora_curia':{const ids=p.conspiracies.filter(c=>!c.used&&c.prepared===null).map(c=>c.id);return ids.length?choice(s,'agora_curia_trigger',[...ids,'skip']):{};}
 case 'agora_military_delta':{const seat=e.delta>0?0:1,r=h.move(g,seat,Math.abs(e.delta));return seat===s?r:{effects:(r.effects??[]).map(effect=>({op:'agora_other_effect',effect}))};}
 case 'agora_discard_available':{if(g.reveal.length)return {effects:[...h.revealEffects(g),{op:'agora_discard_available'}]};const ids=h.available(g);return ids.length?choice(s,'agora_discard_slot',[...ids,'skip']):{};}
 case 'agora_conspiracy':{const d=conspiracies[e.id],then=(d.then??[]).map(op=>({op:op==='move_influence'?'agora_move':op}));let r={};const opts=(kind,ids,meta={})=>ids.length?choice(s,kind,ids,meta):{};
 switch(d.op){
 case 'steal_unbuilt_wonder':r=opts('agora_steal_wonder',o.wonders.filter(w=>!o.built.some(b=>b.id===w)));break;
 case 'steal_half_coins_ceil':{const n=Math.ceil(o.coins/2);o.coins-=n;p.coins+=n;break;}
 case 'discard_enemy_card':r=opts('agora_discard_enemy',o.cards.filter(id=>h.C[id].color===d.color));break;
 case 'lock_progress':r=opts('agora_lock_progress',[...g.progressDisplay,...g.progressUnused,...o.progress]);break;
 case 'shields':r={effects:[{op:'shields',amount:d.amount}]};break;
 case 'free_last_row_non_senator':r=opts('agora_free_slot',g.draft.slots.filter(v=>v.cardId&&v.id.startsWith('r0x')&&!h.C[v.cardId].senator).map(v=>v.id));break;
 case 'free_setup_omission':r=opts('agora_free_omitted',g.omitted.filter(id=>h.C[id].stage<=g.stage&&!h.C[id].guild&&!h.C[id].myth&&!h.C[id].senator));break;
 case 'influence_sequence':r=es('agora_place','agora_remove','agora_move');break;
 case 'choose_unused_progress':r=opts('unused_progress',g.progressUnused);break;
 case 'discard_available':r={effects:[{op:'agora_discard_available'},{op:'agora_discard_available'}]};break;
 case 'coins_by_influence_both':p.coins+=totalCubes(g,s);o.coins=Math.max(0,o.coins-totalCubes(g,1-s));break;
 case 'steal_card':r=opts('agora_steal_card',o.cards.filter(id=>d.colors.includes(h.C[id].color)));break;
 case 'swap_same_color':{const ids=o.cards.flatMap(id=>d.colors.includes(h.C[id].color)?p.cards.filter(own=>h.C[own].color===h.C[id].color).map(own=>id+'@'+own):[]);if(!ids.length)return es('agora_place');r=opts('agora_swap',ids);break;}
 case 'relocate_decree':r=opts('agora_relocate',z.chambers.flatMap((c,i)=>c.decrees.flatMap((d,k)=>z.chambers.flatMap((t,j)=>i!==j&&t.decrees.length<2?[i+'@'+k+'@'+j]:[]))));break;
 case 'destroy_built_wonder':r=opts('agora_destroy_wonder',o.built.map(b=>b.id));break;
 default:throw Error('UNKNOWN_AGORA_CONSPIRACY '+d.op);
 }return {...r,effects:[...(r.effects??[]),...then]};}
 default:throw Error('UNKNOWN_AGORA_EFFECT '+e.op);
 }}
export function agoraResolve(g,c,id,s,h){const p=g.players[s],o=g.players[1-s],z=g.agora;if(id==='skip')return {};
 switch(c.kind){
 case 'agora_influence':return id==='conspire'?conspire(g,s):mutateInfluence(g,s,id);
 case 'agora_conspire':{const other=z.conspiracyDeck.slice(0,2).find(x=>x!==id);remove(z.conspiracyDeck,id);p.conspiracies.push({id,prepared:null,used:false});return choice(s,'agora_conspire_return',['top','bottom'],{other});}
 case 'agora_conspire_return':if(id==='bottom'){remove(z.conspiracyDeck,c.other);z.conspiracyDeck.push(c.other);}return {};
 case 'agora_curia_trigger':return trigger(g,s,id);
 case 'agora_steal_wonder':remove(o.wonders,id);p.wonders.push(id);return {};
 case 'agora_discard_enemy':h.clearSnake(g,id);remove(o.cards,id);g.discard.push(id);return {};
 case 'agora_lock_progress':{for(const a of [g.progressDisplay,g.progressUnused,o.progress])if(a.includes(id)){remove(a,id);break;}z.locked.push(id);return {};}
 case 'agora_discard_slot':g.discard.push(h.take(g,id));return {effects:h.revealEffects(g)};
 case 'agora_free_slot':{const card=h.takeAny(g,id);return {effects:[...h.card(g,s,card),...h.revealEffects(g)]};}
 case 'agora_free_omitted':remove(g.omitted,id);return {effects:h.card(g,s,id)};
 case 'agora_steal_card':remove(o.cards,id);p.cards.push(id);return {};
 case 'agora_swap':{const [enemy,own]=id.split('@');h.clearSnake(g,enemy);h.clearSnake(g,own);remove(o.cards,enemy);remove(p.cards,own);p.cards.push(enemy);o.cards.push(own);const sym=h.C[enemy].effects.find(e=>e.op==='science')?.symbol,osym=h.C[own].effects.find(e=>e.op==='science')?.symbol;return {effects:[...(sym?[{op:'science',symbol:sym}]:[]),...(osym?[{op:'agora_other_science',symbol:osym}]:[])]};}
 case 'agora_other_progress':remove(g.progressDisplay,id);return {effects:h.progress(g,1-s,id).effects.map(effect=>({op:'agora_other_effect',effect}))};
 case 'agora_relocate':{const [from,i,to]=id.split('@').map(Number),a=z.chambers[from],b=z.chambers[to],oldOwner=controller(a),newOwner=controller(b),d=a.decrees.splice(i,1)[0],did=d.id;if(newOwner!==null||b.cubes.some(Boolean))d.faceUp=true;b.decrees.push(d);if(did==='shield'){const delta=(newOwner===null?0:newOwner===0?1:-1)-(oldOwner===null?0:oldOwner===0?1:-1);if(delta)return {effects:[{op:'agora_military_delta',delta}]};}return {};}
 case 'agora_destroy_wonder':{const i=o.built.findIndex(b=>b.id===id),b=o.built.splice(i,1)[0];remove(o.wonders,id);z.destroyedWonders.push(b);return {};}
 default:throw Error('UNKNOWN_AGORA_CHOICE '+c.kind);
 }}
export function agoraView(g,s){const z=g.agora;return {chambers:z.chambers.map(c=>({cubes:[...c.cubes],controller:controller(c),decrees:c.decrees.map(d=>d.faceUp?{id:d.id}:{back:true})})),conspiracyDeckCount:z.conspiracyDeck.length,senatorsRemaining:z.senators.length,triggered:z.triggered,lockedCount:z.locked.length,destroyedWonders:z.destroyedWonders.map(b=>b.id),players:g.players.map((p,i)=>p.conspiracies.map(c=>({...(i===s||c.used?{id:c.id}:{back:true}),prepared:c.prepared!==null,used:c.used})))};}
export function validateAgora(g){const z=g.agora,cs=z.chambers;if(cs.length!==6||cs.some(c=>c.cubes.length!==2||c.cubes.some(n=>!Number.isInteger(n)||n<0)||c.decrees.length>2)||[0,1].some(s=>totalCubes(g,s)>12))throw Error('INVALID_SENATE');const ids=[...z.conspiracyDeck,...g.players.flatMap(p=>p.conspiracies.map(c=>c.id))];if(ids.length!==16||new Set(ids).size!==16||ids.some(id=>!conspiracies[id]))throw Error('INVALID_CONSPIRACIES');const ds=cs.flatMap(c=>c.decrees.map(d=>d.id));if(ds.length!==6||new Set(ds).size!==6||ds.some(id=>!decrees[id]))throw Error('INVALID_DECREES');}
