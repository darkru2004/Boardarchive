import { exportFonts, importFonts } from './fonts.js';
import {isStoredArtKey} from './art-slot.js';
import { SCHEMA, APP_VERSION, validateRecord } from './schema.js';
import { BGM_MAX_BYTES } from './bgm.js';
import {exportFamilyBackup,validateFamilyBackup,importFamilyBackup} from './family-ledger.js';

export const BACKUP_FORMAT = 'boardarchive-backup';
// 초상화는 이미지 data URL만 허용(화면에 그대로 쓰이므로 형식 검사)
export const isSafePortrait = u => typeof u === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u);
const PORTABLE_SETTINGS = ['unlocked','unlocked.official.v1']; // 기기마다 다른 값(마지막 백업 시각 등)은 백업에 넣지 않는다

const fontPart = async storage => { const f = await exportFonts(storage); return Object.keys(f.fonts).length || Object.keys(f.prefs).length ? { fonts: f } : {}; };
// images:false = 이미지·폰트를 뺀 '데이터 백업'(기록·캠페인·업적). 기본(true)은 예전과 같은 통째 백업.
export async function exportBackup(storage, { images = true } = {}) {
  const records = (await storage.all('records')).map(x => x.value);
  const portraits = {};
  if (images) for (const { key, value } of await storage.all('portraits')) portraits[key] = value;
  const campaigns = {};
  for (const { key, value } of await storage.all('campaigns')) campaigns[key] = value;
  const settings = {};
  for (const k of PORTABLE_SETTINGS) { const v = await storage.get('settings', k); if (v !== undefined) settings[k] = v; }
  const family=await exportFamilyBackup(storage);
  const seasonKeys=(await storage.keys('settings')).filter(k=>typeof k==='string'&&k.startsWith('superLeague.v1.'));
  const superLeague=(await storage.getMany('settings',seasonKeys)).map(x=>x.value).filter(s=>s?.v===1);
  return {
    format: BACKUP_FORMAT, schemaVersion: SCHEMA.backup, appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    data: { records, portraits, campaigns, settings, ...(family?{family}:{}), ...(superLeague.length?{superLeague}:{}), ...(images ? await fontPart(storage) : {}) }
  };
}

export function parseBackup(text) {
  let obj;
  try { obj = JSON.parse(text); } catch { throw new Error('백업 파일을 읽을 수 없습니다 (JSON 형식이 아님)'); }
  if (!obj || obj.format !== BACKUP_FORMAT) throw new Error('이 앱의 백업 파일이 아닙니다');
  return obj;
}

// 옛 백업 -> 현재 형식. 입력은 복사해서 쓰므로 원본 객체는 그대로 남는다.
// migrations[n] = (obj) => obj  (n 버전 -> n+1 버전)
export function migrateBackup(input, { migrations = {}, current = SCHEMA.backup } = {}) {
  let obj = structuredClone(input);
  if (!Number.isInteger(obj.schemaVersion) || obj.schemaVersion < 1) throw new Error('백업 버전 정보가 없습니다');
  if (obj.schemaVersion > current) throw new Error(`백업(v${obj.schemaVersion})이 이 앱(v${current})보다 새 버전입니다. 앱을 업데이트하세요.`);
  while (obj.schemaVersion < current) {
    const m = migrations[obj.schemaVersion];
    if (!m) throw new Error(`백업 v${obj.schemaVersion}→v${obj.schemaVersion + 1} 변환 함수가 없습니다`);
    obj = m(obj);
    obj.schemaVersion = obj.schemaVersion + 1;
  }
  return obj;
}

// mode 'merge'(기본): 기존 기록은 두고 없는 것만 추가(같은 파일을 두 번 가져와도 중복 없음).
// mode 'replace': 현재 기록·초상화·캠페인을 비우고 백업 내용으로 교체.
export async function importBackup(storage, input, { mode = 'merge', migrations, current } = {}) {
  const obj = migrateBackup(input, { migrations, current });
  const d = obj.data;
  if (!d || !Array.isArray(d.records)) throw new Error('백업 내용이 손상되었습니다 (records 없음)');
  // Validate optional family data before any destructive replace operations.
  const family=d.family==null?null:validateFamilyBackup(d.family);
  const league=d.superLeague==null?null:await import('./super-league.js');
  const seasons=league?league.validateSeasonBackup(d.superLeague):[];
  const good = [], invalid = [];
  for (const r of d.records) (validateRecord(r).length ? invalid : good).push(r);

  const summary = { mode, records: { added: 0, skipped: 0, invalid: invalid.length }, portraits: { added: 0, updated: 0, kept: 0 },
    campaigns: { added: 0, updated: 0, kept: 0 }, unlocked: { added: 0 } };

  if (mode === 'replace') {
    for (const s of ['records', 'portraits', 'campaigns']) await storage.clear(s);
    for (const k of PORTABLE_SETTINGS) await storage.del('settings', k);
  }
  const existing = new Set((await storage.all('records')).map(x => x.key));
  for (const r of good) {
    if (existing.has(r.id)) { summary.records.skipped++; continue; }
    await storage.put('records', r.id, r); existing.add(r.id); summary.records.added++;
  }
  const mergeNewer = async (store, items, counts) => {
    for (const [key, v] of Object.entries(items || {})) {
      if (store === 'portraits' && !isSafePortrait(v && v.dataUrl)) { summary.portraits.invalid = (summary.portraits.invalid || 0) + 1; continue; }
      const cur = await storage.get(store, key);
      if (!cur) { await storage.put(store, key, v); counts.added++; }
      else if ((v.updatedAt || '') > (cur.updatedAt || '')) { await storage.put(store, key, v); counts.updated++; }
      else counts.kept++;
    }
  };
  await mergeNewer('portraits', d.portraits, summary.portraits);
  await mergeNewer('campaigns', d.campaigns, summary.campaigns);
  const inU = (d.settings && d.settings.unlocked) || {};
  const curU = (await storage.get('settings', 'unlocked')) || {};
  for (const [id, at] of Object.entries(inU)) {
    if (!(id in curU) || at < curU[id]) { if (!(id in curU)) summary.unlocked.added++; curU[id] = at; }
  }
  await storage.put('settings', 'unlocked', curU);
  const official=d.settings?.['unlocked.official.v1'];
  if(official&&typeof official==='object'&&!Array.isArray(official)){const merged={...((await storage.get('settings','unlocked.official.v1'))||{})};for(const [id,at] of Object.entries(official))if(typeof at==='string'&&Number.isFinite(Date.parse(at))&&(!Object.hasOwn(merged,id)||at<merged[id]))Object.defineProperty(merged,id,{value:at,enumerable:true,writable:true,configurable:true});await storage.put('settings','unlocked.official.v1',merged);}
  if(league)summary.superLeague=await league.restoreSeasonBackup(storage,seasons);
  if (family) summary.family=await importFamilyBackup(storage,family,{mode});
  if (d.fonts) summary.fonts = await importFonts(storage, d.fonts);
  return summary;
}

// ---- 이미지만 백업: 캐릭터 초상화·게임 타이틀·카드 일러스트(portraits 칸)만 따로 내보내고 가져온다. 기록·설정은 건드리지 않는다. ----
export const IMAGES_FORMAT = 'boardarchive-images';
export async function exportImages(storage) {
  const portraits = {};
  for (const { key, value } of await storage.all('portraits')) portraits[key] = value;
  return { format: IMAGES_FORMAT, schemaVersion: 1, appVersion: APP_VERSION, exportedAt: new Date().toISOString(), data: { portraits, ...(await fontPart(storage)) } };
}

// Large image exports: read small IDB batches, serialize individual records and
// assemble Blob chunks, never one giant JS string. Each split is a legacy v1 JSON.
export async function* exportImageBackupParts(storage,{split=false,partBytes=16*1024*1024,onProgress=()=>{},cancelled=()=>false}={}){
  if(!Number.isFinite(partBytes)||partBytes<256)throw new Error('백업 분할 크기 오류');
  const keys=await storage.keys('portraits'),total=keys.length;
  const at=new Date().toISOString();
  const header=JSON.stringify({format:IMAGES_FORMAT,schemaVersion:1,appVersion:APP_VERSION,exportedAt:at}).slice(0,-1)+',"data":{"portraits":{';
  const tail=fonts=>'}'+(fonts?',"fonts":'+JSON.stringify(fonts):'')+'}}';
  const part=await fontPart(storage),fonts=part.fonts;
  let partNo=0,processed=0,count=0,segments=[],pending=[],pendingBytes=0,size=0;
  const flush=()=>{if(pending.length){segments.push(new Blob(pending));pending=[];pendingBytes=0;}};
  const finish=(fontData,done)=>{flush();const blob=new Blob([header,...segments,tail(fontData)],{type:'application/json'});const out={blob,part:++partNo,count,processed,total,done};segments=[];size=0;count=0;return out;};
  if(cancelled())return;
  // Keep every font and its preferences together, to preserve cross-font references.
  if(split&&fonts){yield finish(fonts,total===0);if(!total||cancelled())return;}
  for(let start=0;start<total;start+=8){
    if(cancelled())return;
    const rows=await storage.getMany('portraits',keys.slice(start,start+8));
    for(const {key,value} of rows){
      if(cancelled())return;
      if(value===undefined)throw new Error('백업 중 이미지 목록이 변경됐어요. 다시 시도하세요.');
      const entry=new Blob([JSON.stringify(String(key)),':',JSON.stringify(value)]);
      if(split&&count&&size+entry.size+1+header.length+2>partBytes){
        yield finish(null,false);if(cancelled())return;
      }
      if(count){pending.push(',');pendingBytes++;size++;}
      pending.push(entry);pendingBytes+=entry.size;size+=entry.size;count++;processed++;
      if(pendingBytes>=8*1024*1024)flush();
    }
    onProgress(processed,total);
  }
  if(!cancelled()&&(count||!partNo))yield finish(split?null:fonts,true);
}

export function parseImages(text) {
  let obj;
  try { obj = JSON.parse(text); } catch { throw new Error('이미지 파일을 읽을 수 없습니다 (JSON 형식이 아님)'); }
  return validateImages(obj);
}
export function validateImages(obj) {
  if (!obj || obj.format !== IMAGES_FORMAT) throw new Error('이 앱의 이미지 백업 파일이 아닙니다 (설정의 "이미지만 내보내기"로 만든 파일이 필요해요)');
  if (!obj.data || typeof obj.data.portraits !== 'object' || !obj.data.portraits) throw new Error('이미지 파일 내용이 손상되었습니다');
  return obj;
}
// 같은 칸은 더 늦게 저장된 쪽을 남긴다(merge). 형식이 이상한 이미지는 건너뛴다.
export async function importImages(storage, obj) {
  const sum = { added: 0, updated: 0, kept: 0, invalid: 0 };
  for (const [key, v] of Object.entries(obj.data.portraits)) {
    if ((!/^[a-z0-9:-]{2,80}$/.test(key) && !isStoredArtKey(key)) || !v || !isSafePortrait(v.dataUrl)) { sum.invalid++; continue; }
    const cur = await storage.get('portraits', key);
    if (!cur) { await storage.put('portraits', key, v); sum.added++; }
    else if ((v.updatedAt || '') > (cur.updatedAt || '')) { await storage.put('portraits', key, v); sum.updated++; }
    else sum.kept++;
  }
  if (obj.data.fonts) sum.fonts = await importFonts(storage, obj.data.fonts);
  return sum;
}


// Read a legacy image JSON one property at a time. No file.text() or
// aggregate JSON.parse(), even for files above the engine's string limit.
// First pass validates the entire syntax and format before any storage writes.
async function scanImageBackup(file,{onImage=async()=>{},onFonts=async()=>{},onProgress=()=>{}}={}){
 const reader=file.stream().getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
 let buf='',pos=0,ended=false,bytes=0,count=0,format=null,schema=null,hasData=false,hasPortraits=false;
 const bad=()=>new Error('이미지 백업 JSON이 손상되었거나 끝까지 다운로드되지 않았어요.');
 async function fill(){
  while(pos>=buf.length&&!ended){
   const {done,value}=await reader.read();
   if(done){ended=true;buf=decoder.decode();pos=0;break;}
   bytes+=value.byteLength;buf=decoder.decode(value,{stream:true});pos=0;onProgress(bytes,file.size,count);
  }
  return pos<buf.length;
 }
 async function peek(){return await fill()?buf[pos]:'';}
 async function ws(){
  while(await fill()){
   const m=/^[\x20\t\r\n]+/.exec(buf.slice(pos));
   if(!m)return;pos+=m[0].length;
  }
 }
 async function expect(ch){await ws();if(await peek()!==ch)throw bad();pos++;}
 // A bounded raw JSON value. Skip long image strings with a regex, retaining
 // escape state and bracket depth across decoder chunks.
 async function raw(){
  await ws();const first=await peek();if(!first)throw bad();
  let depth=0,inString=false,escaped=false,parts=[],len=0,started=false;
  const add=t=>{if(!t)return;len+=t.length;if(len>64*1024*1024)throw new Error('백업 안의 개별 항목이 64MiB보다 커요. 분할 파일을 이용하세요.');parts.push(t);};
  while(await fill()){
   let start=pos;
   while(pos<buf.length){
    if(inString){
     if(escaped){pos++;escaped=false;continue;}
     const re=/["\\]/g;re.lastIndex=pos;const m=re.exec(buf);
     if(!m){pos=buf.length;break;}
     pos=m.index+1;
     if(m[0]==='\\'){escaped=true;continue;}
     inString=false;
     if(depth===0&&first==='"'){add(buf.slice(start,pos));return JSON.parse(parts.join(''));}
     continue;
    }
    const ch=buf[pos];
    if(ch==='"'){inString=true;started=true;pos++;continue;}
    if(ch==='{'||ch==='['){depth++;started=true;pos++;continue;}
    if(ch==='}'||ch===']'){
     if(depth===0)break;
     depth--;pos++;
     if(depth===0){add(buf.slice(start,pos));return JSON.parse(parts.join(''));}
     continue;
    }
    if(depth===0&&(ch===','||/\s/.test(ch)))break;
    started=true;pos++;
   }
   add(buf.slice(start,pos));
   if(pos<buf.length)break;
  }
  if(!started||inString||depth!==0||!len)throw bad();
  return JSON.parse(parts.join(''));
 }
 async function object(each){
  await expect('{');await ws();if(await peek()==='}'){pos++;return;}
  const seen=new Set();
  for(;;){
   await ws();if(await peek()!=='"')throw bad();
   const key=await raw();if(seen.has(key))throw new Error('백업에 중복된 항목 키가 있어요: '+key);seen.add(key);
   await expect(':');await each(key);await ws();const ch=await peek();pos++;
   if(ch==='}')return;if(ch!==',')throw bad();
  }
 }
 try{
  await object(async key=>{
   if(key==='format'){format=await raw();if(format!==IMAGES_FORMAT)throw new Error('대용량 가져오기는 이미지 백업 JSON(boardarchive-images)을 지원해요.');}
   else if(key==='schemaVersion'){schema=await raw();if(schema!==1)throw new Error('지원하지 않는 이미지 백업 버전이에요.');}
   else if(key==='data'){
    hasData=true;await object(async k=>{
     if(k==='portraits'){
      hasPortraits=true;await object(async id=>{const value=await raw();count++;await onImage(id,value);});
     }else if(k==='fonts'){await onFonts(await raw());}
     else await raw();
    });
   }else await raw();
  });
  await ws();if(await peek()!==''||format!==IMAGES_FORMAT||schema!==1||!hasData||!hasPortraits)throw bad();
  onProgress(file.size,file.size,count);
  return count;
 }catch(e){if(e instanceof SyntaxError)throw bad();throw e;}
 finally{try{await reader.cancel();}catch{}reader.releaseLock();}
}
export async function importLargeImageBackup(storage,file,{onProgress=()=>{}}={}){
 const report=(stage)=>(read,total,count)=>onProgress({stage,read,total,count});
 await scanImageBackup(file,{onProgress:report('validate')});
 const sum={added:0,updated:0,kept:0,invalid:0};
 try{
  await scanImageBackup(file,{onProgress:report('import'),
   onImage:async(key,value)=>{
    const result=await importImages(storage,{data:{portraits:{[key]:value}}});
    for(const k of ['added','updated','kept','invalid'])sum[k]+=result[k];
   },
   onFonts:async fonts=>{if(fonts)sum.fonts=await importFonts(storage,fonts);}
  });
 }catch(e){const err=new Error('이미지 저장 중 중단됐어요 (저장 '+(sum.added+sum.updated)+'개). 같은 파일을 다시 가져와도 중복되지 않아요. '+(e?.message||e));err.partialImages=sum.added+sum.updated;throw err;}
 return sum;
}

// ---- BGM 백업(음악 파일만) ----
export const BGM_FORMAT = 'boardarchive-bgm';
const BGM_KEY = /^bgm:[a-z0-9_-]{1,60}:(main|win|lose)$/;
const isSafeBgm = v => v && typeof v.dataUrl === 'string' && /^data:audio\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+$/.test(v.dataUrl) && v.dataUrl.length < BGM_MAX_BYTES * 1.4 + 200;
export async function exportBgm(storage) {
  const bgm = {};
  for (const { key, value } of await storage.all('settings')) if (BGM_KEY.test(key) && isSafeBgm(value)) bgm[key] = value;
  return { format: BGM_FORMAT, schemaVersion: 1, appVersion: APP_VERSION, exportedAt: new Date().toISOString(), data: { bgm } };
}
export function parseBgm(text) {
  let obj;
  try { obj = JSON.parse(text); } catch { throw new Error('BGM 파일을 읽을 수 없습니다 (JSON 형식이 아님)'); }
  if (!obj || obj.format !== BGM_FORMAT) throw new Error('이 앱의 BGM 백업 파일이 아닙니다 (설정의 "BGM 백업"으로 만든 파일이 필요해요)');
  if (!obj.data || typeof obj.data.bgm !== 'object' || !obj.data.bgm) throw new Error('BGM 파일 내용이 손상되었습니다');
  return obj;
}
// 같은 칸은 더 늦게 저장된 쪽을 남긴다.
export async function importBgm(storage, obj) {
  const sum = { added: 0, updated: 0, kept: 0, invalid: 0 };
  for (const [key, v] of Object.entries(obj.data.bgm)) {
    if (!BGM_KEY.test(key) || !isSafeBgm(v)) { sum.invalid++; continue; }
    const cur = await storage.get('settings', key);
    if (!cur) { await storage.put('settings', key, v); sum.added++; }
    else if ((v.updatedAt || '') > (cur.updatedAt || '')) { await storage.put('settings', key, v); sum.updated++; }
    else sum.kept++;
  }
  return sum;
}
