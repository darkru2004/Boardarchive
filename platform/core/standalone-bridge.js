// Board Archive V2.2 — data-only contract. Never mounts or styles game UI.
import {createIdbStorage,ensureDataSchema} from '../../sdk/core/storage.js';
import {parseCharacters,activeOnly,makeLookup,linesFor,LINE_KEYS} from '../../sdk/core/characters.js';
import {drawSeats,DIFFICULTIES} from '../../sdk/core/seating.js';
import {makeRng} from '../../sdk/core/rng.js';
import {buildPlayers} from '../../sdk/core/runner.js';
import {standingKey} from '../../sdk/core/character-standing.js';
import {isSafePortrait} from '../../sdk/core/backup.js';
import {loadFamily,localFamilyIdentity,profileBadge} from '../../sdk/core/family-profile.js';
import {newFamilyMatch,saveFamilyEntry} from '../../sdk/core/family-ledger.js';
import {buildRecord,saveRecord,listRecords} from '../../sdk/core/records.js';
import {computeAchievements} from './stats.js';
import {persistUnlocks} from './achievements-v2.js';

export const BRIDGE_VERSION=1;
// Launch selection travels in the fragment (no cache copies or personal profile data).
export function standaloneLaunchURL(entry,seats,difficulty,base){
 const expected=`standalone/${entry.id}/index.html`;
 if(entry.standaloneHtml!==expected||!DIFFICULTIES.includes(difficulty)||!Array.isArray(seats)||seats.length<entry.players.min||seats.length>entry.players.max||!seats[0]?.human||seats.some((s,i)=>s.seat!==i||s.remote||(i>0&&(s.human||!s.characterId))))throw Error('독립 게임 시작 설정 오류');
 const u=new URL(expected,base),p=new URLSearchParams({ba_start:'1',count:String(seats.length),difficulty});
 for(const s of seats.slice(1))p.append('character',s.characterId);
 u.hash=p.toString();
 return u;
}
export function readStandaloneLaunch(hash){
 const p=new URLSearchParams(String(hash).replace(/^#/,'')),count=Number(p.get('count')),difficulty=p.get('difficulty'),characterIds=p.getAll('character');
 if(p.get('ba_start')!=='1'||!Number.isInteger(count)||count<1||!DIFFICULTIES.includes(difficulty)||characterIds.length!==count-1||new Set(characterIds).size!==characterIds.length||characterIds.some(id=>!id))return null;
 return {count,difficulty,humanSeat:0,characterIds};
}
const readJSON=async path=>{
 const r=await fetch(new URL(path,import.meta.url));
 if(!r.ok)throw Error('아카이브 데이터 로딩 실패: '+r.status);
 return r.json();
};
const lock=fn=>globalThis.navigator?.locks?.request?globalThis.navigator.locks.request('boardarchive-standalone-records',fn):fn();

function normalizeResult(result,seats,entry){
 if(!result||typeof result!=='object')throw Error('종료 결과 없음');
 const out={summary:typeof result.summary==='string'?result.summary.slice(0,1000):''};
 if(result.detail!=null)out.detail=structuredClone(result.detail);
 if(result.coop){
  if(entry.mode!=='coop'||typeof result.coop.won!=='boolean'||(result.coop.score!=null&&!Number.isFinite(result.coop.score)))throw Error('협력 결과 오류');
  out.coop={won:result.coop.won,score:result.coop.score??null};
 }else{
  if(entry.mode==='coop'||!Array.isArray(result.ranking)||result.ranking.length!==seats.length)throw Error('순위 인원 불일치');
  out.ranking=result.ranking.map(r=>{
   if(!Number.isInteger(r?.seat)||!seats.some(s=>s.seat===r.seat)||!Number.isInteger(r.rank)||r.rank<1||r.rank>seats.length||(r.score!=null&&!Number.isFinite(r.score)))throw Error('순위/점수 오류');
   return {seat:r.seat,rank:r.rank,score:r.score??null};
  });
  if(new Set(out.ranking.map(r=>r.seat)).size!==seats.length||!out.ranking.some(r=>r.rank===1))throw Error('순위 좌석 중복 또는 1위 없음');
 }
 return out;
}

// Dependency injection is for isolated tests; the public opener uses the real local DB.
export function createStandaloneBridge({storage,characters,games,achievements,family=null,rng=makeRng()}){
 const look=makeLookup(characters),active=activeOnly(characters);
 const ctx={activeIds:active.map(c=>c.id),gameIds:games.filter(g=>!g.test&&g.mode!=='coop'&&!g.retired).map(g=>g.id)};
 async function start({gameId,count,difficulty='random',humanSeat=0,characterIds=null}){
  const entry=games.find(g=>g.id===gameId&&!g.retired&&!g.test&&g.standaloneHtml===`standalone/${g.id}/index.html`);
  if(!entry||!Number.isInteger(count)||count<entry.players.min||count>entry.players.max||!DIFFICULTIES.includes(difficulty)||!Number.isInteger(humanSeat)||humanSeat<0||humanSeat>=count)throw Error('독립 게임 시작 규격 오류');
  let seats;
  if(characterIds!==null){
   if(!Array.isArray(characterIds)||characterIds.length!==count-1||new Set(characterIds).size!==characterIds.length||characterIds.some(id=>!active.some(c=>c.id===id)))throw Error('독립 게임 캐릭터 선택 오류');
   let k=0;
   seats=Array.from({length:count},(_,seat)=>seat===humanSeat?{seat,human:true,characterId:null}:{seat,human:false,characterId:characterIds[k++]});
  }else{
   seats=drawSeats({characters,count,rng,difficulty,gameId});
   const at=seats.findIndex(s=>s.human);
   [seats[at],seats[humanSeat]]=[seats[humanSeat],seats[at]];
   seats.forEach((s,i)=>s.seat=i);
  }
  const identity=localFamilyIdentity(family),badge=profileBadge(identity);
  if(identity)Object.assign(seats[humanSeat],{familyRole:identity.role});
  const familyMatch=newFamilyMatch(seats);
  const players=await Promise.all(buildPlayers(seats,characters,gameId).map(async p=>{
   if(p.human)return {...p,isBot:false,color:badge?.color||'#a66b28',initial:badge?.initial||'나',name:badge?.name||'나',standingUrl:null};
   const c=look(p.characterId);
   let standingUrl=null;
   try{
    const images=await storage.getMany('portraits',[standingKey(c.id,'neutral'),c.id]);
    standingUrl=images.map(x=>x.value?.dataUrl).find(isSafePortrait)||null;
   }catch{/* missing art is optional */}
   return {...p,isBot:true,color:c.color,initial:c.initial,lines:Object.fromEntries(LINE_KEYS.map(k=>[k,linesFor(c,gameId,k)])),standingUrl};
  }));
  let rec=null,normalized=null,pending=null,ack=null;
  // Keep one stable record ID across retries. A second finish cannot create another row.
  const finish=result=>{
   if(ack)return Promise.resolve(ack);
   if(pending)return pending;
   try{
    if(!rec){
     normalized=normalizeResult(result,seats,entry);
     rec=buildRecord({game:{id:entry.id,version:entry.version},seats,result:normalized,difficulty});
    }
   }catch(e){return Promise.reject(e);}
   pending=lock(async()=>{
    if(!await storage.get('records',rec.id))await saveRecord(storage,rec);
    if(identity&&familyMatch)await saveFamilyEntry(storage,{identity,match:familyMatch,end:{id:familyMatch.id,at:rec.at,assistedSeats:[]},result:normalized,seat:humanSeat,gameId:entry.id,gameVersion:entry.version});
    const computed=computeAchievements(await listRecords(storage),achievements,ctx);
    const {fresh}=await persistUnlocks(storage,computed);
    ack={recordId:rec.id,unlocked:fresh.map(a=>({id:a.id,name:a.name}))};
    return ack;
   }).finally(()=>{pending=null;});
   return pending;
  };
  return {players,finish};
 }
 return Object.freeze({version:BRIDGE_VERSION,start});
}

export async function openStandaloneBridge(){
 const storage=createIdbStorage();
 await ensureDataSchema(storage);
 const [chars,registry,achievements,family]=await Promise.all([
  readJSON('../../sdk/data/characters.json'),readJSON('../../games/index.json'),readJSON('../data/achievements.json'),loadFamily(storage)
 ]);
 const parsed=parseCharacters(chars);
 if(parsed.errors.length)throw Error('캐릭터 데이터 오류');
 return createStandaloneBridge({storage,characters:parsed.characters,games:registry.games,achievements:achievements.achievements,family});
}
