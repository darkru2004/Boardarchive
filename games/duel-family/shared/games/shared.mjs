import {dealStage,takeCard,draftView,shuffle} from '../core/draft.mjs';
export const index=arr=>Object.fromEntries(arr.map(x=>[x.id,x]));
export const sum=xs=>xs.reduce((a,b)=>a+b,0);
export const copy=x=>JSON.parse(JSON.stringify(x));
export const rand=g=>()=>{g.rng=(Math.imul(g.rng,1664525)+1013904223)>>>0;return g.rng/4294967296;};
export const seedValue=seed=>{if(!Number.isSafeInteger(seed))throw Error('INVALID_SEED');return seed>>>0;};
export const pick=(g,ids)=>shuffle(ids,rand(g));
export const choice=(seat,kind,options,meta={})=>({choice:{seat,kind,options,...meta}});
export const remove=(arr,id)=>{const i=arr.indexOf(id);if(i<0)throw Error('MISSING_ID '+id);arr.splice(i,1);};
export const buildStage=(g,data,game)=>{const d=dealStage({game,cards:data.cards,stage:g.stage,random:rand(g)});g.draft=d.draft;g.reveal=[];g.taken=[];if(game==='middle')g.discard.push(...d.omitted);else g.omitted.push(...d.omitted);};
export function take(g,slot){const t=takeCard(g.draft,slot);g.draft=t.draft;g.reveal=t.revealed.map(x=>x.slotId);for(const s of g.draft.slots)if(g.reveal.includes(s.id))s.faceUp=false;g.taken.push(t.taken.cardId);return t.taken.cardId;}
export function reveal(g){for(const s of g.draft?.slots??[])if(g.reveal.includes(s.id))s.faceUp=true;g.reveal=[];}
export const empty=g=>g.draft.slots.every(s=>s.cardId===null);
export const publicDraft=(g,{selectable=true}={})=>g.draft?draftView(g.draft,{selectable:selectable&&g.reveal.length===0}):[];
export function validateCommon(g){if(![1,2,3].includes(g.stage)||![0,1].includes(g.turn)||!Number.isInteger(g.rng)||g.players.length!==2||g.players.some(p=>!Number.isSafeInteger(p.coins)||p.coins<0))throw Error('INVALID_GAME_STATE');}
export function validateCardLocations(g,db,extra=[]){const ids=[...g.players.flatMap(p=>p.cards),...g.discard,...(g.draft?.slots??[]).map(s=>s.cardId).filter(Boolean),...extra];if(ids.some(id=>!db[id])||new Set(ids).size!==ids.length)throw Error('CARD_LOCATION_CONFLICT');}
