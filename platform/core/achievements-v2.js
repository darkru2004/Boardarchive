// Achievement v2: chronological replay of completed records, preserving legacy rules.
import {validateRecord} from '../../sdk/core/schema.js';
import {familiarity,rivalry,partnership} from './relationships.js';
const types=new Set(['complete','success','streak','distinct','char-count','char-games','bond','rival','partner','game-mastery','comeback','hard-win','no-hint']);
const count=()=>({played:0,wins:0,streak:0,best:0,lossRun:0,comebacks:0,hard:0,noHint:0});
const profile=()=>({played:0,gamesPlayed:0,titles:new Set(),competitive:{ahead:0,behind:0,tied:0},coop:{played:0,wins:0},byGame:new Map()});
const valid=r=>{try{return !validateRecord(r).length&&new Set(r.players.map(p=>p.seat)).size===r.players.length&&r.players.every(p=>p.seat>=0&&p.seat<r.players.length&&p.rank<=r.players.length+Number(r.mode==='coop'&&r.players.length===1))&&new Set(r.players.filter(p=>!p.human&&!p.remote).map(p=>p.characterId)).size===r.players.filter(p=>!p.human&&!p.remote).length;}catch{return false;}};
const update=(b,won,r)=>{b.played++;if(won===null)return;if(won){b.wins++;b.streak++;b.best=Math.max(b.best,b.streak);if(b.lossRun>=3)b.comebacks++;b.lossRun=0;if(r.difficulty==='hard')b.hard++;}else{b.streak=0;b.lossRun++;}};
export function computeAchievementsV2(records,defs,ctx={}){
 const active=new Set(ctx.activeIds||[]),restrict=Array.isArray(ctx.activeIds),all=count(),games=new Map(),chars=new Map(),titles=new Set(),seen=new Set();
 const states=defs.map(d=>({d,progress:0,at:null,known:types.has(d.type.slice(3))&&Number.isInteger(d.n)&&d.n>0}));
 const values=(d)=>{
  const b=d.gameId?games.get(d.gameId)||count():all;
  const candidates=d.characterId?[chars.get(d.characterId)].filter(Boolean):[...chars.values()];
  const max=fn=>candidates.reduce((n,c)=>Math.max(n,fn(c)),0);
  switch(d.type.slice(3)){
   case 'complete':return b.played;
   case 'success':return b.wins;
   case 'streak':return b.best;
   case 'distinct':return titles.size;
   case 'char-count':return chars.size;
   case 'char-games':return max(c=>c.played);
   case 'bond':return max(c=>familiarity(c).points);
   case 'rival':return max(c=>rivalry(c.competitive).level);
   case 'partner':return max(c=>partnership(c.coop).level);
   case 'game-mastery':return max(c=>Math.max(0,...c.byGame.values()));
   case 'comeback':return b.comebacks;
   case 'hard-win':return b.hard;
   case 'no-hint':return b.noHint;
   default:return 0;
  }
 };
 const sorted=(Array.isArray(records)?records:[]).filter(valid).slice().sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.id.localeCompare(b.id));
 for(const r of sorted){
  if(seen.has(r.id))continue;seen.add(r.id);
  const me=r.players.find(p=>p.human),coop=r.mode==='coop',role=r.gameId==='embalming-girl';
  // A score-only solo run is a completion, not an automatic victory.
  const won=coop?r.outcome==='win':r.players.length>1?me.rank===1:null;
  const g=games.get(r.gameId)||count();games.set(r.gameId,g);titles.add(r.gameId);
  update(all,won,r);update(g,won,r);
  if(r.gameId==='sealed'&&r.players.length===1&&r.detail?.hints===0&&typeof r.detail?.caseId==='string'&&r.detail.caseId){all.noHint++;g.noHint++;}
  for(const p of r.players){
   if(p.human||p.remote||(restrict&&!active.has(p.characterId)))continue;
   const c=chars.get(p.characterId)||profile();chars.set(p.characterId,c);
   c.played++;c.titles.add(r.gameId);c.gamesPlayed=c.titles.size;c.byGame.set(r.gameId,(c.byGame.get(r.gameId)||0)+1);
   if(coop){c.coop.played++;if(won)c.coop.wins++;}
   else if(!role){if(me.rank<p.rank)c.competitive.behind++;else if(me.rank>p.rank)c.competitive.ahead++;else c.competitive.tied++;}
  }
  for(const s of states){if(!s.known||s.at!==null)continue;s.progress=Math.max(s.progress,values(s.d));if(s.progress>=s.d.n)s.at=r.at;}
 }
 return states.map(({d,known,progress,at})=>({id:d.id,name:d.name,desc:d.desc,group:d.group||'기타',gameId:d.gameId,characterId:d.characterId,tier:d.tier,rare:!!d.rare,progress,target:known?d.n:0,unlocked:at!==null,at,...(!known?{unknownType:true}:{})}));
}
// Serialize writes from the result screen and records screen on the same storage object.
const writes=new WeakMap();
export function persistUnlocks(storage,computed){
 const work=(writes.get(storage)||Promise.resolve()).catch(()=>{}).then(async()=>{
  const sticky={...((await storage.get('settings','unlocked'))||{})},fresh=[];
  for(const a of computed)if(a.unlocked&&!Object.hasOwn(sticky,a.id)){sticky[a.id]=a.at;fresh.push(a);}
  if(fresh.length)await storage.put('settings','unlocked',sticky);
  return {sticky,fresh};
 });
 writes.set(storage,work);return work;
}
