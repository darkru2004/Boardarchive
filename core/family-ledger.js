// Separate per-profile match ledger: archive records and historical achievements stay intact.
import {uuid} from './schema.js';
import {validFamilyRole,validateFamily,loadFamily,saveFamily,FAMILY_ROLES} from './family-profile.js';
export const FAMILY_MATCH_PREFIX='familyMatch.v1:';
const validId=x=>typeof x==='string'&&/^[a-zA-Z0-9-]{8,80}$/.test(x);
const gameIdOk=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(x)&&!Object.prototype.hasOwnProperty.call(Object.prototype,x);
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
  if(!match||!end||!validId(identity?.id)||!validFamilyRole(identity.role)||!match.participants.some(p=>p.seat===seat&&p.role===identity.role)||!gameIdOk(gameId)||typeof gameVersion!=='string'||gameVersion.length>80)return null;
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
  return (await storage.all('settings')).filter(x=>typeof x.key==='string'&&x.key.startsWith(FAMILY_MATCH_PREFIX+profileId+':')).map(x=>validateFamilyRow(x.value)).filter(r=>r&&r.profileId===profileId);
}
export function familyStats(rows){
  const out={played:0,wins:0,ai:0,network:0,coop:0,cleared:0,assisted:0,head:{played:0,wins:0,losses:0,ties:0},games:{}};
  for(const value of rows){const r=validateFamilyRow(value);if(!r)continue;out.played++;
    if(r.assisted){out.assisted++;continue;}
    const g=out.games[r.gameId]||=( {played:0,wins:0,head:{played:0,wins:0,losses:0,ties:0}} );g.played++;
    if(r.mode==='coop'){out.coop++;if(r.won)out.cleared++;continue;}
    if(r.network)out.network++;else out.ai++;
    if(r.won){out.wins++;g.wins++;}
    if(r.opponent&&['win','loss','tie'].includes(r.opponent.outcome))for(const h of [out.head,g.head]){h.played++;h[r.opponent.outcome==='win'?'wins':r.opponent.outcome==='loss'?'losses':'ties']++;}
  }
  return out;
}

// Never trust imported JSON as a ledger row; project only known, bounded fields.
export function validateFamilyRow(v){
  if(v?.v!==1||!validId(v.profileId)||!validId(v.matchId)||!validFamilyRole(v.role)||!gameIdOk(v.gameId)||typeof v.gameVersion!=='string'||v.gameVersion.length>80||typeof v.at!=='string'||!Number.isFinite(Date.parse(v.at))||typeof v.network!=='boolean'||typeof v.assisted!=='boolean'||typeof v.won!=='boolean'||!['coop','competitive'].includes(v.mode))return null;
  const r={v:1,profileId:v.profileId,role:v.role,matchId:v.matchId,at:v.at,gameId:v.gameId,gameVersion:v.gameVersion,network:v.network,assisted:v.assisted,mode:v.mode,won:v.won};
  if(v.mode==='competitive'){
    if(!Number.isInteger(v.rank)||v.rank<1||v.rank>12||v.won!==(v.rank===1))return null;
    r.rank=v.rank;r.opponent=null;
    if(v.opponent!=null){
      if(!v.network||!validFamilyRole(v.opponent.role)||v.opponent.role===v.role||!['win','loss','tie'].includes(v.opponent.outcome))return null;
      r.opponent={role:v.opponent.role,outcome:v.opponent.outcome};
    }
  }
  return r;
}
export const FAMILY_ACHIEVEMENTS=Object.freeze([
  {id:'first',name:'첫 발걸음',target:1,metric:'completed'},
  {id:'five',name:'보드게임 친구',target:5,metric:'completed'},
  {id:'twenty',name:'꾸준한 플레이어',target:20,metric:'completed'},
  {id:'fifty',name:'우리 집 보드게임 마스터',target:50,metric:'completed'},
  {id:'variety',name:'게임 탐험가',target:3,metric:'variety'},
  {id:'family',name:'함께하는 첫 판',target:1,metric:'family'},
  {id:'family-ten',name:'우리만의 게임 시간',target:10,metric:'family'},
  {id:'coop',name:'힘을 합쳐!',target:1,metric:'cleared'}
]);
// Participation rather than winning earns XP. No penalty or streak requirement.
export function familyProgress(rows){
  const unique=new Map();
  for(const value of rows){const r=validateFamilyRow(value);if(r&&!r.assisted)unique.set(r.profileId+':'+r.matchId,r);}
  const clean=[...unique.values()],s=familyStats(clean);
  const xp=clean.length*10,level=1+Math.floor(xp/100);
  const metrics={completed:clean.length,variety:Object.keys(s.games).length,family:s.head.played,cleared:s.cleared};
  return {xp,level,levelXp:xp%100,nextXp:100,achievements:FAMILY_ACHIEVEMENTS.map(a=>({...a,progress:Math.min(a.target,metrics[a.metric]),unlocked:metrics[a.metric]>=a.target}))};
}
export async function exportFamilyBackup(storage){
  const family=await loadFamily(storage);if(!family)return null;
  const entries=(await Promise.all(family.profiles.map(p=>listFamilyEntries(storage,p.id)))).flat();
  return {v:1,family,entries:entries.filter(r=>family.profiles[FAMILY_ROLES.indexOf(r.role)]?.id===r.profileId)};
}
export function validateFamilyBackup(value){
  if(value?.v!==1||!Array.isArray(value.entries)||value.entries.length>100000)throw Error('개인 프로필 백업 형식 오류');
  const family=validateFamily(value.family);if(!family)throw Error('개인 프로필 정보가 손상되었어요.');
  const entries=value.entries.map(validateFamilyRow);
  if(entries.some(r=>!r||family.profiles[FAMILY_ROLES.indexOf(r.role)]?.id!==r.profileId))throw Error('개인 전적 백업이 손상되었어요.');
  const keys=new Set();for(const r of entries){const k=r.profileId+':'+r.matchId;if(keys.has(k))throw Error('개인 전적 백업에 중복 판이 있어요.');keys.add(k);}
  return {v:1,family,entries};
}
// On merge, keep this device's nickname and active selection; the two family roles
// remap independently-created IDs. Match IDs deduplicate results across backups.
// Old backups with no family section never erase family data.
export async function importFamilyBackup(storage,value,{mode='merge'}={}){
  const incoming=validateFamilyBackup(value);
  const existing=await loadFamily(storage);
  const family=mode==='replace'||!existing?incoming.family:existing;
  const summary={added:0,skipped:0,profiles:2};
  if(mode==='replace'){
    for(const {key} of await storage.all('settings'))if(typeof key==='string'&&key.startsWith(FAMILY_MATCH_PREFIX))await storage.del('settings',key);
  }
  await saveFamily(storage,family);
  for(const r of incoming.entries){
    const profileId=family.profiles[FAMILY_ROLES.indexOf(r.role)].id,key=FAMILY_MATCH_PREFIX+profileId+':'+r.matchId;
    if(await storage.get('settings',key)){summary.skipped++;continue;}
    await storage.put('settings',key,{...r,profileId});summary.added++;
  }
  return summary;
}
