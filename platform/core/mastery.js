// Derived exclusively from completed local records. Never stored as XP and never fed into AI.
import {validateRecord} from '../../sdk/core/schema.js';
export const EXPERIENCE_LEVELS=Object.freeze([
 {min:0,label:'미경험'},{min:1,label:'입문'},{min:5,label:'적응'},{min:15,label:'숙련'},{min:30,label:'베테랑'},{min:60,label:'달인'}
].map(Object.freeze));
export function experienceLevel(played){
 const n=Number.isFinite(played)?Math.max(0,Math.floor(played)):0;
 let i=0;while(i+1<EXPERIENCE_LEVELS.length&&n>=EXPERIENCE_LEVELS[i+1].min)i++;
 const tier=EXPERIENCE_LEVELS[i],next=EXPERIENCE_LEVELS[i+1]||null;
 return {label:tier.label,level:i,min:tier.min,next:next?.min??null,remaining:next?next.min-n:0,progress:next?(n-tier.min)/(next.min-tier.min):1};
}
const fresh=()=>({played:0,wins:0,rankSum:0,ranked:0,expectedSum:0,ahead:0,behind:0,tied:0,currentStreak:0,bestStreak:0,lastAt:null,recent:[],roles:Object.create(null)});
const kinds=()=>({competitive:fresh(),coop:fresh(),role:fresh()});
const clean=()=>({played:0,lastAt:null,...kinds(),byGame:Object.create(null)});
function valid(r){
 try{return !validateRecord(r).length&&new Set(r.players.map(p=>p.seat)).size===r.players.length&&r.players.every(p=>p.seat>=0&&p.seat<r.players.length&&p.rank<=r.players.length+Number(r.mode==='coop'&&r.players.length===1))&&new Set(r.players.filter(p=>!p.human&&!p.remote).map(p=>p.characterId)).size===r.players.filter(p=>!p.human&&!p.remote).length;}catch{return false;}
}
function add(bucket,r,p,me,kind){
 const won=kind==='coop'?r.outcome==='win':p.rank===1;
 bucket.played++;bucket.wins+=Number(won);bucket.lastAt=r.at;
 bucket.currentStreak=won?bucket.currentStreak+1:0;bucket.bestStreak=Math.max(bucket.bestStreak,bucket.currentStreak);
 bucket.recent.push(won?'win':'lose');if(bucket.recent.length>5)bucket.recent.shift();
 if(kind==='competitive'){
  bucket.rankSum+=p.rank;bucket.ranked++;bucket.expectedSum+=1/r.players.length;
  if(p.rank<me.rank)bucket.ahead++;else if(p.rank>me.rank)bucket.behind++;else bucket.tied++;
 }else if(kind==='role'){
  const role=r.detail?.roles?.[p.seat];
  if(typeof role==='string'&&role.length&&role.length<=80){const s=bucket.roles[role]||={played:0,wins:0};s.played++;s.wins+=Number(won);}
 }
}
function finish(b){
 return {...b,winRate:b.played?b.wins/b.played:null,meanRank:b.ranked?b.rankSum/b.ranked:null,expected:b.ranked?b.expectedSum/b.ranked:null};
}
function finishKinds(x){return {competitive:finish(x.competitive),coop:finish(x.coop),role:finish(x.role)};}
export function characterExperience(records,characters){
 const ids=new Set(characters.map(c=>c.id)),out=Object.fromEntries([...ids].map(id=>[id,clean()]));
 const seen=new Set();
 // Deterministic chronological order, even after importing an older backup.
 const sorted=(Array.isArray(records)?records:[]).filter(valid).slice().sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.id.localeCompare(b.id));
 for(const r of sorted){
  if(seen.has(r.id))continue;seen.add(r.id);
  const me=r.players.find(p=>p.human),kind=r.mode==='coop'?'coop':r.gameId==='embalming-girl'?'role':'competitive';
  for(const p of r.players){
   if(p.human||p.remote||!ids.has(p.characterId))continue;
   // Remote substitutions are excluded: historical record has no participation duration.
   const x=out[p.characterId],g=x.byGame[r.gameId]||={played:0,lastAt:null,...kinds()};
   x.played++;x.lastAt=r.at;g.played++;g.lastAt=r.at;
   add(x[kind],r,p,me,kind);add(g[kind],r,p,me,kind);
  }
 }
 for(const x of Object.values(out)){
  Object.assign(x,finishKinds(x),{experience:experienceLevel(x.played),gamesPlayed:Object.keys(x.byGame).length});
  for(const g of Object.values(x.byGame))Object.assign(g,finishKinds(g),{experience:experienceLevel(g.played)});
 }
 return out;
}
