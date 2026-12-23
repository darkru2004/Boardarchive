// 자산 JSON 통합 형식(boardarchive-assets) — 그림·소리·원작 문구를 파일 하나로 옮긴다. 실행 코드는 절대 받지 않는다.
// 규칙: docs/AI-GAME-RULES.md 2장. 나누는 단위 = 게임별 자산 JSON 1개(gameId) + 공용 1개(gameId "all": 공용 소리 칸·캐릭터 초상화·UI 틀·폰트).
//
// {
//   format: "boardarchive-assets", schemaVersion: 1,
//   gameId: "<게임 id>" | "all",
//   assetVersion?: "<만든 사람이 붙이는 판 번호, 정보용>",
//   art?:    { "<그림 그룹 id>": [dataUrl | null, …] },              // 배열 순서 = 그림 번호 1, 2, 3… (null = 빈 칸). 게임 파일만.
//   sound?:  { "<소리 칸 id>": [dataUrl, …] | { gain?, files:[{ name?, dataUrl }] } },
//   text?:   { "<원작 문구 키>": "문구" },                              // 게임이 index.json text.keys 로 선언한 키만. 게임 파일만.
//   images?: { "<저장 키>": dataUrl | { dataUrl, …부가 정보 } },       // 게임 파일: "game:<id>"(타이틀)만 · 공용 파일: 캐릭터 초상화·UI 틀(skin:…)
//   fonts?:  { fonts:{…} }                                           // 공용 파일만(sdk/core/fonts.js exportFonts 형식)
// }
// 가져오기 원칙: 모르는 게임은 거절, 모르는 칸·그룹·키는 경고만 하고 건너뜀, 빠진 칸은 기본 그래픽·합성음 그대로(일부 설치 가능).
// 같은 칸은 새 파일 내용으로 바뀐다(설치). 파일에 없는 칸은 건드리지 않는다.
// 옛 형식 3종(boardarchive-images · boardarchive-sound-pack(JSON/zip) · boardarchive-bgm)도 importAssetFiles 하나로 계속 읽는다.
import { isSafePortrait, validateImages, importImages, importLargeImageBackup, parseBgm, importBgm, IMAGES_FORMAT, BGM_FORMAT, BACKUP_FORMAT } from './backup.js';
import { slotsFor, putSlotFiles, setSlotGain, listScope, importSoundFiles, migrateBgm, isBgmKind } from './sounds.js';
import { exportFonts, importFonts } from './fonts.js';
import { BGM_MIME } from './bgm.js';
import { isKitKey, parseKitKey, normalizeKitRecord } from './ui-kit.js';

export const ASSETS_FORMAT = 'boardarchive-assets';
export const ASSETS_SCHEMA = 1;
const SOUND_PACK_FORMAT = 'boardarchive-sound-pack';
const IMG_KEY = /^[a-z0-9:-]{2,80}$/;
const TEXT_MAX = 4000;
export const textKey = gameId => `txt:${gameId}`;

// games = games/index.json 의 games(숨김 포함), common = sdk/core/sounds.json
export function makeAssetCtx(games, common) {
  const map = new Map(games.map(g => [g.id, structuredClone(g)]));
  const listOf = sc => slotsFor(common, sc === 'all' ? null : map.get(sc));
  return {
    games: map, common, listOf,
    soundCtx: (defaultScope = 'all') => ({
      gameIds: [...map.keys()], defaultScope,
      slotsOf: sc => new Set(listOf(sc).slots.map(s => s.id)),
      kindOf: (sc, id) => (listOf(sc).slots.find(s => s.id === id) || {}).kind || 'sfx'
    })
  };
}

export function parseAssets(text) {
  let o;
  try { o = typeof text === 'string' ? JSON.parse(text) : text; } catch { throw new Error('자산 파일을 읽을 수 없어요 (JSON 형식이 아님)'); }
  if (!o || o.format !== ASSETS_FORMAT) throw new Error('자산 JSON이 아니에요');
  if (!Number.isInteger(o.schemaVersion) || o.schemaVersion < 1) throw new Error('자산 JSON 버전 정보가 없어요');
  if (o.schemaVersion > ASSETS_SCHEMA) throw new Error(`자산 JSON(v${o.schemaVersion})이 이 앱(v${ASSETS_SCHEMA})보다 새 버전이에요. 앱을 업데이트하세요.`);
  if (typeof o.gameId !== 'string' || !o.gameId) throw new Error('자산 JSON에 gameId가 없어요');
  return o;
}

// ---------- 데이터 주소 ↔ 바이트 ----------
function audioFromUrl(u) {
  const m = /^data:(audio\/[a-z0-9.+-]+)(;[^,]*)?;base64,([A-Za-z0-9+/=]+)$/i.exec(String(u || ''));
  if (!m) return null;
  const bin = atob(m[3]), data = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
  return { type: m[1].toLowerCase(), data };
}
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
const extFor = type => (Object.entries(BGM_MIME).find(([, m]) => m === type) || ['mp3'])[0];

// ---------- 옛 개인용 패키지(폭발 고양이 v0.8)에서 카드 그림만 꺼내기 ----------
// 패키지 안의 게임 코드는 실행하지 않는다. html 글자 속 EK_ART(그림 번호 → 데이터 주소)·EK_MAP(카드 id → 그림 번호) 두 표만 읽어
// 정식 게임(exploding-kittens)의 그림 그룹(card-<종류>, back)으로 옮긴다. 카드 id 'attack_02' → 그룹 card-attack의 2번.
export const EK_PACKAGE = 'boardarchive-ek-package-v1', UNO_PACKAGE = 'boardarchive-uno-package-v1';
export function ekPackageToAssets(o) {
  const html = o && typeof o.html === 'string' ? o.html : '';
  const m = /const EK_ART=(\{[^]*?\});const EK_MAP=(\{[^]*?\});/.exec(html);
  if (!m) throw new Error('폭발 고양이 패키지에서 카드 그림을 찾지 못했어요');
  let pics, map;
  try { pics = JSON.parse(m[1]); map = JSON.parse(m[2]); } catch { throw new Error('폭발 고양이 패키지의 그림 표를 읽을 수 없어요'); }
  const art = {};
  for (const [id, k] of Object.entries(map)) {
    const mm = /^([a-z_]+)_(\d{2})$/.exec(id), u = pics[k];
    if (!mm || typeof u !== 'string') continue;
    const g = 'card-' + mm[1].replace(/_/g, '-'); (art[g] ||= [])[+mm[2] - 1] = u;
  }
  if (typeof pics['50'] === 'string') art.back = [pics['50']];   // 패키지의 카드 뒷면
  for (const g of Object.keys(art)) art[g] = Array.from(art[g], u => u || null);
  return { format: ASSETS_FORMAT, schemaVersion: ASSETS_SCHEMA, gameId: 'exploding-kittens', assetVersion: 'ek-package-' + (o.version || '?'), art };
}

// ---------- 통합 형식 가져오기 ----------
export async function importAssets(storage, input, ctx) {
  const o = parseAssets(input), gid = o.gameId, isAll = gid === 'all', entry = isAll ? null : ctx.games.get(gid);
  if (!isAll && !entry) throw new Error(`모르는 게임이에요: ${gid}`);
  const sum = { gameId: gid, art: 0, images: 0, sound: 0, text: 0, fonts: null, warnings: [] }, warn = s => sum.warnings.push(s), now = new Date().toISOString();

  // 그림
  const groups = new Map(((entry && entry.art && entry.art.groups) || []).map(g => [g.id, g]));
  for (const [gr, list] of Object.entries(o.art || {})) {
    if (isAll) { warn(`공용 파일에는 게임 그림(${gr})을 넣을 수 없어요`); continue; }
    const g = groups.get(gr); if (!g) { warn(`그림 그룹 '${gr}'이 이 게임에 없어요`); continue; }
    if (!Array.isArray(list)) { warn(`그림 그룹 '${gr}' 형식이 이상해요`); continue; }
    for (const [i, u] of list.entries()) {
      if (u == null) continue;
      if (i >= g.max) { warn(`그림 그룹 '${gr}'은 ${g.max}장까지예요 (${i + 1}번째 건너뜀)`); continue; }
      if (!isSafePortrait(u)) { warn(`그림 '${gr}' ${i + 1}번이 이미지(png·jpg·webp)가 아니에요`); continue; }
      await storage.put('portraits', `art:${gid}:${gr}:${String(i + 1).padStart(2, '0')}`, { dataUrl: u, updatedAt: now }); sum.art++;
    }
  }
  // 그 밖의 그림(타이틀·초상화·UI 틀)
  for (const [k, v] of Object.entries(o.images || {})) {
    const rec = typeof v === 'string' ? { dataUrl: v } : v && typeof v === 'object' ? { ...v } : null;
    const okKey = IMG_KEY.test(k) && !k.startsWith('art:') && (isAll ? !k.startsWith('game:') : k === `game:${gid}`);
    if (!okKey) { warn(`그림 키 '${k}'는 이 파일에 넣을 수 없어요`); continue; }
    if (!rec || !isSafePortrait(rec.dataUrl)) { warn(`그림 '${k}'이 이미지(png·jpg·webp)가 아니에요`); continue; }
    if (isKitKey(k)) {
      const def = parseKitKey(k, new Set(ctx.games.keys()));
      const safe = def && normalizeKitRecord(rec, def.id);
      if (!isAll || !safe) { warn(`UI KIT 자산 '${k}'의 키 또는 이미지 형식이 잘못됐어요`); continue; }
      await storage.put('portraits', k, { ...safe, updatedAt: now }); sum.images++; continue;
    }
    await storage.put('portraits', k, { ...rec, updatedAt: now }); sum.images++;
  }
  // 소리
  const slots = ctx.listOf(gid).slots;
  for (const [id, v] of Object.entries(o.sound || {})) {
    const def = slots.find(s => s.id === id); if (!def) { warn(`소리 칸 '${id}'이 ${isAll ? '공용 목록' : '이 게임'}에 없어요`); continue; }
    const list = Array.isArray(v) ? v.map(u => ({ dataUrl: u })) : v && Array.isArray(v.files) ? v.files : null;
    if (!list || !list.length) { warn(`소리 칸 '${id}' 형식이 이상해요`); continue; }
    const files = [];
    for (const [i, f] of list.entries()) {
      const a = audioFromUrl(f && f.dataUrl); if (!a) { warn(`소리 '${id}' ${i + 1}번이 소리 파일이 아니에요`); continue; }
      const nm = (f && typeof f.name === 'string' && /\.[A-Za-z0-9]{2,5}$/.test(f.name)) ? f.name.split(/[\\/]/).pop() : `${id}-${String(i + 1).padStart(2, '0')}.${extFor(a.type)}`;
      files.push({ name: nm, size: a.data.length, type: a.type, data: a.data });
    }
    if (!files.length) continue;
    try {
      await putSlotFiles(storage, gid, id, isBgmKind(def.kind) ? files.slice(-1) : files, { kind: def.kind || 'sfx' });
      if (!Array.isArray(v) && v.gain && v.gain !== 1) await setSlotGain(storage, gid, id, v.gain);
      sum.sound++;
    } catch (e) { warn(`소리 칸 '${id}': ${e.message}`); }
  }
  // 원작 문구
  if (o.text && typeof o.text === 'object') {
    const keys = new Set(((entry && entry.text && entry.text.keys) || []).map(k => typeof k === 'string' ? k : k.id));
    const cur = (await storage.get('settings', textKey(gid))) || { strings: {} }, strings = { ...cur.strings };
    for (const [k, s] of Object.entries(o.text)) {
      if (isAll || !keys.has(k)) { warn(`원작 문구 키 '${k}'이 ${isAll ? '공용 파일에는 없어요' : '이 게임에 없어요'}`); continue; }
      if (typeof s !== 'string' || s.length > TEXT_MAX) { warn(`원작 문구 '${k}'이 글자가 아니거나 너무 길어요`); continue; }
      strings[k] = s; sum.text++;
    }
    if (sum.text) await storage.put('settings', textKey(gid), { strings, updatedAt: now });
  }
  // 폰트(공용만)
  if (o.fonts) { if (isAll) sum.fonts = await importFonts(storage, o.fonts.fonts ? o.fonts : { fonts: o.fonts }); else warn('폰트는 공용 파일에만 넣을 수 있어요'); }
  return sum;
}

// 게임이 쓰는 원작 문구: {키: 문구}. 없으면 {}.
export async function loadText(storage, gameId) { const r = await storage.get('settings', textKey(gameId)); return (r && r.strings) || {}; }
// ctx.text(키, 대체 문장) — 문구가 없으면 게임이 직접 쓴 요약을 그대로 쓴다
export const textFor = strings => (key, fallback = '') => (strings && typeof strings[key] === 'string' ? strings[key] : fallback);

// ---------- 내보내기 ----------
async function soundOut(storage, scope) {
  const out = {};
  for (const [slot, rec] of await listScope(storage, scope)) {
    const files = [];
    for (const f of rec.files) { const u8 = new Uint8Array(await f.blob.arrayBuffer()); files.push({ name: f.name, dataUrl: `data:${f.type || 'audio/mpeg'};base64,${b64(u8)}` }); }
    out[slot] = { gain: rec.gain || 1, files };
  }
  return out;
}
const imageOut = v => { const { updatedAt, ...rest } = v || {}; return Object.keys(rest).length === 1 ? rest.dataUrl : rest; };
const head = (gameId, assetVersion) => ({ format: ASSETS_FORMAT, schemaVersion: ASSETS_SCHEMA, gameId, assetVersion: assetVersion || new Date().toISOString().slice(0, 10), exportedAt: new Date().toISOString() });

export async function exportGameAssets(storage, gameId, ctx, { assetVersion } = {}) {
  const entry = ctx.games.get(gameId); if (!entry) throw new Error(`모르는 게임이에요: ${gameId}`);
  const art = {}, images = {}, pre = `art:${gameId}:`;
  for (const { key, value } of await storage.all('portraits')) {
    if (key === `game:${gameId}` && value && value.dataUrl) { images[key] = imageOut(value); continue; }
    if (!key.startsWith(pre) || !value || !value.dataUrl) continue;
    const m = /^([A-Za-z0-9-]{1,40}):(\d{2,3})$/.exec(key.slice(pre.length)); if (!m) continue;
    (art[m[1]] ||= [])[+m[2] - 1] = value.dataUrl;
  }
  for (const g of Object.keys(art)) art[g] = Array.from(art[g], x => x || null);
  const text = await loadText(storage, gameId);
  return { ...head(gameId, assetVersion), art, images, sound: await soundOut(storage, gameId), ...(Object.keys(text).length ? { text } : {}) };
}
export async function exportCommonAssets(storage, ctx, { assetVersion } = {}) {
  const images = {};
  for (const { key, value } of await storage.all('portraits')) if (!key.startsWith('art:') && !key.startsWith('game:') && value && value.dataUrl) images[key] = imageOut(value);
  const f = await exportFonts(storage);
  return { ...head('all', assetVersion), images, sound: await soundOut(storage, 'all'), ...(Object.keys(f.fonts || {}).length || Object.keys(f.prefs || {}).length ? { fonts: f } : {}) };
}

// ---------- 어떤 파일이든 하나의 입구 ----------
// files: Blob(+name) 목록. JSON은 형식을 보고 나누고, zip·소리 파일은 소리 칸 분류로 보낸다.
// → { items:[{name, kind}], failed:[{name, why}], warnings:[], portraits, sound, text, scopes:[바뀐 소리 범위] }
export async function importAssetFiles(storage, files, ctx, { defaultScope = 'all', onProgress=()=>{}, streamThreshold=32*1024*1024 } = {}) {
  const out = { items: [], failed: [], warnings: [], portraits: 0, sound: 0, text: 0, scopes: [] }, batch = [], scopes = new Set();
  for (const f of files) {
    const name = f.name || '파일';
    let headB = []; try { headB = new Uint8Array(await f.slice(0, 4).arrayBuffer()); } catch { /* 이름으로 판단 */ }
    const isZip = headB[0] === 0x50 && headB[1] === 0x4b;
    const isJson = !isZip && (headB[0] === 0x7b || /\.json$/i.test(name) || f.type === 'application/json');
    if (!isJson) { batch.push(f); out.items.push({ name, kind: 'sound-files' }); continue; }
    let largeImage=false;
    if(f.size>=streamThreshold){
      try{
        const prefix=await f.slice(0,65536).text();
        largeImage=/"format"\s*:\s*"boardarchive-images"/.test(prefix);
      }catch(e){out.failed.push({name,why:'파일 머리말을 읽지 못했어요: '+(e?.message||e)});continue;}
    }
    if(largeImage){
      try{
        const result=await importLargeImageBackup(storage,f,{onProgress:p=>onProgress({...p,name})});
        out.portraits+=result.added+result.updated;
        if(result.invalid)out.warnings.push(name+': 이미지 '+result.invalid+'개 건너뜀');
        out.items.push({name,kind:'images',kept:result.kept});
      }catch(e){out.portraits+=e.partialImages||0;out.failed.push({name,why:e.message||'대용량 파일을 읽지 못했어요'});}
      continue;
    }
    let raw;
    try { raw=await f.text(); } catch(e){out.failed.push({name,why:'파일을 읽지 못했어요: '+(e?.message||e)});continue;}
    let o;
    try { o=JSON.parse(raw); } catch { out.failed.push({ name, why: 'JSON 형식이 아니거나 파일이 손상됐어요' }); continue; }
    raw=null;
    const fmt = o && o.format;
    try {
      if (fmt === ASSETS_FORMAT) {
        const r = await importAssets(storage, o, ctx);
        out.portraits += r.art + r.images; out.sound += r.sound; out.text += r.text; out.warnings.push(...r.warnings.map(w => `${name}: ${w}`));
        if (r.sound) scopes.add(r.gameId);
        out.items.push({ name, kind: 'assets', gameId: r.gameId });
      } else if (fmt === IMAGES_FORMAT) {
        const r = await importImages(storage, validateImages(o));
        out.portraits += r.added + r.updated; if (r.invalid) out.warnings.push(`${name}: 이미지 ${r.invalid}개 건너뜀`);
        out.items.push({ name, kind: 'images', kept: r.kept });
      } else if (fmt === SOUND_PACK_FORMAT) {
        batch.push(f); out.items.push({ name, kind: 'sound-pack' });
      } else if (fmt === BGM_FORMAT) {
        const p = parseBgm(JSON.stringify(o)); await importBgm(storage, p);
        const n = await migrateBgm(storage); out.sound += n;
        for (const k of Object.keys(p.data.bgm)) { const m = /^bgm:([a-z0-9_-]+):/.exec(k); if (m) scopes.add(m[1]); }
        out.items.push({ name, kind: 'bgm' });
      } else if (o && o.schema === EK_PACKAGE) {
        const r = await importAssets(storage, ekPackageToAssets(o), ctx);
        out.portraits += r.art; out.warnings.push(...r.warnings.map(w => `${name}: ${w}`));
        out.items.push({ name, kind: 'assets', gameId: r.gameId });
      } else if (o && o.schema === UNO_PACKAGE) {
        out.failed.push({ name, why: '우노 패키지에는 그림이 없어요 — 정식 우노는 따로 넣을 것이 없어요' });
      } else if (fmt === BACKUP_FORMAT) {
        out.failed.push({ name, why: '전체 백업 파일이에요 — 데이터 탭의 "백업 가져오기"를 쓰세요' });
      } else out.failed.push({ name, why: '이 앱의 자산·이미지·소리 파일이 아니에요' });
    } catch (e) { out.failed.push({ name, why: e.message }); }
  }
  if (batch.length) {
    const r = await importSoundFiles(storage, batch, ctx.soundCtx(defaultScope));
    out.failed.push(...r.failed); out.sound += r.added.length; for (const a of r.added) scopes.add(a.scope);
  }
  out.scopes = [...scopes];
  return out;
}
