// 자산 JSON 통합(boardarchive-assets) 테스트.
// 1) 옛 형식 3종(이미지 JSON · 소리 팩 JSON/zip · 예전 BGM JSON)을 계속 읽는다 — tests/fixtures/legacy-* 는 고정 표본이라 고치지 않는다.
// 2) 영구 ID(게임·캐릭터·업적·소리 칸·그림 그룹·원작 문구 키)가 사라지거나 그림 장수가 줄면 실패한다.
// 3) 통합 형식: 내보내기 → 가져오기 왕복, 모르는 칸은 경고만, 위험한 데이터는 건너뜀, 일부만 있어도 됨.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, assert, eq, throws, report } from './harness.mjs';
import { createMemoryStorage } from '../sdk/core/storage.js';
import {isArtGroupId,requestedArtSlot} from '../sdk/core/art-slot.js';
import { parseImages, importImages, exportImageBackupParts, parseBgm, importBgm } from '../sdk/core/backup.js';
import { importSoundFiles, migrateBgm, getSlotRec, putSlotFiles, setSlotGain, sndKey } from '../sdk/core/sounds.js';
import { ASSETS_FORMAT, ASSETS_SCHEMA, makeAssetCtx, importAssetFiles, importAssets, parseAssets, exportGameAssets, exportCommonAssets, loadText, textFor } from '../sdk/core/assets.js';
import { currentIds, diffIds, readSnapshot } from '../tools/permanent-ids.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = p => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const GAMES = readJson('games/index.json').games, COMMON = readJson('sdk/core/sounds.json');
const fx = name => Object.assign(new Blob([readFileSync(join(ROOT, 'tests/fixtures', name))], { type: name.endsWith('.zip') ? 'application/zip' : 'application/json' }), { name });
const ctx = () => makeAssetCtx(GAMES, COMMON);
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const WAV = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAAABAQEBAQEBAQ==';
const blobOf = async rec => new Uint8Array(await rec.files[0].blob.arrayBuffer());

// ============ 1. 옛 형식 3종 ============
await test('옛 형식', '이미지 JSON(boardarchive-images): 예전 함수로 그대로 읽힘 — 초상화·타이틀·카드 그림·UI 틀 5개', async () => {
  const st = createMemoryStorage(), o = parseImages(await fx('legacy-images.json').text()), r = await importImages(st, o);
  eq(r.added, 5); for (const k of ['rapi', 'game:splendor', 'art:splendor:card-r:01', 'art:friday:haz:12', 'skin:panel']) assert(await st.get('portraits', k), k);
  eq((await st.get('portraits', 'skin:panel')).slice, 20, 'UI 틀 부가 정보 보존');
});
await test('옛 형식', '이미지 JSON: 통합 가져오기로도 같은 결과(형식 자동 판별)', async () => {
  const st = createMemoryStorage(), r = await importAssetFiles(st, [fx('legacy-images.json')], ctx());
  eq(r.items[0].kind, 'images'); eq(r.portraits, 5);
  for (const k of ['rapi', 'game:splendor', 'art:splendor:card-r:01', 'art:friday:haz:12', 'skin:panel']) assert(await st.get('portraits', k), k);
});
await test('옛 형식', '소리 팩 JSON(boardarchive-sound-pack): 공용 칸 변형 2개 + 음량 1.5 + 게임 전용 칸', async () => {
  const st = createMemoryStorage(), r = await importAssetFiles(st, [fx('legacy-sound-pack.json')], ctx());
  eq(r.items[0].kind, 'sound-pack'); eq(r.failed, []);
  const a = await getSlotRec(st, 'all', 'hit.heavy'); eq(a.files.length, 2); eq(a.gain, 1.5);
  eq((await blobOf(a))[44], 1, '첫 변형 내용');
  assert(await getSlotRec(st, 'regicide-inferno', 'ui.select'), '게임 전용 칸');
});
await test('옛 형식', '소리 팩 zip: 통합 가져오기 — 칸·변형·음량·게임 BGM 그대로', async () => {
  const st = createMemoryStorage(), r = await importAssetFiles(st, [fx('legacy-sound-pack.zip')], ctx());
  eq(r.items[0].kind, 'sound-files'); eq(r.failed, []);
  const a = await getSlotRec(st, 'all', 'card.draw'); eq(a.files.length, 2); eq(a.gain, 0.7);
  eq((await getSlotRec(st, 'regicide-inferno', 'bgm.mage')).files.length, 1);
});
await test('옛 형식', '소리 팩 zip: 예전 함수(importSoundFiles)로도 여전히 읽힘', async () => {
  const st = createMemoryStorage(), r = await importSoundFiles(st, [fx('legacy-sound-pack.zip')], ctx().soundCtx('all'));
  eq(r.failed, []); eq(r.added.length, 2);
});
await test('옛 형식', '예전 BGM JSON(boardarchive-bgm): 예전 함수 + 옮기기로 새 칸(snd:<범위>:bgm.<칸>)에 들어감', async () => {
  const st = createMemoryStorage(), o = parseBgm(await fx('legacy-bgm.json').text()); await importBgm(st, o); eq(await migrateBgm(st), 2);
  assert(await getSlotRec(st, 'all', 'bgm.main')); assert(await getSlotRec(st, 'splendor', 'bgm.win'));
});
await test('옛 형식', '예전 BGM JSON: 통합 가져오기 한 번이면 새 칸까지 옮겨짐 · 옛 칸은 남지 않음', async () => {
  const st = createMemoryStorage(), r = await importAssetFiles(st, [fx('legacy-bgm.json')], ctx());
  eq(r.items[0].kind, 'bgm'); eq(r.sound, 2);
  const m = await getSlotRec(st, 'all', 'bgm.main'); eq(m.files.length, 1); eq((await blobOf(m))[44], 4);
  assert(await getSlotRec(st, 'splendor', 'bgm.win')); eq(await st.get('settings', 'bgm:all:main'), undefined);
});
await test('옛 형식', '여러 형식을 한 번에 골라도 각각 알아서 처리', async () => {
  const st = createMemoryStorage(), r = await importAssetFiles(st, ['legacy-images.json', 'legacy-sound-pack.json', 'legacy-sound-pack.zip', 'legacy-bgm.json'].map(fx), ctx());
  eq(r.items.map(x => x.kind).sort(), ['bgm', 'images', 'sound-files', 'sound-pack']); eq(r.failed, []); eq(r.portraits, 5);
});
await test('옛 형식', '모르는 JSON·깨진 JSON은 이유와 함께 실패로 알려 주고 다른 파일은 계속', async () => {
  const st = createMemoryStorage();
  const bad = Object.assign(new Blob(['{"format":"boardarchive-backup"}']), { name: 'x.json' }), broken = Object.assign(new Blob(['{not json']), { name: 'y.json' });
  const r = await importAssetFiles(st, [bad, broken, fx('legacy-images.json')], ctx());
  eq(r.failed.length, 2); assert(/전체 백업/.test(r.failed[0].why), r.failed[0].why); eq(r.portraits, 5);
});

// ============ 2. 영구 ID ============
const SNAP = readSnapshot(), CUR = currentIds();
await test('영구 ID', '목록 파일(tests/fixtures/permanent-ids.json)이 있고 게임·캐릭터·업적·소리 칸·그림 그룹이 들어 있음', () => {
  assert(SNAP, '목록 파일 없음'); assert(SNAP.games.length >= 11 && SNAP.characters.length >= 12 && SNAP.achievements.length >= 60 && SNAP.sound.all.length >= 37, '목록이 비어 있음');
  assert(SNAP.art.splendor && SNAP.art.splendor['card-r'] === 18, '그림 그룹 장수');
});
await test('영구 ID', '예전 목록에 있던 id가 하나도 사라지지 않음 · 그림 그룹 장수가 줄지 않음', () => {
  const d = diffIds(SNAP, CUR); eq(d.missing, [], '사라진 id(이름을 바꾸지 말고 새로 추가하세요)'); eq(d.shrunk, [], '줄어든 그림 장수');
});
await test('영구 ID', '새로 생긴 id는 목록에 올라 있음 (node tools/permanent-ids.mjs --add)', () => { eq(diffIds(SNAP, CUR).added, []); });
await test('영구 ID', '검사기가 실제로 잡아냄: 칸 삭제 · 이름 변경 · 장수 감소 · 캐릭터 삭제', () => {
  const cur = structuredClone(CUR);
  cur.sound.all = cur.sound.all.filter(x => x !== 'hit.heavy'); cur.sound['regicide-inferno'] = cur.sound['regicide-inferno'].map(x => x === 'ui.select' ? 'ui.pick' : x);
  cur.art.splendor['card-r'] = 10; cur.characters = cur.characters.filter(x => x !== 'rapi'); delete cur.art.friday;
  const d = diffIds(SNAP, cur);
  for (const s of ['소리 칸(all): hit.heavy', '소리 칸(regicide-inferno): ui.select', '캐릭터: rapi', '그림 그룹(friday): haz']) assert(d.missing.includes(s), s + ' ' + JSON.stringify(d.missing.slice(0, 5)));
  assert(d.shrunk.some(x => x.includes('card-r 장수 18 → 10')), JSON.stringify(d.shrunk));
});
await test('영구 ID', '소리 칸 id·그림 그룹 id 형식이 저장 키 규칙에 맞음(자산 JSON 키로 쓸 수 있음)', () => {
  for (const [sc, ids] of Object.entries(CUR.sound)) for (const id of ids) assert(/^[a-z0-9._-]{1,80}$/.test(id), `${sc}:${id}`);
  for (const [g, gs] of Object.entries(CUR.art)) for (const id of Object.keys(gs)) assert(isArtGroupId(id), `${g}:${id}`);
});

// ============ 3. 통합 형식 ============
const gameFile = extra => ({ format: ASSETS_FORMAT, schemaVersion: ASSETS_SCHEMA, gameId: 'regicide-inferno', assetVersion: '1',
  art: { 'card-m': [PNG, null, PNG], back: [PNG] }, sound: { 'ui.select': { gain: 0.8, files: [{ name: 'a.wav', dataUrl: WAV }, { dataUrl: WAV }] }, 'bgm.mage': [WAV] }, ...extra });
await test('통합 형식', '게임 자산 JSON 가져오기: 그림(번호 유지, 빈 칸 건너뜀)·소리(변형·음량)·BGM', async () => {
  const st = createMemoryStorage(), r = await importAssets(st, gameFile(), ctx());
  eq(r.art, 3); eq(r.sound, 2); eq(r.warnings, []);
  assert(await st.get('portraits', 'art:regicide-inferno:card-m:01')); assert(!(await st.get('portraits', 'art:regicide-inferno:card-m:02')), '빈 칸');
  assert(await st.get('portraits', 'art:regicide-inferno:card-m:03')); assert(await st.get('portraits', 'art:regicide-inferno:back:01'));
  const s = await getSlotRec(st, 'regicide-inferno', 'ui.select'); eq(s.files.length, 2); eq(s.gain, 0.8); eq(s.files[0].name, 'a.wav'); eq(s.files[0].type, 'audio/wav');
  eq((await getSlotRec(st, 'regicide-inferno', 'bgm.mage')).files.length, 1);
});
await test('통합 형식', '모르는 게임·그룹·칸·문구 키, 장수 초과는 경고만 하고 나머지는 설치', async () => {
  const st = createMemoryStorage();
  const r = await importAssets(st, gameFile({ art: { 'card-m': [PNG], nope: [PNG], back: [PNG, PNG] }, sound: { 'ui.select': [WAV], 'no.such': [WAV] }, text: { 'card.x': '문구' } }), ctx());
  eq(r.art, 2); eq(r.sound, 1);
  for (const w of ['nope', 'no.such', 'card.x', 'back']) assert(r.warnings.some(x => x.includes(w)), w + ' ' + JSON.stringify(r.warnings));
  await throws(() => importAssets(st, { ...gameFile(), gameId: 'no-such-game' }, ctx()), /모르는 게임/);
});
await test('통합 형식', '실행 코드·이상한 데이터는 넣지 않음(html·svg·javascript 주소, 문구가 글자가 아님)', async () => {
  const st = createMemoryStorage(), c = ctx(); c.games.get('regicide-inferno').text = { keys: ['card.m.01'] };
  const r = await importAssets(st, gameFile({ art: { 'card-m': ['data:text/html;base64,PGI+', 'data:image/svg+xml;base64,PHN2Zz4=', 'javascript:alert(1)'] }, sound: { 'ui.select': ['data:text/html;base64,PGI+'] }, text: { 'card.m.01': { x: 1 } } }), c);
  eq(r.art, 0); eq(r.sound, 0); eq(r.text, 0); assert(r.warnings.length >= 5, JSON.stringify(r.warnings));
  eq((await st.all('portraits')).length, 0);
});
await test('통합 형식', '원작 문구: 선언된 키만 저장 · 다시 가져오면 합쳐짐 · 게임은 없으면 대체 문장', async () => {
  const st = createMemoryStorage(), c = ctx(); c.games.get('regicide-inferno').text = { keys: ['card.m.01', 'card.m.02'] };
  eq((await importAssets(st, gameFile({ art: {}, sound: {}, text: { 'card.m.01': '첫 문구' } }), c)).text, 1);
  eq((await importAssets(st, gameFile({ art: {}, sound: {}, text: { 'card.m.02': '둘째' } }), c)).text, 1);
  const t = await loadText(st, 'regicide-inferno'); eq(t, { 'card.m.01': '첫 문구', 'card.m.02': '둘째' });
  const fn = textFor(t); eq(fn('card.m.01', '요약'), '첫 문구'); eq(fn('card.m.09', '요약'), '요약');
  eq(await loadText(st, 'splendor'), {});
});
await test('통합 형식', '규격 버전이 더 새것이면 업데이트 안내 · 형식이 다르면 알려 줌', async () => {
  await throws(() => parseAssets(JSON.stringify({ ...gameFile(), schemaVersion: ASSETS_SCHEMA + 1 })), /새 버전/);
  await throws(() => parseAssets('{"format":"x"}'), /자산 JSON이 아니/); await throws(() => parseAssets('{'), /JSON/);
  eq(parseAssets(JSON.stringify(gameFile())).gameId, 'regicide-inferno');
});
await test('통합 형식', '게임 자산 내보내기 → 새 기기로 가져오기: 그림·타이틀·소리·음량·문구 그대로', async () => {
  const a = createMemoryStorage(), c = ctx(); c.games.get('regicide-inferno').text = { keys: ['card.m.01'] };
  await importAssets(a, gameFile({ text: { 'card.m.01': '문구' } }), c);
  await a.put('portraits', 'game:regicide-inferno', { dataUrl: PNG, updatedAt: 'x' });
  await a.put('portraits', 'art:splendor:card-r:01', { dataUrl: PNG, updatedAt: 'x' });   // 다른 게임 것은 안 들어가야 함
  const o = await exportGameAssets(a, 'regicide-inferno', c);
  eq(o.format, ASSETS_FORMAT); eq(o.gameId, 'regicide-inferno'); eq(o.art['card-m'].length, 3); eq(o.art['card-m'][1], null);
  assert(o.images['game:regicide-inferno'], '타이틀'); assert(!JSON.stringify(o).includes('splendor'), '다른 게임 섞임');
  const b = createMemoryStorage(), r = await importAssetFiles(b, [Object.assign(new Blob([JSON.stringify(o)]), { name: 'ri.json' })], c);
  eq(r.items[0].kind, 'assets'); eq(r.failed, []);
  eq((await b.all('portraits')).map(x => x.key).sort(), (await a.all('portraits')).map(x => x.key).filter(k => !k.includes('splendor')).sort());
  const s = await getSlotRec(b, 'regicide-inferno', 'ui.select'); eq(s.files.length, 2); eq(s.gain, 0.8);
  eq(await blobOf(s), await blobOf(await getSlotRec(a, 'regicide-inferno', 'ui.select')), '소리 내용 동일');
  eq(await loadText(b, 'regicide-inferno'), { 'card.m.01': '문구' });
});
await test('통합 형식', '공용 자산(gameId "all") 왕복: 공용 소리 칸·캐릭터 초상화·UI 틀, 게임 그림은 빠짐', async () => {
  const a = createMemoryStorage(), c = ctx(); await importAssetFiles(a, [fx('legacy-images.json'), fx('legacy-sound-pack.json')], c);
  const o = await exportCommonAssets(a, c);
  eq(o.gameId, 'all'); assert(o.sound['hit.heavy'] && o.sound['hit.heavy'].files.length === 2 && o.sound['hit.heavy'].gain === 1.5, '공용 소리');
  eq(Object.keys(o.images).sort(), ['rapi', 'skin:panel']); assert(!o.sound['ui.select'], '게임 전용 소리 섞임');
  const b = createMemoryStorage(), r = await importAssets(b, o, c);
  eq(r.warnings, []); eq((await getSlotRec(b, 'all', 'hit.heavy')).gain, 1.5); eq((await b.get('portraits', 'skin:panel')).slice, 20);
});
await test('통합 형식', '같은 칸을 다시 가져오면 새 것으로 바뀜(설치) · 안 들어 있는 칸은 그대로 둠', async () => {
  const st = createMemoryStorage(), c = ctx();
  await putSlotFiles(st, 'regicide-inferno', 'card.draw', [Object.assign(new Blob([new Uint8Array(9)], { type: 'audio/wav' }), { name: 'keep.wav' })]);
  await importAssets(st, gameFile(), c); await importAssets(st, gameFile({ sound: { 'ui.select': [WAV] } }), c);
  eq((await getSlotRec(st, 'regicide-inferno', 'ui.select')).files.length, 1, '새 것으로 대체');
  assert(await getSlotRec(st, 'regicide-inferno', 'card.draw'), '파일에 없는 칸은 유지');
});
await test('통합 형식', '그림 하나·소리 하나만 있는 작은 자산 JSON도 정상(일부 설치)', async () => {
  const st = createMemoryStorage(), r = await importAssets(st, { format: ASSETS_FORMAT, schemaVersion: 1, gameId: 'friday', art: { back: [PNG] } }, ctx());
  eq(r.art, 1); eq(r.sound, 0); eq(r.warnings, []);
});

// 옛 폭발 고양이 패키지(v0.8) → 정식 게임 그림 칸. 패키지 안 코드는 실행하지 않고 그림 표 두 개만 읽는다.
await test('옛 패키지', '폭발 고양이 패키지 JSON을 넣으면 카드 그림이 정식 게임 그림 칸(card-<종류>·back)으로 들어간다', async () => {
  const html = `<html><script>alert(1)</script><script id="assets">const EK_ART={"26":"${PNG}","84":"${PNG}","50":"${PNG}","140":"${PNG}"};const EK_MAP={"exploding_kitten_01":"26","attack_01":"84","taco_cat_01":"140","taco_cat_02":"140"};const EK_SAMPLES={}</script></html>`;
  const pkg = { schema: 'boardarchive-ek-package-v1', version: '0.8', gameId: 'exploding-kittens', html };
  const st = createMemoryStorage(), r = await importAssetFiles(st, [Object.assign(new Blob([JSON.stringify(pkg)]), { name: 'ek.json' })], ctx());
  eq(r.failed, []); eq(r.portraits, 5);
  for (const k of ['art:exploding-kittens:card-exploding-kitten:01', 'art:exploding-kittens:card-attack:01', 'art:exploding-kittens:card-taco-cat:02', 'art:exploding-kittens:back:01'])
    assert((await st.get('portraits', k)), k + ' 없음');
  const uno = { schema: 'boardarchive-uno-package-v1', version: '1.0', gameId: 'uno', html: '<html></html>' };
  const r2 = await importAssetFiles(createMemoryStorage(), [Object.assign(new Blob([JSON.stringify(uno)]), { name: 'uno.json' })], ctx());
  eq(r2.failed.length, 1); assert(/우노/.test(r2.failed[0].why));
});

await test('대용량 이미지 백업','단일/분할 파일이 기존 형식과 호환되고 모든 그림과 폰트 설정이 복원된다',async()=>{
  const st=createMemoryStorage();
  for(let i=0;i<25;i++)await st.put('portraits','art:uno:card:'+String(i).padStart(2,'0'),{dataUrl:PNG,updatedAt:'2026-01-01',slice:i});
  await st.put('settings','font:font01',{id:'font01',name:'Test',dataUrl:'data:font/woff2;base64,AAAA',updatedAt:'2026-01-01'});
  await st.put('settings','fontPrefs',{_all:{body:'font01'}});
  const readOnly={...st,all:async()=>{throw Error('must not load whole store');}};
  for(const split of [false,true]){
    const files=[];let last;
    for await(const p of exportImageBackupParts(readOnly,{split,partBytes:1024})){
      files.push(Object.assign(p.blob,{name:'part'+p.part+'.json'}));last=p;
      const o=parseImages(await p.blob.text());eq(o.format,'boardarchive-images');
    }
    assert(last.done);eq(last.processed,25);assert(split?files.length>1:files.length===1);
    const target=createMemoryStorage(),result=await importAssetFiles(target,files,ctx());
    eq(result.failed,[]);eq(result.portraits,25);
    eq(await target.all('portraits'),await st.all('portraits'));
    eq(await target.get('settings','fontPrefs'),await st.get('settings','fontPrefs'));
    eq(await target.get('settings','font:font01'),await st.get('settings','font:font01'));
  }
});

await test('대용량 가져오기','전체 파일 문자열 읽기 없이 백업 복원, 손상된 파일은 저장 전에 거절',async()=>{
 const st=createMemoryStorage(),rec={dataUrl:PNG,updatedAt:'2026-01-01',slice:7};
 const data={format:'boardarchive-images',schemaVersion:1,data:{portraits:{rapi:rec,'skin:panel':rec},fonts:{fonts:{font01:{id:'font01',dataUrl:'data:font/woff2;base64,AAAA'}},prefs:{_all:{body:'font01'}}}}};
 const blob=JSON.stringify(data);
 const make=t=>{const b=Object.assign(new Blob([t]),{name:'large.json'});b.text=()=>{throw Error('whole text forbidden');};b.stream=()=>{const bytes=new TextEncoder().encode(t);let at=0;return new ReadableStream({pull(c){if(at===bytes.length){c.close();return;}const end=Math.min(bytes.length,at+13);c.enqueue(bytes.slice(at,end));at=end;}});};return b;};
 const broken=await importAssetFiles(st,[make(blob.slice(0,-1))],ctx(),{streamThreshold:0});
 eq(broken.failed.length,1);eq((await st.keys('portraits')).length,0);
 const result=await importAssetFiles(st,[make(blob)],ctx(),{streamThreshold:0});
 eq(result.failed,[]);eq(result.portraits,2);eq(await st.get('portraits','rapi'),rec);eq(await st.get('settings','fontPrefs'),{_all:{body:'font01'}});
 const again=await importAssetFiles(st,[make(blob)],ctx(),{streamThreshold:0});eq(again.failed,[]);eq(again.portraits,0);
});
await test('우노 자산 ID','camelCase 그림 그룹의 기존 키 보존 및 게임/이미지 백업 왕복',async()=>{
  const st=createMemoryStorage(),gameId='uno-expansion',group='icon-wildStack3',key='art:'+gameId+':'+group+':01';
  const rec={dataUrl:PNG,updatedAt:'2026-12-01'};
  eq(requestedArtSlot({id:group,max:1},'ICON-WILDSTACK3-01.PNG'),1);
  eq(requestedArtSlot({id:group,max:1},'ICON-WILDSTACK3-02.PNG'),null);
  await st.put('portraits',key,rec);
  const pack=await exportGameAssets(st,gameId,ctx());
  eq(pack.art[group],[PNG]);
  const target=createMemoryStorage();
  eq((await importAssets(target,pack,ctx())).art,1);
  assert(await target.get('portraits',key));
  const target2=createMemoryStorage();
  for await(const p of exportImageBackupParts(st)){
    const file=Object.assign(p.blob,{name:'images.json'});
    eq((await importAssetFiles(target2,[file],ctx(),{streamThreshold:0})).failed,[]);
  }
  eq(await target2.get('portraits',key),rec);
  assert(!(await target2.get('portraits',key.toLowerCase())));
});
process.exit(report('자산 JSON 통합') ? 1 : 0);
