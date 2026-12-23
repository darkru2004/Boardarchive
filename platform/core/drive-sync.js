import {exportBackup,importBackup,migrateBackup,parseBackup,exportImageBackupParts,scanImageBackup,isSafePortrait} from '../../sdk/core/backup.js';
import {validateRecord,SCHEMA} from '../../sdk/core/schema.js';
import {validateFamilyBackup} from '../../sdk/core/family-ledger.js';
import {isStoredArtKey} from '../../sdk/core/art-slot.js';
import {isSafeFont,importFonts} from '../../sdk/core/fonts.js';
import {hashBlob} from './drive-hash.js';
const META='driveSync.v1',LEAGUE='superLeague.v1.',UNLOCKS=['unlocked','unlocked.official.v1'];
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const dict=()=>Object.create(null);
const keyOK=k=>typeof k==='string'&&k.length>0&&k.length<=200&&!['__proto__','constructor','prototype'].includes(k);
const dateOK=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
const canon=v=>JSON.stringify(v,(_k,x)=>obj(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const equal=(a,b)=>canon(a)===canon(b);
const conflict=name=>{throw Error('동기화 충돌: '+name+'. 기존 백업을 보존합니다.');};
const sha=async value=>{
 const b=new Blob([canon(value)]);
 if(globalThis.crypto?.subtle&&b.size<=32*1024*1024)return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('');
 return hashBlob(b);
};
const idOK=k=>typeof k==='string'&&/^[a-zA-Z0-9-]{8,100}$/.test(k);
export async function validateLeague(s,engine){
 if(typeof engine.validateSeasonBackup==='function')return engine.validateSeasonBackup([s])[0];
 if(!s||s.v!==1||!idOK(s.id)||!dateOK(s.createdAt)||!Number.isInteger(s.seed)||s.seed<0||s.seed>4294967295||!Number.isInteger(s.round)||s.round<1||s.round>15||!Array.isArray(s.matches)||!Array.isArray(s.roster)||s.roster.length!==50||new Set(s.roster.map(c=>c.id)).size!==50||!Array.isArray(s.pots)||!Array.isArray(s.seedOrder)||s.seedOrder.length!==50||new Set(s.seedOrder).size!==50||!Object.hasOwn(engine.SL_GAMES,s.gameId)||s.gameFile!==engine.SL_GAMES[s.gameId].file||typeof s.human!=='boolean')throw Error('슈퍼리그 백업 손상 또는 새 버전 필요');
 const ids=s.pots.flat(),roster=new Set(s.roster.map(c=>c.id));
 if(ids.some(id=>id!==engine.HUMAN&&!roster.has(id))||ids.includes(engine.HUMAN)!==s.human||s.seedOrder.some(id=>!ids.includes(id)))throw Error('슈퍼리그 선수 오류');
 const draft={...structuredClone(s),round:1,checkpoint:null,matches:engine.leagueFixtures(s.pots,s.seed)},m=new Map(s.matches.map(x=>[x.id,x]));
 if(m.size!==s.matches.length)throw Error('슈퍼리그 중복 대진');
 for(let r=1;r<=14;r++){
  const pending=draft.matches.filter(x=>x.round===r);if(!pending.length)break;
  for(const x of pending){const y=m.get(x.id);if(!y||y.round!==x.round||y.table!==x.table||y.seed!==x.seed||!equal(y.ids,x.ids))throw Error('슈퍼리그 대진 손상');
   if(y.result){if(draft.round!==r||!['human','bot'].includes(y.result.source))throw Error('슈퍼리그 결과 손상');engine.acceptResult(draft,x.id,y.result,{source:y.result.source,steps:y.result.steps});}
  }
  if(draft.round===r)break;
 }
 if(draft.round!==s.round||draft.matches.length!==s.matches.length||draft.matches.some(x=>!!x.result!==!!m.get(x.id)?.result)||s.round===15&&!dateOK(s.completedAt))throw Error('슈퍼리그 라운드 오류');
 if(s.checkpoint&&(engine.humanFixture(s)?.id!==s.checkpoint.matchId||!engine.SL_GAMES[s.gameId].resume||!obj(s.checkpoint.state)||!Number.isInteger(s.checkpoint.rngState)||s.checkpoint.rngState<0||s.checkpoint.rngState>4294967295))throw Error('슈퍼리그 중간 저장 오류');
 return s;
}
async function mergeLeague(a,b,baseline){
 const base=s=>{const {round,matches,checkpoint,completedAt,...rest}=s;return rest;};
 if(!equal(base(a),base(b)))conflict('슈퍼리그 '+a.id+' 시즌 설정');
 const results=s=>new Map(s.matches.filter(m=>m.result).map(m=>[m.id,m.result.ranking])),x=results(a),y=results(b);
 for(const [id,r] of x)if(y.has(id)&&!equal(r,y.get(id)))conflict('슈퍼리그 '+id+' 확정 결과');
 const aInB=[...x.keys()].every(k=>y.has(k)),bInA=[...y.keys()].every(k=>x.has(k));
 if(!aInB&&!bInA)conflict('동일 시즌 분기');
 const next=structuredClone(aInB&&y.size>x.size?b:a),other=aInB&&y.size>x.size?a:b;
 if(next.checkpoint&&other.checkpoint&&next.checkpoint.matchId===other.checkpoint.matchId&&!equal(next.checkpoint,other.checkpoint)){
  if(baseline&&await sha(next.checkpoint)===baseline)next.checkpoint=other.checkpoint;
  else if(!baseline||await sha(other.checkpoint)!==baseline)conflict('슈퍼리그 인간 중간 저장');
 }
 if(!next.checkpoint&&other.checkpoint&&next.round===other.round&&!next.matches.find(m=>m.id===other.checkpoint.matchId)?.result)next.checkpoint=other.checkpoint;
 return next;
}
function mergeFamily(a,b){
 if(!a)return b;if(!b)return a;
 a=validateFamilyBackup(a);b=validateFamilyBackup(b);
 const rows=new Map();
 for(const f of [a,b])for(const r of f.entries){
  const p=f.family.profiles.findIndex(x=>x.id===r.profileId),profileId=a.family.profiles[p].id,k=p+':'+r.matchId,row={...r,profileId};
  if(rows.has(k)&&!equal(rows.get(k),row))conflict('가족 전적 '+r.matchId);rows.set(k,row);
 }
 return {v:1,family:a.family,entries:[...rows.values()].sort((a,b)=>(a.profileId+':'+a.matchId).localeCompare(b.profileId+':'+b.matchId))};
}
export async function mergeDataSnapshots(snapshots,engine,baseline={}){
 const records=new Map(),campaigns=dict(),settings=Object.fromEntries(UNLOCKS.map(k=>[k,dict()])),seasons=new Map(),deleted=new Set(),campaignVersions=new Map();let family=null,home=null;
 for(const raw of snapshots){
  if(raw?.format!=='boardarchive-backup')throw Error('데이터 백업 형식 오류');
  const d=migrateBackup(raw).data;
  if(!d||!Array.isArray(d.records)||!obj(d.campaigns)||!obj(d.settings)||Object.keys(d.portraits||{}).length||d.fonts)throw Error('데이터 백업 형식 오류');
  for(const r of d.records){if(validateRecord(r).length)throw Error('유효하지 않은 경기 기록');if(records.has(r.id)&&!equal(records.get(r.id),r))conflict('경기 '+r.id);records.set(r.id,r);}
  for(const k of UNLOCKS){const u=d.settings[k]||{};if(!obj(u))throw Error('업적 형식 오류');for(const [id,at] of Object.entries(u)){if(!keyOK(id)||!dateOK(at))throw Error('업적 형식 오류');if(!settings[k][id]||at<settings[k][id])settings[k][id]=at;}}
  for(const [k,v] of Object.entries(d.campaigns)){if(!keyOK(k)||!obj(v)||k!==v.gameId+':'+v.slot||!dateOK(v.updatedAt)||!obj(v.data))throw Error('이어하기 저장 형식 오류');const h=await sha(v);campaignVersions.set(k+':'+h,{key:k,value:v});}
  const cloud=d.driveSync||{};
  if(cloud.deleted!=null&&!Array.isArray(cloud.deleted))throw Error('삭제 이력 형식 오류');
  for(const t of cloud.deleted||[]){if(typeof t!=='string'||t.length>270||!/:([a-f0-9]{64})$/.test(t))throw Error('삭제 이력 오류');deleted.add(t);}
  if(d.superLeague!=null&&!Array.isArray(d.superLeague))throw Error('슈퍼리그 백업 형식 오류');
  for(const s of d.superLeague||[]){await validateLeague(s,engine);seasons.set(s.id,seasons.has(s.id)?await mergeLeague(seasons.get(s.id),s,baseline.checkpoints?.[s.id]):s);}
  if(d.family)family=mergeFamily(family,validateFamilyBackup(d.family));
  if(cloud.home!=null){if(!obj(cloud.home)||!Array.isArray(cloud.home.pins)||cloud.home.pins.some(x=>typeof x!=='string'||!/^[a-z0-9-]+$/.test(x)))throw Error('즐겨찾기 오류');home=home?{mode:home.mode==='pin'||cloud.home.mode==='pin'?'pin':'auto',pins:[...new Set([...home.pins,...cloud.home.pins])].sort()}:{mode:cloud.home.mode==='pin'?'pin':'auto',pins:[...new Set(cloud.home.pins)].sort()};}
 }
 for(const [version,row] of campaignVersions){if(deleted.has(version))continue;const {key:k,value:v}=row,old=campaigns[k];if(old&&!equal(old,v)){
   const baselineHash=baseline.campaigns?.[k],oldHash=await sha(old),newHash=await sha(v);
   if(baselineHash===newHash)continue;
   if(baselineHash!==oldHash)conflict('이어하기 '+k+' (같은 슬롯에서 서로 다른 진행)');
  }campaigns[k]=v;}
 return {format:'boardarchive-backup',schemaVersion:SCHEMA.backup,appVersion:snapshots[0].appVersion,exportedAt:new Date().toISOString(),data:{records:[...records.values()].sort((a,b)=>a.id.localeCompare(b.id)),portraits:{},campaigns,settings,superLeague:[...seasons.values()].sort((a,b)=>a.id.localeCompare(b.id)),...(family?{family}:{}),driveSync:{deleted:[...deleted].sort(),...(home?{home}:{})}}};
}
async function localData(storage,meta){
 const b=await exportBackup(storage,{images:false});
 b.data.superLeague=(await storage.getMany('settings',(await storage.keys('settings')).filter(k=>typeof k==='string'&&k.startsWith(LEAGUE)))).map(x=>x.value).sort((a,b)=>a.id.localeCompare(b.id));
 for(const k of UNLOCKS){const v=await storage.get('settings',k);if(v)b.data.settings[k]=v;}
 const home=await storage.get('settings','homePrefs'),deleted=new Set(meta.deleted||[]);
 for(const [key,hash] of Object.entries(meta.campaigns||{}))if(!Object.hasOwn(b.data.campaigns,key))deleted.add(key+':'+hash);
 b.data.driveSync={deleted:[...deleted],...(Array.isArray(home?.pins)?{home:{mode:home.mode,pins:home.pins}}:{})};
 return b;
}
async function applyData(storage,merged,before){
 const current=await localData(storage,{});
 for(const k of ['records','campaigns','superLeague','family','settings'])if(!equal(current.data[k],before.data[k]))throw Error('동기화 중 로컬 기록이 변경되었습니다. 다시 실행하세요.');
 if(!equal(current.data.driveSync.home,before.data.driveSync.home))throw Error('동기화 중 즐겨찾기가 변경되었습니다.');
 const d=merged.data,{superLeague,driveSync,...plain}=d;
 const summary=await importBackup(storage,{...merged,data:{...plain,campaigns:{}}},{mode:'merge'});
 if(summary.records.invalid)throw Error('기록 복원 오류');
 for(const k of new Set([...Object.keys(before.data.campaigns),...Object.keys(d.campaigns)])){
  const old=before.data.campaigns[k],next=d.campaigns[k];
  if(!equal(await storage.get('campaigns',k),old))conflict('동기화 중 이어하기 '+k+' 변경');
  if(equal(old,next))continue;
  if(next===undefined)await storage.del('campaigns',k);else await storage.put('campaigns',k,next);
 }
 for(const k of UNLOCKS){const old=await storage.get('settings',k)||{};for(const [id,at] of Object.entries(d.settings[k]||{}))if(!Object.hasOwn(old,id)||at<old[id])Object.defineProperty(old,id,{value:at,enumerable:true,writable:true,configurable:true});await storage.put('settings',k,old);}
 for(const s of d.superLeague){
  const task=async()=>{const old=await storage.get('settings',LEAGUE+s.id),expected=before.data.superLeague.find(x=>x.id===s.id);if(!equal(old,expected))conflict('동기화 중 시즌 '+s.id+' 변경');if(!equal(old,s))await storage.put('settings',LEAGUE+s.id,s);};
  if(globalThis.navigator?.locks?.request)await navigator.locks.request(LEAGUE+s.id,task);else await task();
 }
 if(d.driveSync.home){const old=await storage.get('settings','homePrefs')||{};await storage.put('settings','homePrefs',{...old,mode:d.driveSync.home.mode,pins:d.driveSync.home.pins});}
 const campaigns=dict();for(const [k,v] of Object.entries(d.campaigns))campaigns[k]=await sha(v);
 const checkpoints=dict();for(const s of d.superLeague)if(s.checkpoint)checkpoints[s.id]=await sha(s.checkpoint);
 return {campaigns,checkpoints,deleted:d.driveSync.deleted};
}
const dataSignature=b=>sha(b.data);
async function cleanup(transport,kind,old,keep){
 let retained=0;for(const file of old){if(file.id===keep.id)continue;try{if(!await transport.retire(kind,file))retained++;}catch{retained++;}}
 return {retained,remaining:(await transport.list(kind)).length};
}
export async function syncData(storage,transport,{accountId='',onProgress=()=>{}}={}){
 const engine=await import('./super-league.js'),allMeta=await storage.get('settings',META)||{},meta=allMeta.accountId===accountId?allMeta.data||{}:{};
 const before=await localData(storage,meta),old=await transport.list('data'),snapshots=[before];
 for(const file of old){onProgress('데이터 다운로드',0,Number(file.size));if(Number(file.size)>64*1024*1024)throw Error('데이터 백업 64MiB 초과. 수동 확인 필요');snapshots.push(parseBackup(await (await transport.read(file)).text()));}
 const merged=await mergeDataSnapshots(snapshots,engine,meta),signature=await dataSignature(merged);
 let keep=old.find(f=>f.appProperties?.baSignature===signature);
 if(keep&&await dataSignature(snapshots[old.indexOf(keep)+1])!==signature)keep=null;
 if(!keep)keep=await transport.put('data',new Blob([canon(merged)],{type:'application/json'}),signature);
 const applied=await applyData(storage,merged,before);
 const end=await cleanup(transport,'data',old,keep);
 await storage.put('settings',META,{...(allMeta.accountId===accountId?allMeta:{}),accountId,data:{...applied,at:new Date().toISOString(),id:keep.id,signature}});
 return {...end,id:keep.id,records:merged.data.records.length,seasons:merged.data.superLeague.length,changed:!old.some(f=>f.id===keep.id)};
}
const artKey=k=>keyOK(k)&&(/^[a-z0-9:-]{2,80}$/.test(k)||isStoredArtKey(k));
const fontKey=k=>/^[a-z0-9]{2,24}$/.test(k);
// Old asset packages contain epoch numbers, numeric strings, or non-date labels.
function artTime(value){
 if(typeof value==='string'&&dateOK(value)&&!/^\d+$/.test(value))return value;
 const n=typeof value==='number'?value:typeof value==='string'&&/^\d{10,13}$/.test(value)?Number(value):NaN;
 if(!Number.isFinite(n)||n<0)return '';
 const ms=n>=1e9&&n<1e11?n*1000:n;
 const d=new Date(ms);return Number.isFinite(d.getTime())?d.toISOString():'';
}
const timeRank=at=>at?Date.parse(at):-Infinity;
function newer(index,k,v,hash){
 const old=index.get(k),at=artTime(v.updatedAt),rank=timeRank(at);
 if(old&&timeRank(old.at)===rank&&old.hash!==hash)conflict('아트 '+k);
 if(!old||rank>timeRank(old.at))index.set(k,{at,hash});
}
async function installDriveArt(storage,blob,onProgress){
 const install=async(store,key,v)=>{
  const cur=await storage.get(store,key);
  if(!cur||timeRank(artTime(v.updatedAt))>timeRank(artTime(cur.updatedAt)))await storage.put(store,key,v);
  else if(timeRank(artTime(v.updatedAt))===timeRank(artTime(cur.updatedAt))&&await sha(v)!==await sha(cur))conflict('아트 '+key);
 };
 await scanImageBackup(blob,{onImage:(key,v)=>install('portraits',key,v),
  onFonts:async data=>{for(const [id,v] of Object.entries(data.fonts))await install('settings','font:'+id,v);await importFonts(storage,{fonts:{},prefs:data.prefs});},
  onProgress:(n,t)=>onProgress('아트 설치',n,t)});
}
async function artIndex(storage,onProgress){
 const index=new Map(),keys=(await storage.keys('portraits')).slice().sort();
 for(let start=0;start<keys.length;start+=8){
  for(const {key,value:v} of await storage.getMany('portraits',keys.slice(start,start+8))){
   if(!artKey(key)||!isSafePortrait(v?.dataUrl))throw Error('로컬 이미지 슬롯 오류: '+key);
   newer(index,'p:'+key,v,await sha(v));
  }onProgress('로컬 아트 확인',Math.min(start+8,keys.length),keys.length);
 }
 const fkeys=(await storage.keys('settings')).filter(k=>typeof k==='string'&&k.startsWith('font:')).sort();
 for(const {key,value:v} of await storage.getMany('settings',fkeys)){if(!fontKey(v?.id)||key!=='font:'+v.id||!isSafeFont(v.dataUrl))throw Error('로컬 폰트 오류');newer(index,'f:'+v.id,v,await sha(v));}
 return {index,prefs:await storage.get('settings','fontPrefs')||{}};
}
const artSignature=({index,prefs})=>sha({rows:[...index].sort(([a],[b])=>a.localeCompare(b)),prefs});
async function inspectArt(blob,idx,onProgress){
 const seen=new Map(),prefs={};
 await scanImageBackup(blob,{onImage:async(k,v)=>{if(!artKey(k)||!isSafePortrait(v?.dataUrl))throw Error('Drive 이미지 형식 오류: '+k);const h=await sha(v);newer(seen,'p:'+k,v,h);newer(idx,'p:'+k,v,h);},
 onFonts:async data=>{if(!obj(data?.fonts)||!obj(data?.prefs))throw Error('Drive 폰트 형식 오류');for(const [k,v] of Object.entries(data.fonts)){if(!fontKey(k)||v?.id!==k||!isSafeFont(v.dataUrl))throw Error('Drive 폰트 형식 오류');const h=await sha(v);newer(seen,'f:'+k,v,h);newer(idx,'f:'+k,v,h);}for(const [k,v] of Object.entries(data.prefs)){if(!keyOK(k))throw Error('폰트 설정 키 오류');prefs[k]=v;}},onProgress:(n,t)=>onProgress('아트 검증',n,t)});
 return artSignature({index:seen,prefs});
}
export async function syncAssets(storage,transport,{accountId='',onProgress=()=>{}}={}){
 const allMeta=await storage.get('settings',META)||{},meta=allMeta.accountId===accountId?allMeta.assets||{}:{};
 const local=await artIndex(storage,onProgress),localSig=await artSignature(local),old=await transport.list('assets');
 if(old.length===1&&old[0].id===meta.id&&old[0].version===meta.version&&localSig===meta.signature)return {id:meta.id,remaining:1,retained:0,changed:false,skipped:true,count:local.index.size};
 const blobs=[],merged=new Map(local.index);
 const covered=old.length===1&&old[0].id===meta.id&&old[0].version===meta.version&&Array.isArray(meta.index)&&meta.index.every(([k,v])=>{const now=local.index.get(k);return now&&(timeRank(now.at)>timeRank(v.at)||timeRank(now.at)===timeRank(v.at)&&now.hash===v.hash);})&&Object.keys(meta.prefs||{}).every(k=>Object.hasOwn(local.prefs,k));
 for(const file of covered?[]:old){
  const blob=await transport.read(file),signature=await inspectArt(blob,merged,onProgress);
  if(file.appProperties?.baSignature!==signature)throw Error('Drive 아트 내용 지문 불일치');
  blobs.push({file,blob,signature});
 }
 for(const {blob} of blobs)await installDriveArt(storage,blob,onProgress);
 const installed=await artIndex(storage,onProgress);
 for(const [k,v] of merged){const actual=installed.index.get(k);if(!actual||timeRank(actual.at)<timeRank(v.at)||timeRank(actual.at)===timeRank(v.at)&&actual.hash!==v.hash)throw Error('아트 설치 결과 불일치: '+k);}
 const signature=await artSignature(installed);let keep=blobs.find(x=>x.signature===signature)?.file;
 if(!keep){
  let part;for await(const x of exportImageBackupParts(storage,{split:false,onProgress:(n,t)=>onProgress('아트 패키징',n,t)}))part=x;
  if(!part?.done)throw Error('아트 백업 중단');
  if(await inspectArt(part.blob,new Map(),onProgress)!==signature)throw Error('아트 백업 중 이미지가 변경됐습니다. 다시 실행하세요.');
  keep=await transport.put('assets',part.blob,signature);
 }
 const end=await cleanup(transport,'assets',old,keep);
 await storage.put('settings',META,{...(allMeta.accountId===accountId?allMeta:{}),accountId,assets:{at:new Date().toISOString(),id:keep.id,version:keep.version,signature,index:[...installed.index],prefs:installed.prefs}});
 return {...end,id:keep.id,changed:!old.some(f=>f.id===keep.id),count:installed.index.size};
}
export const driveStatus=storage=>storage.get('settings',META);
