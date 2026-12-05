// Separate per-profile match ledger: archive records and historical achievements stay intact.
import {uuid} from './schema.js';
import {validFamilyRole} from './family-profile.js';
export const FAMILY_MATCH_PREFIX='familyMatch.v1:';
const validId=x=>typeof x==='string'&&/^[a-zA-Z0-9-]{8,80}$/.test(x);
export function validateFamilyMatch(value){
  if(!validId(value?.id)||!Array.isArray(value.participants)||!value.participants.length||value.participants.length>12)return null;
  const participants=value.participants.map(p=>Number.isInteger(p?.seat)&&p.seat>=0&&p.seat<12&&validFamilyRole(p.role)?{seat:p.seat,role:p.role}:null);
  if(participants.some(p=>!p)||new Set(participants.map(p=>p.seat)).size!==participants.length)return null;
  return {id:value.id,participants};
}
export function newFamilyMatch(seats){
  return validateFamilyMatch({id:uuid(),participants:seats.filter(s=>(s.human||s.remote)&&validFamilyRole(s.familyRole)).map(s=>({seat:s.seat,role:s.familyRole}))});
}
export function validateFamilyEnd(value,match){
  if(!match||value?.id!==match.id||typeof value.at!=='string'||!Number.isFinite(Date.parse(value.at))||!Array.isArray(value.assistedSeats)||value.assistedSeats.length>12||value.assistedSeats.some(s=>!Number.isInteger(s)||s<0||s>=12))return null;
  return {id:match.id,at:value.at,assistedSeats:[...new Set(value.assistedSeats)]};
}
export function buildFamilyEntry({identity,match,end,result,seat,gameId,gameVersion,network=false}){
  match=validateFamilyMatch(match);end=validateFamilyEnd(end,match);
  if(!match||!end||!validId(identity?.id)||!validFamilyRole(identity.role)||!match.participants.some(p=>p.seat===seat&&p.role===identity.role)||typeof gameId!=='string'||!gameId||typeof gameVersion!=='string')return null;
  const coop=result?.coop;
  const row={v:1,profileId:identity.id,role:identity.role,matchId:match.id,at:end.at,gameId,gameVersion,network:!!network,assisted:end.assistedSeats.length>0,mode:coop?'coop':'competitive'};
  if(coop){if(typeof coop.won!=='boolean')return null;row.won=coop.won;return row;}
  const ranks=result?.ranking;if(!Array.isArray(ranks)||!ranks.length||ranks.length>12||ranks.some(r=>!Number.isInteger(r?.seat)||r.seat<0||r.seat>=12||!Number.isInteger(r.rank)||r.rank<1||r.rank>ranks.length)||new Set(ranks.map(r=>r.seat)).size!==ranks.length)return null;
  if(match.participants.some(p=>!ranks.some(r=>r.seat===p.seat)))return null;
  const me=ranks.find(r=>r.seat===seat);if(!me)return null;
  row.rank=me.rank;row.won=me.rank===1;row.opponent=null;
  // A family head-to-head requires exactly one opposite-role participant and no duplicate roles.
  const other=match.participants.filter(p=>p.role!==identity.role);
  if(network&&match.participants.length===2&&other.length===1){
    const rival=ranks.find(r=>r.seat===other[0].seat);
    row.opponent={role:other[0].role,outcome:me.rank<rival.rank?'win':me.rank>rival.rank?'loss':'tie'};
  }
  return row;
}
export async function saveFamilyEntry(storage,args){
  const row=buildFamilyEntry(args);if(!row)return null;
  const key=FAMILY_MATCH_PREFIX+row.profileId+':'+row.matchId;
  const previous=await storage.get('settings',key);if(previous)return previous;
  await storage.put('settings',key,row);return row;
}
export async function listFamilyEntries(storage,profileId){
  return (await storage.all('settings')).filter(x=>x.key.startsWith?.(FAMILY_MATCH_PREFIX+profileId+':')).map(x=>x.value);
}
export function familyStats(rows){
  const out={played:0,wins:0,ai:0,network:0,coop:0,cleared:0,assisted:0,head:{played:0,wins:0,losses:0,ties:0},games:{}};
  for(const r of rows){if(!r||r.v!==1)continue;out.played++;
    if(r.assisted){out.assisted++;continue;}
    const g=out.games[r.gameId]||=( {played:0,wins:0,head:{played:0,wins:0,losses:0,ties:0}} );g.played++;
    if(r.mode==='coop'){out.coop++;if(r.won)out.cleared++;continue;}
    if(r.network)out.network++;else out.ai++;
    if(r.won){out.wins++;g.wins++;}
    if(r.opponent&&['win','loss','tie'].includes(r.opponent.outcome))for(const h of [out.head,g.head]){h.played++;h[r.opponent.outcome==='win'?'wins':r.opponent.outcome==='loss'?'losses':'ties']++;}
  }
  return out;
}
