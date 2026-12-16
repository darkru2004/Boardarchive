// Official archive: read-only projections over existing records and Super League saves.
// Do not migrate/delete originals, change schema, or copy league matches into records.
import {validateRecord} from './schema.js';
export const OFFICIAL_FROM='2026-12-16T05:19:01.000Z';
export const OFFICIAL_UNLOCKS='unlocked.official.v1';
const epoch=Date.parse(OFFICIAL_FROM);
const after=at=>Number.isFinite(Date.parse(at))&&Date.parse(at)>=epoch;
const valid=r=>{try{return !validateRecord(r).length;}catch{return false;}};
export function isOfficialRecord(r){
 return valid(r)&&!r.clubCup&&after(r.at)&&!['practice','test','preseason','legacy'].includes(r.recordClass);
}
export const officialRecords=records=>records.filter(isOfficialRecord);
export const preseasonRecords=records=>records.filter(r=>!isOfficialRecord(r));
// Grandfather the first completed, human-played Azul season. No device-specific UUID in the public repo.
export function seasonClasses(seasons){
 const first=seasons.filter(s=>s.gameId==='azul'&&s.human===true&&s.round===15&&s.completedAt&&!after(s.createdAt)&&!['practice','test','preseason','legacy'].includes(s.recordClass))
  .slice().sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt)||a.id.localeCompare(b.id))[0];
 return new Map(seasons.map(s=>[s.id,['practice','test'].includes(s.recordClass)?'practice':['preseason','legacy'].includes(s.recordClass)?'preseason':s.id===first?.id||after(s.createdAt)?'official':'preseason']));
}
const human='@human';
const stat=()=>({played:0,wins:0,rankSum:0,normalizedSum:0});
const coopStat=()=>({played:0,wins:0});
const soloStat=()=>({played:0});
const make=()=>({ordinary:stat(),league:stat(),coop:coopStat(),solo:soloStat(),championships:0,byGame:Object.create(null)});
const playerId=p=>p.human?human:!p.remote&&!p.substituteId?p.characterId:null;
function ranksOK(players){
 const n=players.length, seats=new Set(players.map(p=>p.seat)),ranks=players.map(p=>p.rank).sort((a,b)=>a-b);
 return n>=2&&seats.size===n&&players.every(p=>Number.isInteger(p.seat)&&p.seat>=0&&p.seat<n&&Number.isInteger(p.rank)&&p.rank>=1&&p.rank<=n)&&ranks.every((r,i)=>r===ranks.indexOf(r)+1);
}
const gameBucket=(row,gid)=>row.byGame[gid]??=( {ordinary:stat(),league:stat(),coop:coopStat(),solo:soloStat(),championships:0} );
function updateRank(b,players,p){
 const n=players.length,tied=players.filter(q=>q.rank===p.rank).length,mid=p.rank+(tied-1)/2;
 b.played++;b.wins+=p.rank===1?1/tied:0;b.rankSum+=mid;b.normalizedSum+=(n-mid)/(n-1);
}
export function combined(row){
 const a=row.ordinary,b=row.league,played=a.played+b.played,wins=a.wins+b.wins;
 return {played,wins,winRate:played?wins/played:null,averageRank:played?(a.rankSum+b.rankSum)/played:null,normalized:played?(a.normalizedSum+b.normalizedSum)/played:null};
}
export function careerFrom(records,seasons,characters,championOf=()=>null){
 const rows=new Map([[human,{id:human,name:'나',...make()}]]);
 for(const c of characters)if(c.status!=='retired')rows.set(c.id,{id:c.id,name:c.name,...make()});
 const classes=seasonClasses(seasons),seen=new Set(),counts={ordinary:0,league:0,coop:0,solo:0,officialSeasons:0,completeSeasons:0};
 function record(gid,players,source,outcome){
  const ids=players.map(playerId).filter(Boolean);
  if(new Set(ids).size!==ids.length)return false;
  for(const p of players){
   const id=playerId(p),row=rows.get(id);if(!row)continue;
   const g=gameBucket(row,gid);
   for(const x of [row,g]){
    if(source==='coop'){x.coop.played++;if(outcome==='win')x.coop.wins++;}
    else if(source==='solo')x.solo.played++;
    else updateRank(x[source],players,p);
   }
  }
  counts[source]++;return true;
 }
 for(const r of officialRecords(records)){
  const key='record:'+r.id;if(seen.has(key))continue;seen.add(key);
  const source=r.mode==='coop'?'coop':r.players.length===1||r.gameId==='embalming-girl'?'solo':'ordinary';
  if(source==='ordinary'&&!ranksOK(r.players))continue;
  record(r.gameId,r.players,source,r.outcome);
 }
 const seenSeasons=new Set();
 for(const s of seasons){
  if(classes.get(s.id)!=='official'||seenSeasons.has(s.id)||!Array.isArray(s.matches))continue;
  seenSeasons.add(s.id);counts.officialSeasons++;
  let accepted=0;const roster=new Set(s.seedOrder||[]);
  for(const m of s.matches){
   const key='league:'+s.id+':'+m.id;if(seen.has(key)||!m.result||!Array.isArray(m.ids)||m.ids.length!==4||new Set(m.ids).size!==4||m.ids.some(id=>!roster.has(id))||!Array.isArray(m.result.ranking)||m.result.ranking.length!==4||!ranksOK(m.result.ranking))continue;
   const players=m.result.ranking.map(p=>({...p,human:m.ids[p.seat]===human,characterId:m.ids[p.seat]===human?null:m.ids[p.seat]}));
   if(m.ids.includes(human)!==(m.result.source==='human'))continue;
   seen.add(key);if(record(s.gameId,players,'league'))accepted++;
  }
  if(s.round===15&&accepted===110){
   counts.completeSeasons++;
   const champ=rows.get(championOf(s));if(champ){champ.championships++;gameBucket(champ,s.gameId).championships++;}
  }
 }
 return {rows:[...rows.values()],counts,classes};
}
