// 소리 체계 (3단계) — 사용자 소리 파일 재생 + 설정 화면.
// · 효과음·목소리: 파일을 한 번 풀어 두고(AudioBuffer) 재생. 한 칸에 파일이 여러 개면 번갈아(같은 것이 연달아 나오지 않게).
//   칸이 비면 칸에 적힌 합성음이 대신 난다(fx.js). 찾는 순서: 게임 전용 → 공용 → 합성음.
// · 목소리: 한 번에 하나, 나오는 동안 BGM이 줄어든다. 설정에서 따로 끌 수 있다. fx.say(id)는 끝나면 풀리는 Promise({line}=자막).
// · BGM은 src/bgm.js(스트리밍). 이 파일은 같은 칸 체계로 설정 화면과 소리 팩(zip)을 다룬다.
import { h, modal, toast } from './ui.js';
import { SoundHook, audioBus, fxPrefs, makeFx } from './fx.js';
import { bgmPrefs, duckBgm } from './bgm.js';
import { slotsFor, findSlot, listScope, listAll, putSlotFiles, delSlot, setSlotGain, importSoundFiles, exportPack, isBgmKind, migrateBgm, SND_MAX_FILES, createSoundScopeCache } from '../core/sounds.js';
import { importAssetFiles, makeAssetCtx } from '../core/assets.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const decodedScopes=createSoundScopeCache(3);
const S = { app: null, bufs: decodedScopes.entries, active: 0, playing:new Set(), voice: null, vg: null };
export const soundState = S;   // 자동 테스트용

// ---------- 시작 ----------
export function initSounds(app) {
  S.app = app; app.soundLists = { all: slotsFor(app.soundCatalog, null) };
  for (const g of app.allGames) app.soundLists[g.id] = slotsFor(app.soundCatalog, g);
}
const listOf = scope => (S.app?.soundLists?.[scope] || S.app?.soundLists?.all || {slots:[]});

// 범위의 소리 파일(효과음·목소리)을 풀어 둔다. 게임을 시작할 때 부르면 첫 소리부터 파일로 난다(끝나기 전에는 합성음).
export async function loadScope(app,scope){
 const bus=audioBus();if(!bus)return;
 return decodedScopes.load(scope,async valid=>{
  const list=listOf(scope),m=new Map();
  const recs=await listScope(app.storage,scope,slot=>{
   const def=list.slots.find(s=>s.id===slot);
   return !(def?isBgmKind(def.kind):slot.startsWith('bgm.'));
  });
  for(const [slot,rec] of recs){
   const def=list.slots.find(s=>s.id===slot);
   if((def&&isBgmKind(def.kind))||(!def&&/^bgm\\./.test(slot)))continue;
   const bufs=[],indices=[];
   for(const [i,f] of rec.files.entries()){if(!valid())return m;try{bufs.push(await bus.AC.decodeAudioData(await f.blob.arrayBuffer()));indices.push(i)}catch{}}
   if(bufs.length)m.set(slot,{bufs,indices,gain:rec.gain||1,last:-1});
  }
  return m;
 });
}
export const forget=scope=>decodedScopes.forget(scope);
export function clearSoundCache(){decodedScopes.clear();stopSfx();S.voice?.stop?.();}
const entryOf = (scope, id) => (scope && S.bufs.get(scope) && S.bufs.get(scope).get(id)) || (S.bufs.get('all') && S.bufs.get('all').get(id)) || null;
const pickIdx = e => { const n=e.bufs.length;let i=0;if(n>1){i=Math.floor(Math.random()*(n-1));if(e.last>=0&&i>=e.last)i++;else if(e.last<0)i=Math.floor(Math.random()*n);}e.last=i;return i; };

// ---------- 재생 ----------
function stopSfx(owner){for(const p of [...S.playing])if(owner===undefined||p.owner===owner)p.stop();}
function playSfx(e, pitch, owner, gain=1) {
  const bus = audioBus(); if (!bus) return false;
  if (S.active >= 12) return true;   // 너무 많이 겹치면 새 소리는 건너뜀
  if (bus.AC.state === 'suspended') bus.AC.resume().catch(()=>{});
  const src = bus.AC.createBufferSource(), g = bus.AC.createGain();
  src.buffer = e.bufs[pickIdx(e)]; src.playbackRate.value = Math.min(2, Math.max(0.5, pitch ?? rnd(0.97, 1.03)));
  g.gain.value = e.gain * rnd(0.92, 1) * Math.max(0,Math.min(1,Number.isFinite(gain)?gain:1)); src.connect(g); g.connect(bus.master); S.active++;
  let ended=false;
  const entry={owner,stop:()=>{try{src.stop()}catch{}end()}};
  const end=()=>{if(ended)return;ended=true;S.playing.delete(entry);S.active=Math.max(0,S.active-1);src.onended=null;try{src.disconnect();g.disconnect()}catch{}};
  S.playing.add(entry);src.onended=end;
  try{src.start(bus.AC.currentTime+0.005);return true}catch{end();return false}
}
const lineOf = (def, i) => (Array.isArray(def.line) ? (def.line[i] ?? def.line[0]) : def.line) || null;
function say(scope, id, { force = false, onLine = null, owner = undefined } = {}) {
  if (Array.isArray(id)) {   // 후보 여러 개: 파일이 들어 있는 첫 칸, 없으면 첫 칸(대사 자막용)
    const L = listOf(scope), defs = id.map(x => findSlot(L, x)).filter(Boolean);
    id = ((defs.find(d => entryOf(scope, d.id)) || defs[0]) || {}).id; if (!id) return Promise.resolve({ line: null, played: false });
  }
  const def = findSlot(listOf(scope), id); if (!def||def.kind!=='voice') return Promise.resolve({ line: null, played: false });
  const e = entryOf(scope, def.id), idx = e ? pickIdx(e) : Math.floor(Math.random() * [].concat(def.line || []).length || 0), line = lineOf(def, e?.indices?.[idx]??idx);
  if (onLine) { try { onLine(line, !!e && (force || fxPrefs.voice)); } catch { /* 자막 콜백 실패는 무시 */ } }   // 재생 시작 때 자막을 띄울 수 있게
  if (!e || (!force && !fxPrefs.voice)) return Promise.resolve({ line, played: false });
  const bus = audioBus(); if (!bus) return Promise.resolve({ line, played: false });
  if (bus.AC.state === 'suspended') bus.AC.resume().catch(()=>{});
  if (S.voice) S.voice.stop();
  if (!S.vg || S.vg.context !== bus.AC) { S.vg = bus.AC.createGain(); S.vg.connect(bus.comp); }
  S.vg.gain.value = fxPrefs.voiceVol;
  const src = bus.AC.createBufferSource(), g = bus.AC.createGain(); src.buffer = e.bufs[idx] || e.bufs[0]; g.gain.value = e.gain; src.connect(g); g.connect(S.vg);
  return new Promise(res => {
    let done=false,timer=null;duckBgm(true);
    const fin=(played=true)=>{if(done)return;done=true;clearTimeout(timer);duckBgm(false);if(S.voice?.src===src)S.voice=null;try{src.disconnect();g.disconnect()}catch{}res({line,played})};
    src.onended=()=>fin();S.voice={src,scope,owner,stop:()=>{try{src.stop()}catch{}fin()}};
    timer=setTimeout(()=>fin(),src.buffer.duration*1000+600);
    try{src.start(bus.AC.currentTime+0.005)}catch{fin(false)}
  });
}
SoundHook.play = (game, name, pitch, owner, gain=1) => {
  const def = findSlot(listOf(game), name); if (!def || isBgmKind(def.kind)) return null;
  if (def.kind === 'voice') { if (!fxPrefs.voice) return 'mute'; say(game, def.id,{owner}).catch(()=>{}); return entryOf(game, def.id) ? true : 'mute'; }
  const e = entryOf(game, def.id);
  if (e && playSfx(e, pitch, owner, gain)) return true;
  return def.synth ? { synth: def.synth, pitch: def.pitch } : null;   // 파일이 없으면 칸에 적힌 합성음
};
SoundHook.say = (game, id, opts) => say(game, id, opts || {});
SoundHook.stopVoice=(game,owner)=>{if(S.voice&&(owner!==undefined?S.voice.owner===owner:game&&S.voice.scope===game))S.voice.stop()};
SoundHook.stopSfx=stopSfx;
SoundHook.voiceChanged = () => { if (S.vg) S.vg.gain.value = fxPrefs.voiceVol;if(!fxPrefs.voice)S.voice?.stop(); };

// ---------- 설정 화면 ----------
// 파일 고르기 칸에 종류 거르기(accept)를 걸지 않는다: 안드로이드는 .json·.zip·소리 파일을 '알 수 없는 파일'로 적어 두는 경우가 많아
// 거르면 회색으로 막히거나 아예 안 보인다(58MB 자산 JSON이 안 보이던 문제). 고른 뒤 내용으로 형식을 판단한다.
const ACCEPT = '';
const mkCtx = (app, defaultScope = 'all') => ({
  gameIds: app.allGames.map(g => g.id), defaultScope,
  slotsOf: sc => new Set(listOf(sc).slots.map(s => s.id)),
  kindOf: (sc, id) => (listOf(sc).slots.find(s => s.id === id) || {}).kind || 'sfx'
});
const toUrl = blob => URL.createObjectURL(blob);
async function runImport(app, files, defaultScope, then) {
  const r = await importSoundFiles(app.storage, files, mkCtx(app, defaultScope));
  for (const sc of new Set(r.added.map(a => a.scope))) { forget(sc); loadScope(app, sc).catch(() => {}); }
  const n = r.added.reduce((a, x) => a + x.n, 0);
  toast(`${r.added.length}칸에 파일 ${n}개를 넣었어요${r.failed.length ? ` · 못 넣은 것 ${r.failed.length}개` : ''}`);
  if (r.failed.length) {
    const m = modal(h('div', { class: 'artm', id: 'soundFailed' }, h('h3', { style: 'margin:0 0 6px' }, '칸을 찾지 못한 파일'),
      h('div', { class: 'muted', style: 'margin-bottom:8px' }, '파일 이름이 칸 id와 같아야 해요. 예: hit.heavy-01.mp3 (게임 전용은 게임id.칸id-01.mp3)'),
      ...r.failed.slice(0, 40).map(f => h('div', { style: 'font-size:12px;padding:2px 0' }, h('b', {}, f.name), ' — ', f.why)),
      h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { class: 'btn go grow', onclick: () => m.close() }, '닫기'))));
  }
  if (then) then(r); return r;
}

export function openSoundManager(app, scope, title) {
  let m, prev = null; const open = new Set(), list = listOf(scope);
  const stopPrev = () => { if (prev) { prev.a.pause(); URL.revokeObjectURL(prev.u); prev = null; } };
  const body = h('div', { class: 'artm', id: 'soundManager', 'data-scope': scope });
  const reload = () => { forget(scope); return loadScope(app, scope).catch(() => {}); };
  const redraw = async () => {
    const own = await listScope(app.storage, scope), inh = scope === 'all' ? new Map() : await listScope(app.storage, 'all');
    const filled = def => own.has(def.id) || (!def.own && inh.has(def.id));
    const total = list.slots.length, got = list.slots.filter(filled).length;
    const bulk = h('input', { type: 'file', multiple: true, style: 'display:none', id: 'soundBulk', onchange: async e => { const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; stopPrev(); try { await runImport(app, fs, scope); } catch (err) { toast(err.message); } redraw(); } });
    const groups = list.groups.map(g => {
      const slots = list.slots.filter(s => s.group === g.id);
      const rows = slots.map(def => {
        const rec = own.get(def.id), via = !rec && scope !== 'all' ? inh.get(def.id) : null, shown = rec || via, bgm = isBgmKind(def.kind);
        const inp = h('input', { type: 'file', multiple: !bgm, style: 'display:none', onchange: async e => {
          const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; stopPrev();
          try { await putSlotFiles(app.storage, scope, def.id, fs, { append: !bgm, kind: def.kind }); await reload(); toast('저장했어요'); } catch (err) { toast(err.message); }
          redraw();
        } });
        const names = shown ? shown.files.map(f => f.name).join(', ') : '';
        const hint = def.variants ? ` · 권장 ${def.variants}개` : '';
        const line = def.line ? h('div', { style: 'font-size:12px;margin:2px 0;opacity:.9' }, '“', [].concat(def.line).join('” / “'), '”') : null;
        return h('div', { class: 'artg snd-slot', 'data-s': def.id, 'data-n': shown ? shown.files.length : 0 },
          h('div', { class: 'row', style: 'align-items:center;gap:6px' }, h('b', { class: 'grow' }, (def.pri ? '★ ' : '') + def.label), h('small', { class: 'muted' }, def.id),
            h('button', { class: 'btn small', onclick: () => inp.click() }, rec ? (bgm ? '바꾸기' : '더 넣기') : '넣기'), inp),
          h('div', { class: 'muted', style: 'font-size:11px;margin:3px 0' }, def.desc + hint), line,
          h('div', { class: 'muted', style: 'font-size:11px;margin:3px 0' }, shown ? `${via ? '공용 사용 중 · ' : ''}${shown.files.length}개 · ${names.length > 70 ? names.slice(0, 70) + '…' : names}` : (def.synth ? '비어 있음 (합성음이 대신 나요)' : '비어 있음 (소리 없음)')),
          h('div', { class: 'row', style: 'gap:6px;align-items:center' },
            h('button', { class: 'btn small', onclick: ev => preview(def, shown, ev.currentTarget) }, '▶ 듣기'),
            rec ? h('button', { class: 'btn small', onclick: async () => { stopPrev(); await delSlot(app.storage, scope, def.id); await reload(); redraw(); } }, '지우기') : null,
            rec && !bgm ? h('span', { class: 'row', style: 'gap:4px;align-items:center;flex:1' }, h('small', {}, '음량'), h('input', { type: 'range', min: 20, max: 200, value: Math.round((rec.gain || 1) * 100), style: 'flex:1;min-width:60px', onchange: async e => { await setSlotGain(app.storage, scope, def.id, e.target.value / 100); await reload(); } })) : null));
      });
      const gg = slots.filter(filled).length;
      const d = h('details', { 'data-g': g.id, ...(open.has(g.id) ? { open: true } : {}), ontoggle: ev => { if (ev.target.open) open.add(g.id); else open.delete(g.id); } },
        h('summary', { style: 'cursor:pointer;padding:6px 0;font-weight:bold' }, `${g.label} · ${gg}/${slots.length}`), ...rows);
      return d;
    });
    body.replaceChildren(
      h('h3', { style: 'margin:0 0 4px' }, title),
      h('div', { class: 'muted', style: 'margin-bottom:6px' }, scope === 'all' ? '모든 게임에 쓰이는 소리예요. 게임마다 따로 넣으면 그 게임은 그것을 먼저 써요.' : '이 게임의 소리예요. 비어 있는 칸은 공용 소리, 그것도 없으면 합성음을 써요.'),
      h('div', { class: 'row wrap', style: 'gap:8px;align-items:center;margin-bottom:8px' }, h('b', { id: 'soundSummary' }, `채운 칸 ${got}/${total}`),
        h('button', { class: 'btn small go', id: 'soundBulkBtn', onclick: () => bulk.click() }, '여러 파일 한 번에 올리기'), bulk),
      h('div', { class: 'muted', style: 'font-size:11px;margin-bottom:6px' }, scope === 'all' ? '파일 이름이 칸 id와 같으면 알아서 분류돼요. 예: hit.heavy-01.mp3 (변형은 -01, -02). 소리 팩(zip)도 올릴 수 있어요.' : `파일 이름이 칸 id와 같으면 알아서 분류돼요. 예: atk.mage-01.mp3 또는 ${scope}.atk.mage-01.mp3. 소리 팩(zip)도 올릴 수 있어요.`),
      ...groups,
      h('div', { class: 'muted', style: 'font-size:11px;margin-top:6px' }, `mp3·ogg·wav·m4a. 효과음·목소리는 파일당 3MB, BGM은 12MB까지. 칸마다 변형 ${SND_MAX_FILES}개까지. 이 기기에만 저장돼요 — 옮길 때는 데이터 탭의 소리 팩을 쓰세요.`),
      h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { class: 'btn go grow', onclick: () => m.close() }, '닫기')));
  };
  async function preview(def, shown, btn) {
    if (prev && prev.id === def.id) { stopPrev(); btn.textContent = '▶ 듣기'; return; }
    stopPrev();
    if (isBgmKind(def.kind)) {
      if (!shown) return toast('비어 있어요');
      const u = toUrl(shown.files[0].blob), a = new Audio(u); a.volume = bgmPrefs.vol; a.loop = def.kind === 'loop'; a.play().catch(() => toast('재생하지 못했어요'));
      prev = { a, u, id: def.id }; btn.textContent = '■ 멈춤'; return;
    }
    if (!S.bufs.has(scope)) await loadScope(app, scope).catch(() => {});
    if (def.kind === 'voice') { const r = await say(scope, def.id, { force: true }); if (!r.played) toast(r.line ? `파일이 없어요 · 대사: ${r.line}` : '비어 있어요'); return; }
    makeFx({ game: scope === 'all' ? null : scope }).sfx(def.id);
  }
  m = modal(body, { onClose: () => { stopPrev(); app.render(); } });
  loadScope(app, scope).catch(() => {});
  redraw(); return m;
}

function downloadBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

// 설정 > 일반: 소리 카드
// Settings use a single compact snapshot; never retain audio blobs in UI summaries.
export async function soundAssetSummary(app){
  const all=await listAll(app.storage),byScope=new Map();
  let files=0,bytes=0;
  for(const x of all){
    if(!byScope.has(x.scope))byScope.set(x.scope,new Set());
    byScope.get(x.scope).add(x.slot);
    files+=x.rec.files.length;
    bytes+=x.rec.files.reduce((n,f)=>n+(Number.isFinite(f.size)?f.size:0),0);
  }
  return {byScope,slots:all.length,files,bytes};
}
export function soundAssetLabel(app,scope,summary){
  if(!summary)return '음원 현황 확인 불가';
  const slots=app.soundLists?.[scope]?.slots||[],installed=summary.byScope.get(scope)||new Set();
  const own=slots.filter(x=>x.own);
  const n=slots.filter(x=>installed.has(x.id)).length;
  if(scope==='all')return '공용 칸 '+n+'/'+slots.length;
  return own.length?'전용 칸 '+own.filter(x=>installed.has(x.id)).length+'/'+own.length+' · 전체 저장 '+n+'칸':'게임별 저장 '+n+'칸';
}
export function soundCard(app, games, plainName, assetsPanel=null, summary=null) {
  const tog = (id, label, get, set) => h('button', { class: 'btn small' + (get() ? ' on' : ''), id, onclick: ev => { const on = !get(); set(on); ev.currentTarget.classList.toggle('on', on); ev.currentTarget.lastChild.textContent = on ? '켜짐' : '꺼짐'; } }, label + ' ', h('small', {}, get() ? '켜짐' : '꺼짐'));
  const slider = (id, val, on) => h('input', { type: 'range', id, min: 0, max: 100, value: Math.round(val * 100), style: 'flex:1;min-width:100px', oninput: e => on(e.target.value / 100) });
  const rows = (assetsPanel?[]:games).map(g => h('div', { class: 'row', 'data-bg': g.id, style: 'gap:6px;align-items:center;padding:5px 0;border-bottom:1px dashed #00000020' },
    h('div', { class: 'grow' }, plainName(g.name), h('small', { class: 'muted snd-count', style: 'margin-left:6px' }, '')),
    h('button', { class: 'btn small', onclick: () => openSoundManager(app, g.id, `${plainName(g.name)} · 소리`) }, '이 게임 소리')));
  if(!assetsPanel)listAll(app.storage).then(all => {
    for (const r of rows) {
      const gid = r.dataset.bg, own = new Set(all.filter(x => x.scope === gid).map(x => x.slot)), list = listOf(gid);
      const n = list.slots.filter(s => own.has(s.id)).length, own2 = list.slots.filter(s => s.own).length;
      r.querySelector('.snd-count').textContent = own2 ? `전용 칸 ${list.slots.filter(s => s.own && own.has(s.id)).length}/${own2}` : (n ? `${n}칸` : '');
    }
  }).catch(() => {});
  const manager=h('div',{class:'paper',id:'soundManagerCard'},h('h3',{},'게임별 자산 및 공용 음원'),
    h('div', { class: 'row wrap', style: 'gap:6px;margin-top:8px' }, h('button', { class: 'btn small go', id: 'soundAll', onclick: () => openSoundManager(app, 'all', '공용 소리 (모든 게임)') }, '공용 소리 넣기')),
    h('p',{class:'muted',id:'commonSoundStatus'},soundAssetLabel(app,'all',summary)),
    assetsPanel?null:h('details',{style:'margin-top:8px'},h('summary',{},'게임별 음원 관리 · '+games.length+'종'),...rows),
    h('div', { class: 'muted', style: 'margin-top:6px' }, '효과음·BGM·목소리 파일을 넣을 수 있어요. 칸이 비어 있으면 합성음이 나거나 조용해요. 효과음 음량은 위 연출 조절판에 있어요. 폰으로 옮길 때는 데이터 관리의 소리 팩을 쓰세요.'));
  if(assetsPanel)assetsPanel.append(manager);
  return h('div', { class: 'paper', id: 'soundCard', style: '--r:-.3deg' },
    h('div', { class: 'row wrap', style: 'gap:8px;align-items:center' },
      tog('bgmOn', 'BGM', () => bgmPrefs.on, on => bgmPrefs.setOn(on)), h('small', {}, '음량'), slider('bgmVol', bgmPrefs.vol, v => bgmPrefs.setVol(v))),
    h('div', { class: 'row wrap', style: 'gap:8px;align-items:center;margin-top:8px' },
      tog('voiceOn', '목소리', () => fxPrefs.voice, on => fxPrefs.set('ba_voice', on)), h('small', {}, '음량'), slider('voiceVol', fxPrefs.voiceVol, v => fxPrefs.setVal('ba_voicevol', Math.round(v * 100)))),
    assetsPanel?null:manager);

}

// 자산 가져오기 하나의 입구: 자산 JSON(boardarchive-assets) · 예전 이미지 JSON · 소리 팩(zip/JSON) · 예전 BGM JSON · 소리 파일. 형식은 알아서 판별.
export const assetCtx = app => makeAssetCtx(app.allGames, app.soundCatalog);
export async function runAssetImport(app, files, defaultScope = 'all') {
  const r = await importAssetFiles(app.storage, files, assetCtx(app), { defaultScope });
  for (const sc of r.scopes) { forget(sc); loadScope(app, sc).catch(() => {}); }
  if (r.portraits) await app.loadPortraits();
  const done = [r.portraits && `그림 ${r.portraits}개`, r.sound && `소리 ${r.sound}칸`, r.text && `문구 ${r.text}개`].filter(Boolean);
  toast(`${done.length ? done.join(' · ') + '을 넣었어요' : '새로 넣은 것이 없어요'}${r.failed.length ? ` · 못 넣은 것 ${r.failed.length}개` : ''}${r.warnings.length ? ` · 건너뜀 ${r.warnings.length}` : ''}`);
  if (r.failed.length || r.warnings.length) {
    const m = modal(h('div', { class: 'artm', id: 'soundFailed' }, h('h3', { style: 'margin:0 0 6px' }, '가져오지 못한 것'),
      h('div', { class: 'muted', style: 'margin-bottom:8px' }, '소리 파일은 이름이 칸 id와 같아야 해요. 예: hit.heavy-01.mp3 (게임 전용은 게임id.칸id-01.mp3). 나머지는 그대로 들어갔어요.'),
      ...r.failed.slice(0, 40).map(f => h('div', { style: 'font-size:12px;padding:2px 0' }, h('b', {}, f.name), ' — ', f.why)),
      ...r.warnings.slice(0, 40).map(w => h('div', { class: 'muted', style: 'font-size:12px;padding:2px 0' }, w)),
      h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { class: 'btn go grow', onclick: () => m.close() }, '닫기'))));
  }
  return r;
}

// 설정 > 데이터: 소리 팩(zip) 내보내기·가져오기 (+ 예전 BGM 백업 가져오기)
export async function soundPackCard(app,summary=undefined) {
  if(summary===undefined)summary=await soundAssetSummary(app).catch(()=>null);
  const {slots,files,bytes}=summary||{slots:0,files:0,bytes:0};
  const pin = h('input', { type: 'file', multiple: true, style: 'display:none', id: 'packFile', onchange: async e => {
    const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
    try { await runAssetImport(app, fs, 'all'); app.render(); } catch (err) { toast(err.message); }
  } });
  const old = h('input', { type: 'file', style: 'display:none', id: 'bgmFile', onchange: async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { await runAssetImport(app, [f], 'all'); app.render(); } catch (err) { toast(err.message); }
  } });
  return h('div', { class: 'paper taped', id: 'soundPackCard', style: '--r:-.4deg' },
    h('h3', {}, '③ 소리 팩', h('small', { style: 'margin-left:8px' }, 'zip')),
    h('div', { class: 'muted', style: 'margin-bottom:10px' }, (summary?`저장된 소리 ${slots}칸 · 파일 ${files}개 · 약 ${(bytes / 1048576).toFixed(1)}MB. `:'음원 현황 확인 불가. ')+'소리 파일만 zip으로 묶어요. 파일 이름으로 자동 분류합니다.'),
    h('div', { class: 'row wrap' },
      h('button', { class: 'btn go', id: 'btnExportPack', disabled: summary!==null&&!slots, onclick: async ev => {
        const b = ev.currentTarget; b.disabled = true;
        try { const p = await exportPack(app.storage), d = new Date(), z = n => String(n).padStart(2, '0'); downloadBlob(p.blob, `boardarchive-sounds-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.zip`); toast(`소리 ${p.count}칸(파일 ${p.files}개)을 묶었어요`); } catch (err) { toast(err.message); }
        b.disabled = false;
      } }, '소리 팩 내보내기', h('small', {}, 'EXPORT')),
      h('button', { class: 'btn', id: 'btnImportPack', onclick: () => pin.click() }, '소리 팩·파일 가져오기', h('small', {}, 'IMPORT'))),
    h('div', { class: 'muted', style: 'margin-top:8px' }, '가져오면 같은 칸은 새 파일로 바뀌어요. zip 말고 소리 파일 여러 개를 한꺼번에 골라도 돼요.'),
    h('div', { class: 'row', style: 'margin-top:6px' }, h('button', { class: 'btn small', onclick: () => old.click() }, '예전 BGM 백업(.json) 가져오기')), pin, old);
}
