// Local club league and fixed ten-round monthly cup. No simulated games or AI changes.
import {validateRecord} from '../../sdk/core/schema.js';
export const CUP_RULE='club-cup-v1';
const CAST=['rapi','edel','yuno','yukiteru','scarlet','frieren','fern','stark','levi','eren','mikasa','erwin','shinchan','chiikawa','hachiware','usagi','yunseo','hitori','ryo','kita'];
const FIXTURES=['uno','kingdomino','sushigo','patchwork','flip7','uno','kingdomino','sushigo','patchwork','flip7'];
const monthOK=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(s);
export function seasonOf(at=new Date()){
 const t=new Date(at).getTime();if(!Number.isFinite(t))return null;
 // Fixed KST season boundaries, independent of device time zone.
 return new Date(t+9*3600000).toISOString().slice(0,7);
}
export function cupFixture(season,round){
 if(!monthOK(season)||!Number.isInteger(round)||round<1||round>10)return null;
 const gameId=FIXTURES[round-1],count=gameId==='patchwork'?2:4;
 const offset=(Number(season.slice(0,4))*12+Number(season.slice(5)))%CAST.length;
 const first=FIXTURES.slice(0,round-1).reduce((n,g)=>n+(g==='patchwork'?1:3),0);
 const humanSeat=(round-1+offset)%count;
 let b=0;const seats=Array.from({length:count},(_,seat)=>seat===humanSeat?{seat,human:true,characterId:null}:{seat,human:false,characterId:CAST[(offset+first+b++)%CAST.length]});
 return {rule:CUP_RULE,season,round,gameId,count,seats};
}
export const cupSlot=tag=>'cup:'+tag.season+':'+tag.round;
const sameSeats=(a,b)=>Array.isArray(a)&&a.length===b.length&&b.every(p=>a.some(q=>q&&q.seat===p.seat&&!!q.human===p.human&&!q.remote&&q.characterId===p.characterId));
export function cupTagValid(tag,gameId,seats){
 const f=tag?.rule===CUP_RULE?cupFixture(tag.season,tag.round):null;
 return !!f&&f.gameId===gameId&&sameSeats(seats,f.seats);
}
export function competitionRecord(r){
 try{
  if(validateRecord(r).length||r.mode==='coop'||r.gameId==='embalming-girl'||r.net||r.players.length<2||r.players.some(p=>p.remote||p.substituteId))return false;
  const n=r.players.length,p=r.players;
  if(new Set(p.map(x=>x.seat)).size!==n||p.some(x=>x.seat<0||x.seat>=n||x.rank>n))return false;
  const ids=p.filter(x=>!x.human).map(x=>x.characterId);if(new Set(ids).size!==ids.length)return false;
  const ranks=p.map(x=>x.rank).sort((a,b)=>a-b);return ranks.every((x,i)=>x===ranks.indexOf(x)+1);
 }catch{return false;}
}
export function rankPoints(players,seat){
 const p=players.find(x=>x.seat===seat),n=players.length;
 if(!p||n<2)return null;
 const tied=players.filter(x=>x.rank===p.rank).length;
 return 100*(n-p.rank-(tied-1)/2)/(n-1);
}
const recordsFor=records=>{
 const seen=new Set();return (Array.isArray(records)?records:[]).filter(competitionRecord).slice().sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.id.localeCompare(b.id)).filter(r=>{if(seen.has(r.id))return false;seen.add(r.id);return true;});
};
export function availableSeasons(records,now=new Date()){
 return [...new Set([seasonOf(now),...recordsFor(records).flatMap(r=>[seasonOf(r.at),...(cupTagValid(r.clubCup,r.gameId,r.players)?[r.clubCup.season]:[])])].filter(monthOK))].sort().reverse();
}
export function leagueStandings(records,characters,season,{difficulty='all'}={}){
 const active=characters.filter(c=>c.status!=='retired'),known=new Set(active.map(c=>c.id));
 const entries=[{id:'@human',name:'나'},...active],rows=new Map(entries.map(c=>[c.id,{id:c.id,name:c.name,played:0,points:0,wins:0,games:new Set()}]));
 let matches=0;
 for(const r of recordsFor(records)){
  if(seasonOf(r.at)!==season||(difficulty!=='all'&&r.difficulty!==difficulty)||r.players.some(p=>!p.human&&!known.has(p.characterId)))continue;
  matches++;
  const winners=r.players.filter(p=>p.rank===1).length;
  for(const p of r.players){
   const row=rows.get(p.human?'@human':p.characterId);row.played++;row.points+=rankPoints(r.players,p.seat);row.wins+=p.rank===1?1/winners:0;row.games.add(r.gameId);
  }
 }
 const scored=[...rows.values()].map(r=>({id:r.id,name:r.name,played:r.played,points:r.points,mean:r.played?r.points/r.played:null,winRate:r.played?r.wins/r.played:null,titles:r.games.size,qualified:r.played>=5&&r.games.size>=2,rank:null}));
 const order=(a,b)=>(b.mean??-1)-(a.mean??-1)||b.played-a.played||a.id.localeCompare(b.id);
 const ranked=scored.filter(r=>r.qualified).sort(order),pending=scored.filter(r=>!r.qualified).sort(order);
 ranked.forEach((r,i)=>{r.rank=i&&Math.abs(r.mean-ranked[i-1].mean)<1e-9?ranked[i-1].rank:i+1;});
 return {season,matches,ranked,pending,rows:[...ranked,...pending]};
}
export function cupProgress(records,season){
 const byRound=new Map();
 for(const r of recordsFor(records)){
  const tag=r.clubCup;
  if(tag?.season!==season||!cupTagValid(tag,r.gameId,r.players)||r.difficulty!=='normal'||seasonOf(r.at)<season)continue;
  if(!byRound.has(tag.round))byRound.set(tag.round,r);
 }
 const fixtures=Array.from({length:10},(_,i)=>{
  const f=cupFixture(season,i+1);if(!f)return null;
  const r=byRound.get(f.round),me=r?.players.find(p=>p.human);
  return {...f,result:r?{recordId:r.id,at:r.at,rank:me.rank,points:rankPoints(r.players,me.seat)}:null};
 }).filter(Boolean);
 const done=fixtures.filter(f=>f.result),points=done.reduce((n,f)=>n+f.result.points,0),complete=done.length===10;
 const medal=complete?(points>=750?'gold':points>=600?'silver':points>=450?'bronze':'completed'):null;
 return {season,fixtures,completed:done.length,points,complete,medal,next:fixtures.find(f=>!f.result)||null};
}
