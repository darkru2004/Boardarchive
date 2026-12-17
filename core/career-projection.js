import {officialRecords,seasonClasses} from './career.js';
import {validateSeasonBackup} from './super-league.js';

// Use one integrity contract for storage, restored seasons and all official projections.
function validOfficialSeasons(seasons){
 const classes=seasonClasses(seasons),seen=new Set(),valid=[];
 for(const s of seasons){if(!s||classes.get(s.id)!=='official'||seen.has(s.id))continue;try{valid.push(validateSeasonBackup([s])[0]);seen.add(s.id);}catch(e){console.warn('공식 시즌 집계 제외',e.message);}}
 return valid;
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
 for(const s of validOfficialSeasons(seasons)){
  if(seenSeasons.has(s.id))continue;
  seenSeasons.add(s.id);counts.officialSeasons++;
  let accepted=0;const roster=new Set(s.seedOrder||[]);
  for(const m of s.matches){
   const key='league:'+s.id+':'+m.id;if(seen.has(key)||!m.result||!Array.isArray(m.ids)||m.ids.length!==4||new Set(m.ids).size!==4||m.ids.some(id=>!roster.has(id))||!Array.isArray(m.result.ranking)||m.result.ranking.length!==4||!ranksOK(m.result.ranking))continue;
   const players=m.result.ranking.map(p=>({...p,human:m.ids[p.seat]===human,characterId:m.ids[p.seat]===human?null:m.ids[p.seat]}));
   if(m.ids.includes(human)!==(m.result.source==='human'))continue;
   seen.add(key);if(record(m.gameId||s.gameId,players,'league'))accepted++;
  }
  if(s.round===15&&accepted===110){
   counts.completeSeasons++;
   const champ=rows.get(championOf(s));if(champ){champ.championships++;gameBucket(champ,s.gameId).championships++;}
  }
 }
 return {rows:[...rows.values()],counts,classes};
}

/** Only finished official seasons contribute to rankings. Finals are honors, not extra rating samples. */
export const RANK_MIN_GAMES=8;
export function competitionHistory(seasons,characters,engine){
 const classes=seasonClasses(seasons),ids=[human,...characters.filter(c=>c.status!=='retired').map(c=>c.id)];
 const seen=new Set(),byGame=new Map(),honors=[],all=new Map(ids.map(id=>[id,[]]));
 for(const s of validOfficialSeasons(seasons).sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt)||a.id.localeCompare(b.id))){
  if(classes.get(s.id)!=='official'||s.round!==15||seen.has(s.id)||!Array.isArray(s.matches)||s.matches.length!==110)continue;
  try{
   const regular=s.matches.filter(m=>m.round<=10),semi=s.matches.filter(m=>m.round>=11&&m.round<=12),final=s.matches.filter(m=>m.round>=13);
   if(regular.length!==100||semi.length!==8||final.length!==2||new Set(s.matches.map(m=>m.id)).size!==110||s.matches.some(m=>!m.result||!Array.isArray(m.ids)||m.ids.length!==4||new Set(m.ids).size!==4||!Array.isArray(m.result.ranking)||m.result.ranking.length!==4||!ranksOK(m.result.ranking)))continue;
   if(s.disciplines)engine.verifyMixedFixtures(s.pots,regular,s.disciplines.map(g=>g.id));else engine.verifyFixtures(s.pots,regular);
   const reg=engine.standings(s),groups=engine.semifinalGroups(s),semis=engine.semifinalRows(s),finalists=semis.map(g=>g[0].id);
   const same=(a,b)=>a.length===b.length&&a.every(id=>b.includes(id));
   if(semi.some(m=>!same(m.ids,groups[m.table-1]||[]))||!final.every(m=>same(m.ids,finalists)))continue;
   const finals=engine.finalRows(s);if(finals.length!==4||!finals[0]?.id)continue;
   seen.add(s.id);
   for(const m of regular){
    const gid=m.gameId||s.gameId,rows=byGame.get(gid)||new Map(ids.map(id=>[id,stat()]));byGame.set(gid,rows);
    const players=m.result.ranking;for(const p of players){const b=rows.get(m.ids[p.seat]);if(b)updateRank(b,players,p);}
   }
   honors.push({seasonId:s.id,gameId:s.gameId,seriesId:s.disciplines?'mixed:'+s.disciplines.map(g=>g.id).sort().join('+'):s.gameId,gameName:s.gameName,completedAt:s.completedAt||s.createdAt,champion:finals[0].id,runnerUp:finals[1].id,third:finals[2].id,regularWinner:reg[0].id,finalists:finals.map(x=>({id:x.id,rank:x.rank,points:x.points}))});
  }catch(e){console.warn('공식 랭킹 시즌 제외',s.id,e.message);}
 }
 // Shared score and win-rate ties share rank. Unqualified participants remain visible without rank.
 function rank(rows){
  rows.sort((a,b)=>(b.score??-1)-(a.score??-1)||(b.winRate??-1)-(a.winRate??-1)||b.played-a.played||a.id.localeCompare(b.id));
  let prev=null;return rows.map((r,i)=>{const tied=prev&&r.score!==null&&Math.abs(r.score-prev.score)<1e-9&&Math.abs(r.winRate-prev.winRate)<1e-9;const out={...r,rank:r.score===null?null:tied?prev.rank:i+1};prev=out;return out;});
 }
 const disciplines=new Map();
 for(const [gid,stats] of byGame){
  const rows=rank([...stats].map(([id,b])=>({id,played:b.played,score:b.played>=RANK_MIN_GAMES?100*b.normalizedSum/b.played:null,winRate:b.played?b.wins/b.played:null})));
  disciplines.set(gid,rows);
  for(const row of rows)if(row.score!==null)all.get(row.id)?.push({...row,gameId:gid});
 }
 const overall=rank([...all].map(([id,rs])=>({id,played:rs.reduce((n,r)=>n+r.played,0),titles:rs.length,score:rs.length?rs.reduce((n,r)=>n+r.score,0)/rs.length:null,winRate:rs.length?rs.reduce((n,r)=>n+r.winRate,0)/rs.length:null,provisional:rs.length<2})));
 return {disciplines,overall,honors:honors.reverse()};
}

// Pairwise comparison is by finishing rank, not just first-place wins.
export function headToHead(records,seasons,characters){
 const known=new Set([human,...characters.filter(c=>c.status!=='retired').map(c=>c.id)]),rows=new Map(),seen=new Set();
 function add(key,gid,players,source){
  if(seen.has(key)||!ranksOK(players))return;seen.add(key);
  const participants=players.map(p=>({id:playerId(p),rank:p.rank})).filter(p=>known.has(p.id));
  if(new Set(participants.map(p=>p.id)).size!==participants.length)return;
  for(const a of participants)for(const b of participants)if(a.id!==b.id){
   const k=JSON.stringify([a.id,b.id,gid,source]),v=rows.get(k)||{a:a.id,b:b.id,gameId:gid,source,win:0,draw:0,loss:0};
   v[a.rank<b.rank?'win':a.rank===b.rank?'draw':'loss']++;rows.set(k,v);
  }
 }
 for(const r of officialRecords(records))if(r.mode!=='coop'&&r.gameId!=='embalming-girl'&&r.players.length>=2)add('r:'+r.id,r.gameId,r.players,'ordinary');
 for(const s of validOfficialSeasons(seasons))for(const m of s.matches||[])if(m.result&&m.ids?.length===4&&new Set(m.ids).size===4&&m.ids.every(id=>s.seedOrder?.includes(id))&&m.result.ranking?.length===4&&m.ids.includes(human)===(m.result.source==='human'))add('s:'+s.id+':'+m.id,m.gameId||s.gameId,m.result.ranking.map(p=>({...p,human:m.ids[p.seat]===human,characterId:m.ids[p.seat]===human?null:m.ids[p.seat]})),'league');
 return [...rows.values()];
}
