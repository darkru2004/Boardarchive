import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test as runTest, assert, eq, throws, report } from './harness.mjs';
import {parseCoreSlice,coreCase,shardOwns} from '../tools/sdk-native-plan.mjs';
const slice=parseCoreSlice(process.env.BA_CORE_SLICE);
let ntOrdinal=0;
const test=(group,name,fn)=>coreCase(group,name,group==='노땡스'?ntOrdinal++:0,slice)?runTest(group,name,fn):Promise.resolve();
import { makeRng } from '../sdk/core/rng.js';
import { SCHEMA, validateCharacter, validateRecord, normTraits } from '../sdk/core/schema.js';
import { parseCharacters, makeLookup, traitsFor, activeOnly, linesFor, pairLinesFor } from '../sdk/core/characters.js';
import { drawSeats, rivalSeatsFor } from '../sdk/core/seating.js';
import { buildRecord, saveRecord, listRecords } from '../sdk/core/records.js';
import { filterByDifficulty, overall, gameStats, characterStats, botStats, coopStats, computeAchievements } from '../platform/core/stats.js';
import { createMemoryStorage, ensureDataSchema, saveCampaign, loadCampaign } from '../sdk/core/storage.js';
import { listFonts, saveFont, deleteFont, loadPrefs, savePref, exportFonts, importFonts, isSafeFont } from '../sdk/core/fonts.js';
import { exportBackup, importBackup, migrateBackup, parseBackup, exportImages, parseImages, importImages } from '../sdk/core/backup.js';
import { simulate, contractCheck, buildPlayers, runBotGame } from '../sdk/core/runner.js';
import stopTest from './fixtures/stop-test.js';
import nothanks from '../games/nothanks/nothanks.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = p => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const charsJson = readJson('sdk/data/characters.json');
const { characters: REAL, errors: realErrs } = parseCharacters(charsJson);
const STD = REAL.filter(c => !(c.tags || []).includes('쉬움'));   // 봇 행동·쏠림 검사용: 일부러 약한 '쉬움' 캐릭터(짱구·치이카와 3인·윤서)는 뺀다
const achDefs = readJson('platform/data/achievements.json').achievements;
const gamesIndex = readJson('games/index.json');

function synth(n) {
  return Array.from({ length: n }, (_, i) => ({
    id: `t-${String.fromCharCode(97 + i)}`, name: `테스트${i}`, status: 'active', color: '#336699', initial: 'T',
    traits: { skill: 1 + (i * 3) % 10, aggression: (i * 2) % 11, risk: (i * 5) % 11, patience: (i * 7) % 11, bluff: 5, targetMode: ['none', 'leader', 'human', 'random', 'rival'][i % 5] },
    relations: [], lines: {}, gameTweaks: {}
  }));
}
const mkResult = ranks => ({ ranking: ranks.map((r, seat) => ({ seat, rank: r, score: 10 - r })), summary: 's' });
function rec(game, seats, ranks, at, gv = '0.1.0') {
  return buildRecord({ game: { id: game, version: gv }, seats, result: mkResult(ranks), at: new Date(at) });
}
const SEATS = [{ seat: 0, human: true, characterId: null }, { seat: 1, human: false, characterId: 'rapi' }, { seat: 2, human: false, characterId: 'edel' }];

// ============ 캐릭터 데이터 ============
await test('캐릭터 데이터', 'characters.json이 오류 없이 읽히고 영구 명단 54명(활동 50명, 퇴역 4명)을 유지한다', () => { eq(realErrs, []); eq(REAL.map(c => c.id), ["rapi","edel","yuno","yukiteru","scarlet","frieren","fern","stark","levi","eren","mikasa","erwin","shinchan","chiikawa","hachiware","usagi","yunseo","hitori","ryo","kita","akechi","char","ragnar","lucina","claude","dimitri","armin","hange","asuka","anis","dorothy","oguri","tamamo","teio","sima-yi","cao-cao","yumeko","oikawa","walter","saul","ichiban","mary","midari","kirari","ryota","mario","doraemon","conan","ash","spider-man","kazama","nene","anya","damian"]); eq(activeOnly(REAL).length, 50); eq(REAL.filter(c => c.status === 'retired').map(c => c.id), ['mario', 'doraemon', 'ash', 'spider-man']); });
await test('캐릭터 데이터', '쉬움 캐릭터 5명: 실력 1~3 · 윤서만 무작위(random) — 윤서는 게임의 봇 두뇌 대신 합법 수 중 아무거나 고르고, 다른 캐릭터는 그대로', () => {
  const L = makeLookup(REAL); const easy = ['shinchan', 'chiikawa', 'hachiware', 'usagi', 'yunseo'];
  for (const id of easy) { const t = L(id).traits; assert(t.skill <= 3, `${id} 실력 ${t.skill}`); eq(!!t.random, id === 'yunseo', id); }
  assert(REAL.every(c => c.id === 'yunseo' || !c.traits.random), '윤서 외에 무작위 캐릭터가 있음');
  const rng = makeRng(5); const seats = [{ seat: 0, human: false, characterId: 'yunseo' }, { seat: 1, human: false, characterId: 'rapi' }, { seat: 2, human: true, characterId: null }];
  const pl = buildPlayers(seats, REAL, 'nothanks'); const seen = new Set(); let reasons = { random: 0, other: 0 };
  for (let g = 0; g < 60; g++) { const r = runBotGame(nothanks, pl, rng); eq(r.illegal, 0); }
  for (let k = 0; k < 200; k++) { const s = nothanks.newGame({ players: seats, rng }); s.turn = 0; s.pot = rng.int(6); const ch = nothanks.botChoose(s, pl[0].traits, rng, { seat: 0, rivalSeats: [] }); seen.add(ch.move); reasons.random += ch.reason === 'random'; const o = nothanks.botChoose(s, pl[1].traits, rng, { seat: 1, rivalSeats: [] }); reasons.other += o.reason === 'random'; }
  eq(reasons.random, 200, '윤서는 항상 무작위'); eq(reasons.other, 0, '라피는 무작위가 아님'); assert(seen.size >= 2, '윤서가 한 가지 수만 고름');
  const counts = {}; for (let g = 0; g < 300; g++) for (const s of drawSeats({ characters: REAL, count: 4, rng, difficulty: 'easy', gameId: 'splendor' })) if (!s.human) counts[s.characterId] = (counts[s.characterId] || 0) + 1;
  const easyShare = easy.reduce((a, id) => a + (counts[id] || 0), 0) / Object.values(counts).reduce((a, b) => a + b, 0);
  // 퇴역 캐릭터를 제외한 활성 명단 하위 1/3에서 균등 추첨.
  const expectedEasyShare = easy.length / Math.max(easy.length, Math.ceil(activeOnly(REAL).length / 3), 3);
  assert(Math.abs(easyShare - expectedEasyShare) <= 0.08, `쉬움 캐릭터 비율 ${(easyShare * 100).toFixed(0)}% (기대 ${(expectedEasyShare * 100).toFixed(0)}%)`);
});
await test('캐릭터 데이터', '지정한 성향 수치가 그대로 들어 있다 (라피 8/4/2/9/2, 에델 9/8/6/5/7, 유노 6/9/9/3/5)', () => {
  const t = id => REAL.find(c => c.id === id).traits;
  eq([t('rapi').skill, t('rapi').aggression, t('rapi').risk, t('rapi').patience, t('rapi').bluff, t('rapi').targetMode], [8, 4, 2, 9, 2, 'none']);
  eq([t('edel').skill, t('edel').aggression, t('edel').risk, t('edel').patience, t('edel').bluff, t('edel').targetMode], [9, 8, 6, 5, 7, 'leader']);
  eq([t('yuno').skill, t('yuno').aggression, t('yuno').risk, t('yuno').patience, t('yuno').bluff, t('yuno').targetMode], [6, 9, 9, 3, 5, 'human']);
});
await test('캐릭터 데이터', '54명 기본 실력이 등록된 1~10 분포를 유지한다', () => {
  const counts = Array.from({ length: 10 }, (_, i) => REAL.filter(c => c.traits.skill === i + 1).length);
  eq(counts, [1, 2, 9, 2, 5, 5, 6, 10, 9, 5]);
});
await test('캐릭터 데이터', '모든 캐릭터에 대사집 7종(시작·칭찬·실수·추월·견제·승리·패배)이 있다', () => {
  for (const c of REAL) for (const k of ['start', 'good', 'bad', 'overtaken', 'block', 'win', 'lose']) assert(c.lines[k] && c.lines[k].length >= 1, `${c.id}.${k} 없음`);
});
await test('캐릭터 데이터', '잘못된 카드는 건너뛰고 오류로 보고하며 앱은 죽지 않는다', () => {
  const r = parseCharacters({ characters: [{ ...REAL[0] }, { id: 'Bad Id', name: 'x', color: '#fff', initial: 'x', traits: {} }, { ...REAL[0] }] });
  eq(r.characters.length, 1); assert(r.errors.length >= 2, '오류 보고 필요');
});
await test('캐릭터 데이터', '범위 밖/누락 성향은 보정되어 게임 모듈에 안전한 값만 전달된다', () => {
  const t = normTraits({ skill: 99, aggression: -3, targetMode: '엉뚱' });
  eq([t.skill, t.aggression, t.risk, t.targetMode], [10, 0, 5, 'none']);
});
await test('캐릭터 데이터', '게임별 보정(gameTweaks)이 해당 게임에만 적용된다', () => {
  const c = { ...REAL[0], gameTweaks: { 'stop-test': { traits: { risk: 9 } } } };
  eq(traitsFor(c, 'stop-test').risk, 9); eq(traitsFor(c, 'other').risk, 2);
});
await test('캐릭터 데이터', '명단에 없는 id도 "(알 수 없음)" 카드로 안전하게 표시된다', () => {
  const l = makeLookup(REAL); assert(l('rapi').name === '라피'); assert(l('ghost').unknown === true && l('ghost').name.includes('ghost'));
});

// ============ 좌석 ============
await test('좌석 랜덤', '3·4인 좌석: 사람 1명, 봇 중복 없음, 인원 정확', () => {
  const rng = makeRng(5);
  for (const n of [3, 4]) for (let i = 0; i < 200; i++) {
    const s = drawSeats({ characters: REAL, count: n, rng });
    eq(s.length, n); eq(s.filter(x => x.human).length, 1);
    const ids = s.filter(x => !x.human).map(x => x.characterId); eq(new Set(ids).size, n - 1);
  }
});
await test('좌석 랜덤', '사람 자리가 모든 위치에 골고루 나온다 (고정 아님)', () => {
  const rng = makeRng(9); const hit = [0, 0, 0, 0];
  for (let i = 0; i < 800; i++) hit[drawSeats({ characters: REAL, count: 4, rng }).find(x => x.human).seat]++;
  assert(hit.every(h => h > 120), '편중: ' + hit);
});
await test('좌석 랜덤', '퇴역 캐릭터는 뽑히지 않고, 캐릭터가 모자라면 명확한 오류', async () => {
  const chars = [...REAL.slice(0, 2), { ...REAL[2], status: 'retired' }];
  const rng = makeRng(1);
  for (let i = 0; i < 100; i++) assert(!drawSeats({ characters: chars, count: 3, rng }).some(s => s.characterId === 'yuno'));
  await throws(() => drawSeats({ characters: chars, count: 4, rng }), /캐릭터가 부족/);
});
await test('좌석 랜덤', '고정(pinned) 캐릭터는 반드시 앉는다', () => {
  const rng = makeRng(2);
  for (let i = 0; i < 100; i++) assert(drawSeats({ characters: REAL, count: 3, rng, pinned: ['yuno'] }).some(s => s.characterId === 'yuno'));
});
await test('자리 뽑기', '난이도: 쉬움은 실력 하위, 어려움은 상위, 보통은 중간 구간에서만 앉는다 (봇 수준은 그대로)', () => {
  const rng = makeRng(31), sk = id => traitsFor(REAL.find(c => c.id === id), 'nothanks').skill;
  const ranked = activeOnly(REAL).sort((a, b) => traitsFor(a, 'nothanks').skill - traitsFor(b, 'nothanks').skill);
  const avg = d => { let t = 0, n = 0; for (let i = 0; i < 300; i++) for (const s of drawSeats({ characters: REAL, count: 4, rng, difficulty: d, gameId: 'nothanks' })) if (!s.human) { t += sk(s.characterId); n++; } return t / n; };
  const e = avg('easy'), m = avg('normal'), h = avg('hard'), r = avg('random');
  assert(e < m && m < h, `쉬움 ${e.toFixed(1)} < 보통 ${m.toFixed(1)} < 어려움 ${h.toFixed(1)}`);
  assert(e < r && r < h, '무작위는 그 사이');
  const cut = traitsFor(ranked[Math.max(6, Math.ceil(ranked.length / 3)) - 1], 'nothanks').skill;   // 동점은 구간 경계를 넘나들 수 있어 실력 값으로 비교
  for (let i = 0; i < 100; i++) assert(drawSeats({ characters: REAL, count: 7, rng, difficulty: 'easy', gameId: 'nothanks' }).every(s => s.human || sk(s.characterId) <= cut), '쉬움 7인이 하위 구간을 벗어남');
  for (const d of ['easy', 'normal', 'hard']) assert(drawSeats({ characters: REAL, count: 7, rng, difficulty: d, gameId: 'nothanks' }).length === 7);
});

await test('좌석 랜덤', '라이벌 상성: 같은 판에 라이벌이 앉았을 때만 라이벌 좌석이 계산된다', () => {
  const edel = REAL.find(c => c.id === 'edel');
  eq(rivalSeatsFor(edel, [{ seat: 0, human: true }, { seat: 1, characterId: 'yuno' }, { seat: 2, characterId: 'rapi' }]), [1]);
  eq(rivalSeatsFor(edel, [{ seat: 0, human: true }, { seat: 1, characterId: 'rapi' }]), []);
});

// ============ 기록·통계·업적 ============
await test('기록·통계', '기록 한 줄이 형식 검사를 통과하고, 사람이 없거나 2명이면 거부된다', async () => {
  const r = rec('stop-test', SEATS, [1, 2, 3], '2026-01-01T00:00:00Z'); eq(validateRecord(r), []);
  assert(validateRecord({ ...r, players: r.players.map(p => ({ ...p, human: false, characterId: p.characterId || 'rapi' })) }).length > 0);
  assert(validateRecord({ ...r, players: [] }).length > 0);   // 솔로(사람 1명) 기록은 허용, 빈 기록은 거부
});
await test('기록·통계', '전적·승률·캐릭터별 상대 전적이 기록에서 정확히 계산된다', () => {
  const R = [
    rec('stop-test', SEATS, [1, 2, 3], '2026-01-01T00:00:00Z'),   // 내가 1등
    rec('stop-test', SEATS, [3, 1, 2], '2026-01-02T00:00:00Z'),   // 라피 1등, 에델 2등, 나 3등
    rec('stop-test', SEATS, [2, 2, 1], '2026-01-03T00:00:00Z'),   // 에델 1등, 나=라피 동순위
    rec('other-game', SEATS, [1, 3, 2], '2026-01-04T00:00:00Z')
  ];
  { const o = overall(R); eq({ played: o.played, wins: o.wins, winRate: o.winRate }, { played: 4, wins: 2, winRate: 0.5 }); }
  const g = gameStats(R); eq(g['stop-test'].played, 3); eq(g['stop-test'].wins, 1); eq(g['other-game'].wins, 1);
  const c = characterStats(R);
  eq([c.rapi.met, c.rapi.myWins, c.rapi.myLosses, c.rapi.ties, c.rapi.theirWins], [4, 2, 1, 1, 1]);
  eq([c.edel.myWins, c.edel.myLosses, c.edel.ties, c.edel.theirWins], [2, 2, 0, 1]);
  eq(characterStats(R, { gameId: 'other-game' }).rapi.met, 1);
});
await test('기록·통계', '업적: 첫 승리·3연승·캐릭터 격파·전원 집합이 달성 시점과 함께 계산된다', () => {
  const R = [
    rec('stop-test', SEATS, [2, 1, 3], '2026-01-01T00:00:00Z'),
    rec('stop-test', SEATS, [1, 2, 3], '2026-01-02T00:00:00Z'),
    rec('stop-test', SEATS, [1, 2, 3], '2026-01-03T00:00:00Z'),
    rec('stop-test', SEATS, [1, 2, 3], '2026-01-04T00:00:00Z')
  ];
  const a = Object.fromEntries(computeAchievements(R, achDefs, { activeIds: ['rapi', 'edel'] }).map(x => [x.id, x]));
  eq(a['first-game'].at, '2026-01-01T00:00:00.000Z'); eq(a['first-win'].at, '2026-01-02T00:00:00.000Z');
  eq(a['win-streak-3'].at, '2026-01-04T00:00:00.000Z'); eq(a['beat-rapi'].at, '2026-01-02T00:00:00.000Z');
  assert(a['meet-all'].unlocked, '전원 집합(2명 기준) 달성'); assert(!a['beat-yuno'].unlocked && !a['ten-games'].unlocked);
  eq(a['ten-games'].progress, 4);
});
await test('기록·통계', '캐릭터 전적: 앉은 모든 판 기준 승률·평균 순위와 게임별 세부 (내가 이겨도 캐릭터 전적은 따로)', () => {
  const R = [
    rec('stop-test', SEATS, [1, 2, 3], '2026-01-01T00:00:00Z'),    // 나 1, 라피 2, 에델 3
    rec('stop-test', SEATS, [3, 1, 2], '2026-01-02T00:00:00Z'),    // 라피 1
    rec('other-game', SEATS, [2, 1, 3], '2026-01-03T00:00:00Z')    // 라피 1
  ];
  const b = botStats(R);
  eq([b.rapi.played, b.rapi.wins, +b.rapi.avgRank.toFixed(2)], [3, 2, 1.33]); eq(b.rapi.byGame['stop-test'].wins, 1); eq(b.rapi.byGame['other-game'].winRate, 1);
  eq(b.edel.wins, 0); eq(botStats(R, { gameId: 'other-game' }).rapi.played, 1);
});
await test('기록·통계', '업적(확장): 게임별 연승·어려움 승리·꼴찌 연속·서로 다른 캐릭터 격파·플레이 날짜가 계산된다', () => {
  const R = [
    { ...rec('g1', SEATS, [1, 2, 3], '2026-01-01T03:00:00Z'), difficulty: 'hard' },
    { ...rec('g1', SEATS, [1, 3, 2], '2026-01-01T04:00:00Z'), difficulty: 'easy' },
    rec('g2', SEATS, [3, 1, 2], '2026-01-05T04:00:00Z'),
    rec('g2', SEATS, [3, 1, 2], '2026-01-06T04:00:00Z'),
    rec('g2', SEATS, [3, 2, 1], '2026-01-07T04:00:00Z')
  ];
  const defs = [
    { id: 'a', name: 'a', desc: 'a', type: 'win_streak', gameId: 'g1', n: 2 }, { id: 'b', name: 'b', desc: 'b', type: 'wins_difficulty', difficulty: 'hard', n: 1 },
    { id: 'c', name: 'c', desc: 'c', type: 'wins_difficulty', difficulty: 'easy', n: 2 }, { id: 'd', name: 'd', desc: 'd', type: 'last_streak', n: 3 },
    { id: 'e', name: 'e', desc: 'e', type: 'beat_distinct', all: true }, { id: 'f', name: 'f', desc: 'f', type: 'play_days', n: 3 },
    { id: 'g', name: 'g', desc: 'g', type: 'wins_distinct_games', all: true }, { id: 'h', name: 'h', desc: 'h', type: 'day_games', n: 2 }
  ];
  const a = Object.fromEntries(computeAchievements(R, defs, { activeIds: ['rapi', 'edel'], gameIds: ['g1', 'g2'] }).map(x => [x.id, x]));
  assert(a.a.unlocked && a.b.unlocked && !a.c.unlocked, '연승/난이도'); eq(a.c.progress, 1);
  assert(a.d.unlocked, '꼴찌 3연속'); eq(a.d.at, '2026-01-07T04:00:00.000Z');
  assert(a.e.unlocked && a.e.at === '2026-01-01T03:00:00.000Z', '라피·에델 모두 앞섬'); assert(a.f.unlocked, '날짜 3일');
  assert(!a.g.unlocked && a.g.progress === 1, '모든 게임 1등 (g2 미달성)'); assert(a.h.unlocked, '하루 2판');
  eq(a.a.group, '기타');
});
await test('기록·통계', '업적 정의(platform/data/achievements.json): id 중복 없음, 종류·필수 값이 올바르고 게임/캐릭터 id가 실제로 있다', () => {
  const ids = new Set(), types = new Set(['games_played', 'wins', 'win_streak', 'last_streak', 'wins_with_players', 'wins_difficulty', 'wins_distinct_games', 'beat_character', 'beat_distinct', 'games_tried', 'met_all_characters', 'play_days', 'day_games', 'coop_played', 'coop_wins', 'coop_streak', 'coop_wins_difficulty', 'coop_with_character', 'coop_distinct_mates', 'v2-complete', 'v2-success', 'v2-streak', 'v2-distinct', 'v2-char-count', 'v2-char-games', 'v2-bond', 'v2-rival', 'v2-partner', 'v2-game-mastery', 'v2-comeback', 'v2-hard-win', 'v2-no-hint']);
  const gids = [...gamesIndex.games, ...(gamesIndex.archivedGames || [])].map(g => g.id), cids = REAL.map(c => c.id);
  for (const d of achDefs) {
    assert(!ids.has(d.id), `id 중복 ${d.id}`); ids.add(d.id); assert(types.has(d.type), `${d.id}: 모르는 종류 ${d.type}`);
    assert(d.name && d.desc && d.group, `${d.id}: 이름/설명/묶음 누락`);
    if (d.gameId) assert(gids.includes(d.gameId), `${d.id}: 없는 게임 ${d.gameId}`);
    if (d.characterId) assert(cids.includes(d.characterId), `${d.id}: 없는 캐릭터 ${d.characterId}`);
    if (!['met_all_characters'].includes(d.type) && !d.all) assert(d.n > 0, `${d.id}: n 누락`);
  }
  assert(achDefs.length >= 30, '업적 30개 이상');
  const none = computeAchievements([], achDefs, { activeIds: cids, gameIds: gids }); assert(none.every(x => !x.unlocked && x.target > 0), '기록이 없으면 전부 미달성이고 목표치가 있다');
});
await test('협력 게임', '협력 기록은 경쟁 통계(승률·평균 순위·캐릭터 전적·업적)에 절대 섞이지 않고, 협력 통계만 따로 계산된다', () => {
  const coopRec = (won, at, game = 'regi', score = null, ids = ['rapi', 'edel']) => buildRecord({ game: { id: game, version: '1.0.0' }, at: new Date(at),
    seats: [{ seat: 0, human: true }, ...ids.map((c, i) => ({ seat: i + 1, human: false, characterId: c }))], result: { coop: { won, score }, summary: won ? '클리어' : '전멸' } });
  const C = [coopRec(true, '2026-02-01T00:00:00Z', 'regi', 12), coopRec(false, '2026-02-02T00:00:00Z', 'regi', 3), coopRec(true, '2026-02-03T00:00:00Z', 'regi', 15, ['rapi', 'yuno']), coopRec(true, '2026-02-04T00:00:00Z', 'regi', 9, ['rapi', 'yuno'])];
  for (const r of C) { eq(r.mode, 'coop'); eq(validateRecord(r), []); }
  eq([C[0].outcome, C[1].outcome], ['win', 'lose']);
  const mixed = [rec('stop-test', SEATS, [1, 2, 3], '2026-01-01T00:00:00Z'), ...C];
  eq(overall(mixed).played, 1); eq(gameStats(mixed).regi, undefined); eq(Object.keys(characterStats(mixed)).sort(), ['edel', 'rapi']); eq(characterStats(mixed).rapi.met, 1); eq(botStats(mixed).rapi.played, 1);
  const cp = coopStats(mixed);
  eq([cp.total.played, cp.total.wins, cp.bestStreak], [4, 3, 2]); eq(cp.byGame.regi.best, 15); eq(+cp.byChar.rapi.clearRate.toFixed(2), 0.75); eq(cp.byChar.yuno.played, 2); eq(cp.byChar.edel.wins, 1);
  eq(cp.byPlayers[3].played, 4);
  const defs = [{ id: 'a', name: 'a', desc: 'a', type: 'coop_wins', n: 3 }, { id: 'b', name: 'b', desc: 'b', type: 'coop_streak', n: 2 }, { id: 'c', name: 'c', desc: 'c', type: 'coop_distinct_mates', n: 3 }, { id: 'd', name: 'd', desc: 'd', type: 'first-win-x' }, { id: 'e', name: 'e', desc: 'e', type: 'wins', n: 1 }, { id: 'f', name: 'f', desc: 'f', type: 'games_played', n: 2 }];
  const a = Object.fromEntries(computeAchievements(mixed, defs, { activeIds: [], gameIds: [] }).map(x => [x.id, x]));
  assert(a.a.unlocked && a.b.unlocked && a.c.unlocked, '협력 업적'); assert(a.e.unlocked && !a.f.unlocked, '경쟁 업적은 협력 판을 세지 않는다'); eq(a.f.progress, 1);
  const bad = { ...C[0], outcome: undefined }; assert(validateRecord(bad).length > 0, 'outcome 없는 협력 기록은 거부');
});
await test('협력 게임', '자동 대전: 협력 결과(result.coop)는 클리어율로 보고되고 승률 쏠림·자리 편향 경고를 만들지 않는다', () => {
  const coopMod = { ...stopTest, meta: { ...stopTest.meta, id: 'coop-x' }, result(st) { const r = stopTest.result(st); return { ...r, coop: { won: r.ranking.some(x => x.rank === 1 && x.score >= 60), score: 1 } }; } };
  const r = simulate(coopMod, REAL, { games: 300, count: 4, seed: 5 });
  eq([r.errors, r.ok], [0, 300]); assert(r.coop && r.coop.games === 300 && r.coop.clearRate >= 0 && r.coop.clearRate <= 1, '클리어율'); eq(r.warnings.filter(w => /쏠림|편향/.test(w)), []);
});
await test('기록·통계', '업적 정의에 모르는 종류가 있어도 앱이 죽지 않는다', () => {
  const r = computeAchievements([], [{ id: 'x', name: 'x', desc: 'x', type: '미래의업적' }]); assert(r[0].unknownType && !r[0].unlocked);
});

// ============ 저장·백업 ============
await test('저장·백업', '기록 저장 후 시간순으로 읽힌다', async () => {
  const st = createMemoryStorage();
  await saveRecord(st, rec('stop-test', SEATS, [1, 2, 3], '2026-01-02T00:00:00Z'));
  await saveRecord(st, rec('stop-test', SEATS, [2, 1, 3], '2026-01-01T00:00:00Z'));
  const l = await listRecords(st); eq(l.map(r => r.at.slice(0, 10)), ['2026-01-01', '2026-01-02']);
});
await test('저장·백업', '내보내기→빈 저장소로 가져오기하면 기록·초상화·캠페인·업적이 그대로 복원된다', async () => {
  const a = createMemoryStorage();
  await saveRecord(a, rec('stop-test', SEATS, [1, 2, 3], '2026-01-01T00:00:00Z'));
  await a.put('portraits', 'rapi', { dataUrl: 'data:image/jpeg;base64,AAAA', updatedAt: '2026-01-01T00:00:00Z' });
  await saveCampaign(a, { gameId: 'legacy-x', slot: 1, gameVersion: '1.0.0', saveSchema: 1, data: { chapter: 3, flags: ['a'] } });
  await a.put('settings', 'unlocked', { 'first-game': '2026-01-01T00:00:00.000Z' });
  const b = createMemoryStorage();
  const sum = await importBackup(b, JSON.parse(JSON.stringify(await exportBackup(a))));
  eq([sum.records.added, sum.portraits.added, sum.campaigns.added, sum.unlocked.added], [1, 1, 1, 1]);
  eq((await listRecords(b)).length, 1);
  eq((await b.get('portraits', 'rapi')).dataUrl, 'data:image/jpeg;base64,AAAA');
  eq((await loadCampaign(b, 'legacy-x', 1)).data, { chapter: 3, flags: ['a'] });
});
await test('저장·백업', '같은 백업을 두 번 가져와도 기록이 중복되지 않는다 (합치기)', async () => {
  const a = createMemoryStorage(); await saveRecord(a, rec('stop-test', SEATS, [1, 2, 3], '2026-01-01T00:00:00Z'));
  const bk = await exportBackup(a); const b = createMemoryStorage();
  await importBackup(b, bk); const s2 = await importBackup(b, bk);
  eq((await listRecords(b)).length, 1); eq([s2.records.added, s2.records.skipped], [0, 1]);
});
await test('저장·백업', '합치기는 기존 기록을 지우지 않고, 전체 교체는 백업 내용으로 바꾼다', async () => {
  const a = createMemoryStorage(); await saveRecord(a, rec('stop-test', SEATS, [1, 2, 3], '2026-01-01T00:00:00Z'));
  const bk = await exportBackup(a); const b = createMemoryStorage();
  await saveRecord(b, rec('stop-test', SEATS, [2, 1, 3], '2026-02-01T00:00:00Z'));
  await importBackup(b, bk, { mode: 'merge' }); eq((await listRecords(b)).length, 2);
  await importBackup(b, bk, { mode: 'replace' }); eq((await listRecords(b)).length, 1);
});
await test('저장·백업', '초상화·캠페인은 합칠 때 더 최근 것이 남는다', async () => {
  const a = createMemoryStorage(), b = createMemoryStorage();
  await a.put('portraits', 'rapi', { dataUrl: 'data:image/png;base64,NEW', updatedAt: '2026-05-01T00:00:00Z' });
  await b.put('portraits', 'rapi', { dataUrl: 'data:image/png;base64,OLD', updatedAt: '2026-01-01T00:00:00Z' });
  await importBackup(b, await exportBackup(a)); eq((await b.get('portraits', 'rapi')).dataUrl, 'data:image/png;base64,NEW');
  const c = createMemoryStorage(); await c.put('portraits', 'rapi', { dataUrl: 'data:image/png;base64,MID', updatedAt: '2026-09-01T00:00:00Z' });
  const s = await importBackup(c, await exportBackup(a)); eq((await c.get('portraits', 'rapi')).dataUrl, 'data:image/png;base64,MID'); eq(s.portraits.kept, 1);
});
await test('저장·백업', '이상한 파일은 거부된다: JSON 아님 / 다른 앱 / 더 새 버전 / 내용 손상', async () => {
  await throws(() => parseBackup('이건 json이 아님'), /읽을 수 없/);
  await throws(() => parseBackup('{"format":"other"}'), /이 앱의 백업/);
  await throws(() => migrateBackup({ format: 'boardarchive-backup', schemaVersion: 99, data: {} }), /새 버전/);
  await throws(() => importBackup(createMemoryStorage(), { format: 'boardarchive-backup', schemaVersion: 1, data: {} }), /손상/);
});
await test('저장·백업', '손상된 기록·위험한 초상화 문자열은 건너뛰고 나머지는 가져온다', async () => {
  const a = createMemoryStorage(); await saveRecord(a, rec('stop-test', SEATS, [1, 2, 3], '2026-01-01T00:00:00Z'));
  const bk = await exportBackup(a);
  bk.data.records.push({ v: 1, id: 'broken-record-id', players: [] });
  bk.data.portraits.evil = { dataUrl: 'javascript:alert(1)', updatedAt: '2026-01-01T00:00:00Z' };
  const b = createMemoryStorage(); const s = await importBackup(b, bk);
  eq([s.records.added, s.records.invalid], [1, 1]); assert(!(await b.get('portraits', 'evil')), '위험 초상화 저장됨');
});
await test('저장·백업', '백업 형식이 바뀌어도(v1→v2) 옛 백업이 변환되어 열리고 원본 객체는 건드리지 않는다', async () => {
  const old = { format: 'boardarchive-backup', schemaVersion: 1, data: { records: [], portraits: {}, campaigns: {}, settings: {} } };
  const snapshot = JSON.stringify(old);
  const mig = { 1: o => ({ ...o, data: { ...o.data, extra: 'new-field' } }) };
  const out = migrateBackup(old, { migrations: mig, current: 2 });
  eq(out.schemaVersion, 2); eq(out.data.extra, 'new-field'); eq(JSON.stringify(old), snapshot);
  await throws(() => migrateBackup(old, { migrations: {}, current: 2 }), /변환 함수가 없/);
});
await test('저장·백업', '앱 데이터 스키마가 올라가면 변환 전 기록 스냅샷이 남고 기록이 보존된다', async () => {
  const st = createMemoryStorage();
  await ensureDataSchema(st, { current: 1 });
  const r = rec('stop-test', SEATS, [1, 2, 3], '2026-01-01T00:00:00Z'); await saveRecord(st, r);
  const out = await ensureDataSchema(st, { current: 2, migrations: { 1: async s => { const all = await s.all('records'); for (const { key, value } of all) await s.put('records', key, { ...value, note: 'migrated' }); } } });
  eq(out.ran, [2]);
  eq((await st.get('records', r.id)).note, 'migrated');
  eq((await st.get('meta', 'snapshot-before-v2')).records[0].value.note, undefined);   // 원본 보존
  await throws(() => ensureDataSchema(st, { current: 1 }), /새 버전/);
});
await test('저장·백업', '캠페인 저장 슬롯: 슬롯별로 저장·불러오기·덮어쓰기가 되고 서로 섞이지 않는다', async () => {
  const st = createMemoryStorage();
  await saveCampaign(st, { gameId: 'legacy-x', slot: 1, gameVersion: '1.0.0', data: { ch: 1 } });
  await saveCampaign(st, { gameId: 'legacy-x', slot: 2, gameVersion: '1.0.0', data: { ch: 7 } });
  await saveCampaign(st, { gameId: 'legacy-x', slot: 1, gameVersion: '1.1.0', saveSchema: 2, data: { ch: 2 } });
  eq((await loadCampaign(st, 'legacy-x', 1)).data, { ch: 2 }); eq((await loadCampaign(st, 'legacy-x', 1)).saveSchema, 2); eq((await loadCampaign(st, 'legacy-x', 2)).data, { ch: 7 });
  eq(await loadCampaign(st, 'legacy-x', 3), undefined);
});

// ============ 패치해도 기록 보존 ============
await test('패치 보존', '캐릭터를 추가·수정·퇴역시키고 게임 버전을 올려도 기존 기록과 통계는 그대로다', async () => {
  const st = createMemoryStorage();
  await saveRecord(st, rec('stop-test', SEATS, [1, 2, 3], '2026-01-01T00:00:00Z', '0.1.0'));
  const before = JSON.stringify(await listRecords(st));
  // 패치: 라피 이름 변경, 에델 퇴역, 신규 캐릭터 추가
  const patched = parseCharacters({ characters: [
    { ...REAL[0], name: '라피(개정)' }, { ...REAL[1], status: 'retired' }, REAL[2],
    { ...synth(1)[0], id: 'newbie' }] }).characters;
  const look = makeLookup(patched);
  eq(JSON.stringify(await listRecords(st)), before);                                  // 기록 바이트 단위로 동일
  const cs = characterStats(await listRecords(st)); eq(cs.rapi.met, 1); eq(cs.edel.met, 1);
  assert(look('rapi').name === '라피(개정)' && look('edel').status === 'retired');
  assert(!drawSeats({ characters: patched, count: 3, rng: makeRng(1) }).some(s => s.characterId === 'edel'), '퇴역자는 더 이상 안 앉음');
  // 게임 버전 업 이후 기록과 섞여도 같은 게임으로 집계, 버전은 기록에 남음
  await saveRecord(st, rec('stop-test', SEATS, [2, 1, 3], '2026-01-02T00:00:00Z', '0.2.0'));
  const l = await listRecords(st); eq(gameStats(l)['stop-test'].played, 2); eq(l.map(r => r.gameVersion), ['0.1.0', '0.2.0']);
});
await test('패치 보존', '명단에서 완전히 사라진 캐릭터의 기록도 통계·화면 계산이 깨지지 않는다', () => {
  const R = [rec('stop-test', [{ seat: 0, human: true }, { seat: 1, characterId: 'ghost' }, { seat: 2, characterId: 'rapi' }], [1, 2, 3], '2026-01-01T00:00:00Z')];
  eq(characterStats(R).ghost.met, 1); assert(makeLookup(REAL)('ghost').name.includes('ghost'));
});

// ============ 게임 모듈 규격 ============
const entry = readJson('tests/fixtures/stop-test.entry.json');
const SYN = synth(8);
await test('게임 모듈 규격', '시험용 게임이 규격 검사를 통과한다 (3~7인 × 200판: 오류 0, 불법 수 0, 시드 재현, JSON 저장 가능)', () => {
  const r = contractCheck(stopTest, entry, SYN, { games: 200 });
  assert(r.ok, r.problems.join(' / '));
  eq(r.sims.map(s => s.count), [3, 4, 5, 6, 7]);
  const total = r.sims.reduce((a, s) => a + s.ok, 0); assert(total === 1000, `정상 완료 ${total}/1000`);
});
await test('게임 모듈 규격', '실제 캐릭터 3명으로 3·4인 1000판: 오류 0건, 불법 수 0건', () => {
  for (const n of [3, 4]) { const s = simulate(stopTest, REAL, { games: 1000, count: n, seed: 21 }); eq([s.errors, s.illegal, s.ok], [0, 0, 1000]); }
});
await test('게임 모듈 규격', 'games/index.json의 모든 게임 파일이 존재하고 메타 정보가 모듈과 일치한다', async () => {
  for (const [index,g] of gamesIndex.games.entries()) {
    if(slice.kind==='registry'&&!shardOwns(index,slice))continue;
    console.log('Registry contract: '+g.id);
    if(g.standaloneHtml){
      assert(existsSync(join(ROOT,g.standaloneHtml)),g.id+': standalone HTML missing');
      if(!g.file)continue;
    }
    assert(existsSync(join(ROOT, 'games', g.file)), `${g.file} 없음`);
    const imported = await import(`../games/${g.file}`), m = imported.default;
    // Existing independent engines use their own rule API, not the turn-runner interface.
    // Their dedicated harvest tests and browser mount checks run separately in CI.
    if (['orchard','grove','forage'].includes(g.id)) {
      assert(m?.meta && typeof m.mount==='function', `${g.id}: mount/meta missing`);
      for(const f of ['id','name','version']) eq(m.meta[f],g[f]);
      eq(m.meta.players,g.players);
      assert(!g.net, `${g.id}: independent engine must not advertise network support`);
      if(g.id==='bohnanza'){
        const rules=imported.createBohnanzaRules();for(const k of ['start','apply','assertState','view','legalFields'])assert(typeof rules[k]==='function',`${g.id}: rules.${k} missing`);
        assert(rules.assertState(rules.start({count:3,seed:7})));assert(existsSync(join(ROOT,'tests','bohnanza.test.mjs')),'Bohnanza rule tests missing');
      }else if(g.id!=='mint-delivery'){
        for(const k of ['start','moves','score','total','breakdown'])assert(typeof imported.rules?.[k]==='function',`${g.id}: rules.${k} missing`);
        assert(typeof imported.makeResult==='function',`${g.id}: result adapter missing`);
        assert(existsSync(join(ROOT,'tests',`${g.id}.test.mjs`)),`${g.id}: dedicated rule tests missing`);
      }
      continue;
    }
    // Full paired search is covered by nothanks-revival.test.mjs. Contract smoke uses the same rules with a small sample budget.
    const checked = g.id === 'nothanks' ? { ...m, botChoose: (state, t, rng, info) => m.botChoose(state, t, rng, { ...info, samples: 2 }) } : m;
    const r = contractCheck(checked, g, SYN, { games: g.mode === 'coop' ? 10 : 50 }); assert(r.ok, `${g.id}: ${r.problems.join(' / ')}`);
  }
});
await test('게임 모듈 규격', '[검사기 자체 점검] 봇이 불법 수를 고르는 게임은 잡아낸다', () => {
  const bad = { ...stopTest, botChoose: () => ({ move: 'fly', reason: 'x' }) };
  const r = contractCheck(bad, entry, SYN, { games: 30 }); assert(!r.ok && r.problems.some(p => p.includes('불법 수')), '불법 수를 못 잡음');
});
await test('게임 모듈 규격', '[검사기 자체 점검] 전달받은 rng 대신 Math.random을 쓰는 게임은 잡아낸다', () => {
  const bad = { ...stopTest, applyMove(s, mv, rng) { return stopTest.applyMove.call(bad, s, mv, { ...rng, int: n => Math.floor(Math.random() * n) }); } };
  const r = contractCheck(bad, entry, SYN, { games: 50 }); assert(!r.ok && r.problems.some(p => p.includes('시드')), '비결정성을 못 잡음');
});
await test('게임 모듈 규격', '[검사기 자체 점검] 끝나지 않는 게임(무한 루프)과 목록/메타 불일치를 잡아낸다', () => {
  const loop = { ...stopTest, isOver: () => false };
  assert(!contractCheck(loop, entry, SYN, { games: 5 }).ok, '무한 루프를 못 잡음');
  assert(!contractCheck(stopTest, { ...entry, version: '9.9.9' }, SYN).ok, '메타 불일치를 못 잡음');
});
await test('게임 모듈 규격', '인원 범위: 캐릭터 수가 모자라면 가능한 인원까지만 검사한다 (실제 12명 → 3~7인 전부)', () => {
  const r = contractCheck(stopTest, entry, REAL, { games: 50 }); assert(r.ok); eq(r.sims.map(s => s.count), [3, 4, 5, 6, 7]);
});


// ============ 노땡스 ============
// The retired 1.9 bot remains a regression baseline; the active 2.1 bot has its own tests.
const ntEntry = { ...gamesIndex.games.find(g => g.id === 'nothanks'), file: 'nothanks.js', version: nothanks.meta.version };
const ntPlayers = n => Array.from({ length: n }, (_, i) => ({ seat: i, human: i === 0, characterId: i ? 'rapi' : null }));
await test('캐릭터 데이터', '관계 상대가 명단에 있고, 노땡스 전용 대사(기다리기·강제 받기)가 있다(유노 제외 — 기존 구성). 동료 지원(ally)이 있으면 withLines에 assist 대사가 있다', () => {
  const ids = new Set(REAL.map(c => c.id));
  for (const c of REAL) {
    for (const r of c.relations || []) assert(ids.has(r.id), `${c.id}: 관계 상대 ${r.id} 없음`);
    if (c.traits.targetMode === 'rival') assert((c.relations || []).some(r => r.type === 'rival'), `${c.id}: rival형인데 라이벌 없음`);
    const nt = (c.gameTweaks && c.gameTweaks.nothanks && c.gameTweaks.nothanks.lines) || {};
    if ((!['yuno', 'rapi'].includes(c.id) && !(c.tags || []).includes('쉬움')) || nt.wait) for (const k of ['wait', 'forced']) assert(Array.isArray(nt[k]) && nt[k].length >= 2, `${c.id}: 노땡스 ${k} 대사 2줄 이상 필요`);
    for (const k of ['start', 'good', 'bad', 'overtaken', 'block', 'win', 'lose']) assert((c.lines[k] || []).length >= 2, `${c.id}: ${k} 대사 2줄 이상`);
    for (const r of (c.relations || []).filter(x => x.type === 'ally')) assert(((c.withLines || {})[r.id] || {}).assist?.length || c.id === 'yuno', `${c.id}→${r.id}: withLines.assist 대사 없음`);
  }
});
await test('캐릭터 데이터', '동료 지원 관계: 유노→아마노 유키테루(강도 3, 일방), 프리렌·페른·슈타르크 서로(강도 1). 잘못된 강도·withLines는 검사에서 걸린다', () => {
  const rel = (a, b) => REAL.find(c => c.id === a).relations.find(r => r.id === b);
  eq([rel('yuno', 'yukiteru').type, rel('yuno', 'yukiteru').strength], ['ally', 3]);
  assert(!(REAL.find(c => c.id === 'yukiteru').relations.some(r => r.type === 'ally')), '유키테루는 동료 지원을 하지 않는다');
  for (const [a, b] of [['frieren', 'fern'], ['frieren', 'stark'], ['fern', 'frieren'], ['fern', 'stark'], ['stark', 'frieren'], ['stark', 'fern']]) eq([rel(a, b).type, rel(a, b).strength], ['ally', 1]);
  // 진격의 거인: 미카사→에렌(강도 3, 일방), 리바이→엘빈(2)·에렌(1), 엘빈→리바이(1)
  eq([rel('mikasa', 'eren').type, rel('mikasa', 'eren').strength], ['ally', 3]);
  assert(!REAL.find(c => c.id === 'eren').relations.some(r => r.type === 'ally'), '에렌은 동료 지원을 하지 않는다');
  eq([rel('levi', 'erwin').strength, rel('levi', 'eren').strength, rel('erwin', 'levi').strength], [2, 1, 1]);
  const base = { ...REAL[0] };
  assert(validateCharacter({ ...base, relations: [{ id: 'edel', type: 'ally', strength: 9 }] }).length > 0, '강도 9를 못 잡음');
  assert(validateCharacter({ ...base, withLines: { edel: { start: 'x' } } }).length > 0, 'withLines 형식 오류를 못 잡음');
  eq(validateCharacter({ ...base, relations: [{ id: 'edel', type: 'ally', strength: 2 }], withLines: { edel: { assist: ['ok'] } } }), []);
});
await test('캐릭터 데이터', '같은 판의 특정 캐릭터에게 하는 대사(withLines)는 그 캐릭터가 앉았을 때만 나온다', () => {
  const yuno = REAL.find(c => c.id === 'yuno');
  assert(pairLinesFor(yuno, ['yukiteru'], 'assist').length >= 1);
  eq(pairLinesFor(yuno, ['rapi', 'edel'], 'assist'), []);
  eq(pairLinesFor(yuno, [], 'start'), []);
});
await test('노땡스', '동료 지원: 유노는 같은 판의 유키테루를 돕는다 — 유키테루 승률이 눈에 띄게 오르고(+3%p 이상), 유노는 트롤이 되지 않는다(승률 10% 이상), 양보(assist)가 실제로 일어난다', () => {
  const run = (a, b, others) => {
    const rng = makeRng(5), w = {}, cnt = {}; let assist = 0; const N = 5000;
    for (let g = 0; g < N; g++) {
      const ids = rng.shuffle([a, b, ...others]);
      const seats = [{ seat: 0, human: true, characterId: null }, ...ids.map((id, i) => ({ seat: i + 1, human: false, characterId: id }))];
      const pl = buildPlayers(seats, REAL, 'nothanks'); const r = runBotGame(nothanks, pl, rng); assist += r.reasons.assist || 0;
      const win = r.result.ranking.filter(x => x.rank === 1);
      for (const p of pl) { cnt[p.characterId || '@'] = (cnt[p.characterId || '@'] || 0) + 1; if (win.some(x => x.seat === p.seat)) w[p.characterId || '@'] = (w[p.characterId || '@'] || 0) + 1 / win.length; }
    }
    return { rate: id => 100 * (w[id] || 0) / cnt[id], assist: assist / N };
  };
  const together = run('yukiteru', 'yuno', ['scarlet', 'rapi']), apart = run('yukiteru', 'scarlet', ['edel', 'rapi']), yunoAlone = run('yuno', 'scarlet', ['edel', 'rapi']);
  assert(together.rate('yukiteru') >= apart.rate('yukiteru') + 3, `유키테루 승률 상승이 작음: ${together.rate('yukiteru').toFixed(1)} vs ${apart.rate('yukiteru').toFixed(1)}`);
  assert(together.rate('yuno') >= 10, `유노 승률이 너무 낮음(트롤): ${together.rate('yuno').toFixed(1)}`);
  assert(together.rate('yuno') >= yunoAlone.rate('yuno') - 5, '유노가 돕느라 너무 많이 손해 봄');
  assert(together.assist > 0.03 && apart.assist === 0, `양보 횟수 이상: ${together.assist} / ${apart.assist}`);
});
await test('노땡스', '동료 지원: 미카사는 같은 판의 에렌을 돕는다 — 에렌 승률 +2%p 이상, 미카사는 트롤이 되지 않는다(승률 10% 이상, 단독일 때보다 5%p 넘게 안 떨어짐)', () => {
  const run = (a, b, others) => {
    const rng = makeRng(5), w = {}, cnt = {}; const N = 5000;
    for (let g = 0; g < N; g++) {
      const ids = rng.shuffle([a, b, ...others]);
      const seats = [{ seat: 0, human: true, characterId: null }, ...ids.map((id, i) => ({ seat: i + 1, human: false, characterId: id }))];
      const pl = buildPlayers(seats, REAL, 'nothanks'); const r = runBotGame(nothanks, pl, rng);
      const win = r.result.ranking.filter(x => x.rank === 1);
      for (const p of pl) { cnt[p.characterId || '@'] = (cnt[p.characterId || '@'] || 0) + 1; if (win.some(x => x.seat === p.seat)) w[p.characterId || '@'] = (w[p.characterId || '@'] || 0) + 1 / win.length; }
    }
    return id => 100 * (w[id] || 0) / cnt[id];
  };
  const together = run('eren', 'mikasa', ['scarlet', 'rapi']), apart = run('eren', 'scarlet', ['edel', 'rapi']), mikasaAlone = run('mikasa', 'scarlet', ['edel', 'rapi']);
  assert(together('eren') >= apart('eren') + 2, `에렌 승률 상승이 작음: ${together('eren').toFixed(1)} vs ${apart('eren').toFixed(1)}`);
  assert(together('mikasa') >= 10 && together('mikasa') >= mikasaAlone('mikasa') - 5, `미카사 승률 ${together('mikasa').toFixed(1)}% (단독 ${mikasaAlone('mikasa').toFixed(1)}%)`);
});
await test('노땡스', '엘빈과 리바이가 같이 앉아도(리바이→엘빈 강도 2) 양보가 일어나고 둘 다 승률이 무너지지 않는다(각 10% 이상)', () => {
  const rng = makeRng(9); const w = {}, cnt = {}; let assist = 0; const N = 4000;
  for (let g = 0; g < N; g++) {
    const ids = rng.shuffle(['erwin', 'levi', 'scarlet', 'rapi']);
    const seats = [{ seat: 0, human: true, characterId: null }, ...ids.map((id, i) => ({ seat: i + 1, human: false, characterId: id }))];
    const pl = buildPlayers(seats, REAL, 'nothanks'); const r = runBotGame(nothanks, pl, rng); assist += r.reasons.assist || 0;
    const win = r.result.ranking.filter(x => x.rank === 1);
    for (const p of pl) { cnt[p.characterId || '@'] = (cnt[p.characterId || '@'] || 0) + 1; if (win.some(x => x.seat === p.seat)) w[p.characterId || '@'] = (w[p.characterId || '@'] || 0) + 1 / win.length; }
  }
  for (const id of ['erwin', 'levi']) assert(100 * w[id] / cnt[id] >= 10, `${id} 승률 ${(100 * w[id] / cnt[id]).toFixed(1)}%`);
  assert(assist / N > 0.03, `양보가 거의 없음: ${assist / N}`);
});
await test('노땡스', '프리렌 일행(프리렌·페른·슈타르크)이 같이 앉으면 서로 가볍게 돕는다 — 승률이 무너지지 않고(각 10% 이상) 양보가 일어난다', () => {
  const rng = makeRng(8); const w = {}, cnt = {}; let assist = 0; const N = 4000;
  for (let g = 0; g < N; g++) {
    const ids = rng.shuffle(['frieren', 'fern', 'stark', 'scarlet']);
    const seats = [{ seat: 0, human: true, characterId: null }, ...ids.map((id, i) => ({ seat: i + 1, human: false, characterId: id }))];
    const pl = buildPlayers(seats, REAL, 'nothanks'); const r = runBotGame(nothanks, pl, rng); assist += r.reasons.assist || 0;
    const win = r.result.ranking.filter(x => x.rank === 1);
    for (const p of pl) { cnt[p.characterId || '@'] = (cnt[p.characterId || '@'] || 0) + 1; if (win.some(x => x.seat === p.seat)) w[p.characterId || '@'] = (w[p.characterId || '@'] || 0) + 1 / win.length; }
  }
  for (const id of ['frieren', 'fern', 'stark']) assert(100 * w[id] / cnt[id] >= 10, `${id} 승률 ${(100 * w[id] / cnt[id]).toFixed(1)}%`);
  assert(assist / N > 0.03, `양보가 거의 없음: ${assist / N}`);
});
await test('노땡스', '규격 검사 통과 (3~7인 × 300판: 오류 0, 불법 수 0, 시드 재현, JSON 저장 가능, 시드 재현, JSON 저장 가능)', () => {
  const r = contractCheck(nothanks, ntEntry, SYN, { games: 300 });
  assert(r.ok, r.problems.join(' / '));
  eq(r.sims.map(s => s.count), [3, 4, 5, 6, 7]);
});
await test('노땡스', '실제 캐릭터 12명 3·4인 6000판: 오류 0, 자리 편향·승률 쏠림 경고 없음', () => {
  for (const n of [3, 4]) { const r = simulate(nothanks, STD, { games: 6000, count: n, seed: 11 }); eq([r.errors, r.illegal], [0, 0]); eq(r.warnings, []); }
});
await test('노땡스', '시작 칩 규칙: 3~5인 11개, 6인 9개, 7인 7개 / 카드 24장(3~35 중 9장 제외)', () => {
  for (const [n, chips] of [[3, 11], [4, 11], [5, 11], [6, 9], [7, 7]]) {
    const s = nothanks.newGame({ players: ntPlayers(n), rng: makeRng(5) });
    eq(s.chips, Array(n).fill(chips)); eq(s.deck.length + 1, 24);
    assert([s.card, ...s.deck].every(v => v >= 3 && v <= 35), '카드 범위 오류');
  }
});
await test('노땡스', '연속된 숫자는 가장 낮은 카드만 점수로 센다 (예: 34·35·36→34 / 20·21·25→45)', () => {
  const s = nothanks.newGame({ players: ntPlayers(3), rng: makeRng(1) });
  s.cards[0] = [20, 21]; s.chips[0] = 0; s.card = 25; s.deck = [5];
  nothanks.applyMove(s, 'take'); eq(s.cards[0].slice().sort((a, b) => a - b), [20, 21, 25]);
  eq(nothanks.result({ ...s, over: true }).ranking.find(r => r.seat === 0).score, 45);
});
await test('노땡스', '받으면 판 위 칩을 가져가고, 넘기면 칩 1개가 판에 쌓인다. 칩 0이면 반드시 받아야 한다', () => {
  const s = nothanks.newGame({ players: ntPlayers(3), rng: makeRng(2) });
  nothanks.applyMove(s, 'pass'); nothanks.applyMove(s, 'pass');
  eq([s.pot, s.chips[0], s.chips[1], s.turn], [2, 10, 10, 2]);
  s.chips[2] = 0; eq(nothanks.legalMoves(s), ['take']); throws(() => nothanks.applyMove(s, 'pass'));
  nothanks.applyMove(s, 'take'); eq([s.pot, s.chips[2]], [0, 2]);
});
await test('노땡스', '마지막 카드를 받으면 게임이 끝나고 점수(카드−칩) 낮은 쪽이 1위, 같으면 공동 순위', () => {
  const s = nothanks.newGame({ players: ntPlayers(3), rng: makeRng(3) });
  s.deck = []; s.cards = [[10], [10], [30]]; s.chips = [5, 5, 0]; s.card = 4; s.turn = 2; s.pot = 0;
  nothanks.applyMove(s, 'take'); assert(nothanks.isOver(s), '끝나야 함');
  const r = nothanks.result(s); eq(r.ranking.map(x => [x.seat, x.rank]), [[0, 1], [1, 1], [2, 3]]);
});
await test('노땡스', '라피가 31을 들고 32가 나오면(공짜 카드) 대부분 2바퀴 이상 넘기며 칩을 모은 뒤 가져간다', () => {
  const rng = makeRng(3); let waited = 0, rapiTook = 0; const N = 600;
  const seats = [{ seat: 0, human: true, characterId: null }, { seat: 1, human: false, characterId: 'rapi' }, { seat: 2, human: false, characterId: 'edel' }, { seat: 3, human: false, characterId: 'yuno' }];
  const pl = buildPlayers(seats, REAL, 'nothanks');
  for (let t = 0; t < N; t++) {
    const s = nothanks.newGame({ players: seats, rng });
    s.cards[1] = [31]; s.deck = s.deck.filter(x => x !== 31 && x !== 32); s.card = 32; s.pot = 1; s.turn = 1; s.chips = [9, 9, 9, 9];
    let rounds = 0, taker = -1;
    for (let k = 0; k < 40; k++) {
      const seat = s.turn, ch = nothanks.botChoose(s, pl[seat].traits, rng, { seat, rivalSeats: pl[seat].rivalSeats });
      if (ch.move === 'take') { taker = seat; break; }
      nothanks.applyMove(s, 'pass'); if (seat === 1) rounds++;
    }
    if (taker === 1) rapiTook++; if (rounds >= 2) waited++;
  }
  assert(waited / N >= 0.7, `2바퀴 이상 기다린 비율 ${(waited / N * 100).toFixed(0)}%`);
  assert(rapiTook / N >= 0.9, `라피가 가져간 비율 ${(rapiTook / N * 100).toFixed(0)}%`);
});
await test('노땡스', '인내심 낮은 유노도 안전한 공짜 카드(31 보유, 32 등장)는 대부분 한 바퀴는 돌려 본다', () => {
  const rng = makeRng(8); let tried = 0; const N = 600;
  const seats = [{ seat: 0, human: true, characterId: null }, { seat: 1, human: false, characterId: 'rapi' }, { seat: 2, human: false, characterId: 'edel' }, { seat: 3, human: false, characterId: 'yuno' }];
  const pl = buildPlayers(seats, REAL, 'nothanks');
  for (let t = 0; t < N; t++) {
    const s = nothanks.newGame({ players: seats, rng });
    s.cards[3] = [31]; s.deck = s.deck.filter(x => x !== 31 && x !== 32); s.card = 32; s.pot = 1; s.turn = 3; s.chips = [9, 9, 9, 9];
    if (nothanks.botChoose(s, pl[3].traits, rng, { seat: 3, rivalSeats: pl[3].rivalSeats }).move === 'pass') tried++;
  }
  assert(tried / N >= 0.6, `한 바퀴 돌린 비율 ${(tried / N * 100).toFixed(0)}%`);
});
await test('노땡스', '누가 공짜 카드를 키우다 판 위 칩이 두둑해지면(15 · 칩 7, 라피가 14 보유) 공격적인 에델이 먼저 가로채 막는다', () => {
  const rng = makeRng(6); let blocked = 0; const N = 600;
  const seats = [{ seat: 0, human: true, characterId: null }, { seat: 1, human: false, characterId: 'rapi' }, { seat: 2, human: false, characterId: 'edel' }, { seat: 3, human: false, characterId: 'yuno' }];
  const pl = buildPlayers(seats, REAL, 'nothanks');
  for (let t = 0; t < N; t++) {
    const s = nothanks.newGame({ players: seats, rng });
    s.cards = [[5], [14], [27], [9]]; s.deck = s.deck.filter(x => ![5, 14, 15, 27, 9].includes(x)); s.card = 15; s.pot = 7; s.turn = 2; s.chips = [8, 8, 8, 8];
    if (nothanks.botChoose(s, pl[2].traits, rng, { seat: 2, rivalSeats: pl[2].rivalSeats }).move === 'take') blocked++;
  }
  assert(blocked / N >= 0.6, `가로챈 비율 ${(blocked / N * 100).toFixed(0)}%`);
});
await test('노땡스', '첫 카드로 29가 나오면 봇이 칩 21개까지 버티지 않는다 (평균 16개 미만에서 가져감)', () => {
  const rng = makeRng(12); const seats = [1, 2, 3].map((x, i) => ({ seat: i, human: false, characterId: ['rapi', 'edel', 'yuno'][i] })).concat([{ seat: 3, human: true, characterId: null }]);
  const pl = buildPlayers(seats, REAL, 'nothanks'); let sum = 0; const N = 500;
  for (let t = 0; t < N; t++) {
    const s = nothanks.newGame({ players: seats, rng }); s.deck = s.deck.filter(x => x !== 29); s.card = 29; s.turn = 0;
    for (let k = 0; k < 80; k++) { const q = s.turn; const mv = q === 3 ? 'pass' : nothanks.botChoose(s, pl[q].traits, rng, { seat: q, rivalSeats: pl[q].rivalSeats }).move; if (mv === 'take') break; nothanks.applyMove(s, 'pass'); }
    sum += s.pot;
  }
  assert(sum / N < 16, `평균 ${(sum / N).toFixed(1)}개에서 가져감`);
});
await test('노땡스', '작은 카드(5)가 칩 0개로 열려도 바로 먹지 않고 넘겨서 칩을 쌓는다 (바로 먹는 비율 20% 미만)', () => {
  const rng = makeRng(13); const seats = [0, 1, 2].map(i => ({ seat: i, human: false, characterId: ['rapi', 'edel', 'yuno'][i] })).concat([{ seat: 3, human: true, characterId: null }]);
  const pl = buildPlayers(seats, REAL, 'nothanks'); let zero = 0; const N = 600;
  for (let t = 0; t < N; t++) {
    const s = nothanks.newGame({ players: seats, rng }); s.deck = s.deck.filter(x => x !== 5); s.card = 5; s.turn = t % 3;
    if (nothanks.botChoose(s, pl[s.turn].traits, rng, { seat: s.turn, rivalSeats: [] }).move === 'take') zero++;
  }
  assert(zero / N < 0.2, `바로 먹음 ${(zero / N * 100).toFixed(0)}%`);
});
await test('노땡스', '내 칩이 1개뿐이면 17(판 위 칩 3)을 대부분 먹고, 칩이 넉넉하면(6개) 넘긴다 — 칩 잔량이 판단을 바꾼다', () => {
  const rng = makeRng(21); const seats = [0, 1, 2, 3].map(i => ({ seat: i, human: i === 3, characterId: i === 3 ? null : ['rapi', 'edel', 'yuno'][i] }));
  const pl = buildPlayers(seats, REAL, 'nothanks'); const N = 500;
  const rate = (chips, who) => { let k = 0; for (let t = 0; t < N; t++) { const s = nothanks.newGame({ players: seats, rng }); s.deck = s.deck.filter(x => x !== 17).slice(0, 12); s.card = 17; s.pot = 3; s.turn = who; s.chips = s.chips.map((c, i) => i === who ? chips : 6); if (nothanks.botChoose(s, pl[who].traits, rng, { seat: who, rivalSeats: [] }).move === 'take') k++; } return k / N; };
  assert(rate(1, 0) >= 0.7 && rate(1, 1) >= 0.6, `칩 1개: 라피 ${rate(1, 0)} 에델 ${rate(1, 1)}`);
  assert(rate(6, 0) <= 0.1 && rate(6, 1) <= 0.1, '칩 6개인데 먹음');
});
await test('노땡스', '인원수 반영: 같은 고숫자(29)를 3인은 7인보다 일찍 먹는다 (판 위 칩이 3인<7인)', () => {
  const avgPot = n => { const rng = makeRng(30 + n); let sum = 0; const T = 400; const ids = STD.filter(c => c.status !== 'retired').map(c => c.id);
    for (let t = 0; t < T; t++) { const seats = rng.shuffle(ids).slice(0, n).map((id, i) => ({ seat: i, human: false, characterId: id })); const pl = buildPlayers(seats, REAL, 'nothanks');
      const s = nothanks.newGame({ players: seats, rng }); s.deck = s.deck.filter(x => x !== 29); s.card = 29; s.turn = 0;
      for (let k = 0; k < 200; k++) { const q = s.turn; if (nothanks.botChoose(s, pl[q].traits, rng, { seat: q, rivalSeats: [] }).move === 'take') break; nothanks.applyMove(s, 'pass'); } sum += s.pot; } return sum / T; };
  const a = avgPot(3), b = avgPot(7); assert(a + 1.5 < b, `3인 ${a.toFixed(1)} / 7인 ${b.toFixed(1)}`);
});
// v1.8.0: 뒤 사람 읽기 · 판세
const ntRate = (seed, n, setup, N = 800) => { const rng = makeRng(seed); const ids = STD.filter(c => c.status !== 'retired').map(c => c.id); let k = 0;
  for (let t = 0; t < N; t++) { const seats = rng.shuffle(ids).slice(0, n).map((id, i) => ({ seat: i, human: false, characterId: id })); const pl = buildPlayers(seats, REAL, 'nothanks');
    const s = nothanks.newGame({ players: seats, rng }); setup(s); if (nothanks.botChoose(s, pl[s.turn].traits, rng, { seat: s.turn, rivalSeats: [], allySeats: [] }).move === 'take') k++; } return k / N; };
await test('노땡스', '뒤 사람 읽기: 다음 사람이 공짜로 먹을 카드(14, 판 위 4)는 먼저 먹고, 아무도 안 노리면 한 바퀴 돌린다', () => {
  const base = s => { s.deck = s.deck.filter(x => x < 13 || x > 15).slice(0, 14); s.card = 14; s.pot = 4; s.turn = 0; s.cards = s.cards.map(() => []); };
  for (const n of [4, 7]) { const a = ntRate(81 + n, n, s => { base(s); s.cards[1] = [15]; }), b = ntRate(91 + n, n, base);
    assert(a >= b + 0.06 && b <= 0.1, `${n}인: 노림 ${a} / 안 노림 ${b}`); }
});
await test('노땡스', '판세: 후반에 선두는 무난한 카드(13, 판 위 5)를 빨리 정리하고, 크게 뒤처진 봇은 버틴다', () => {
  const L = s => { s.deck = s.deck.filter(x => x < 12 || x > 15).slice(0, 4); s.card = 13; s.pot = 5; s.turn = 0; s.chips = s.chips.map(() => 6); };
  const lead = ntRate(101, 4, s => { L(s); s.cards = s.cards.map((x, i) => i === 0 ? [5, 25] : [33, 30, 27, 24]); });
  const trail = ntRate(102, 4, s => { L(s); s.cards = s.cards.map((x, i) => i === 0 ? [33, 30, 27, 24] : [5, 25]); });
  assert(lead >= trail + 0.2, `선두 ${lead} / 꼴찌 ${trail}`);
});
await test('노땡스', '판세: 선두가 공짜로 먹을 카드는 꼴찌가 공짜로 먹을 카드보다 더 견제한다 (후반, 카드 12, 판 위 5)', () => {
  const L = s => { s.deck = s.deck.filter(x => x < 11 || x > 13).slice(0, 4); s.card = 12; s.pot = 5; s.turn = 0; s.chips = s.chips.map(() => 6); };
  const vsLead = ntRate(111, 4, s => { L(s); s.cards = s.cards.map((x, i) => i === 0 ? [33, 30] : i === 2 ? [13] : [34, 31, 28]); });
  const vsLast = ntRate(112, 4, s => { L(s); s.cards = s.cards.map((x, i) => i === 0 ? [33, 30] : i === 2 ? [13, 34, 31, 28] : [6]); });
  assert(vsLead >= vsLast + 0.1, `선두 견제 ${vsLead} / 꼴찌 ${vsLast}`);
});
await test('노땡스', '마지막 칩 1개가 남아도 34(판 위 칩 12)처럼 너무 아픈 카드는 넘긴다 (7인, 받을 확률 10% 미만)', () => {
  const rng = makeRng(34); const act = REAL.filter(c => c.status !== 'retired').map(c => c.id); let k = 0; const N = 500;
  for (let t = 0; t < N; t++) { const ids = rng.shuffle(act).slice(0, 7); const seats = ids.map((id, i) => ({ seat: i, human: false, characterId: id })); const pl = buildPlayers(seats, REAL, 'nothanks');
    const s = nothanks.newGame({ players: seats, rng }); s.deck = s.deck.filter(x => x !== 34).slice(0, 14); s.card = 34; s.pot = 12; s.turn = 0; s.chips = s.chips.map((c, i) => i ? 5 : 1);
    if (nothanks.botChoose(s, pl[0].traits, rng, { seat: 0, rivalSeats: pl[0].rivalSeats, allySeats: pl[0].allySeats }).move === 'take') k++; }
  assert(k / N < 0.1, `받은 비율 ${(k / N * 100).toFixed(0)}%`);
});
await test('노땡스', '게임별 대사(gameTweaks)를 추가해도 공통 대사는 그대로이고, 대사만 늘려도 규격 검사에 영향 없다', () => {
  const c = REAL.find(x => x.id === 'rapi');
  eq(linesFor(c, 'nothanks', 'start'), c.lines.start);                 // 공통 대사 유지
  assert(linesFor(c, 'nothanks', 'wait').length >= 1, '기다리기 대사 없음');   // 게임 전용 대사
  eq(linesFor(c, 'stop-test', 'wait'), []);                             // 다른 게임엔 영향 없음
  const more = { ...c, gameTweaks: { nothanks: { lines: { wait: [...linesFor(c, 'nothanks', 'wait'), '새 대사'] } } } };
  eq(linesFor(more, 'nothanks', 'wait').length, linesFor(c, 'nothanks', 'wait').length + 1);
});

// ============ 배포 파일 점검 ============
await test('배포 파일', 'precache.json이 최신이다 (파일을 추가했다면 node tools/build.mjs 재실행 필요)', () => {
  const listed = new Set(readJson('precache.json').files); const SKIP = new Set(['tests', 'tools', 'docs', 'node_modules', 'precache.json', 'sw.js']);
  const actual = [];
  (function walk(d) { for (const n of readdirSync(d)) { if (SKIP.has(n) || n.startsWith('.')) continue; const p = join(d, n); if(['sdk/assets/ui','sdk/assets/common/backgrounds'].includes(relative(ROOT,p).split('\\').join('/')))continue; statSync(p).isDirectory() ? walk(p) : actual.push(relative(ROOT, p).split('\\').join('/')); } })(ROOT);
  const lazy=new Set(['platform/core/super-league.js','platform/core/super-league-worker.js','platform/src/super-leagueview.js','platform/core/drive-sync.js','platform/core/drive-transport.js','platform/core/drive-hash.js','platform/src/drive-syncview.js']);
  assert([...lazy].every(f=>actual.includes(f)&&!listed.has(f)),'주문형 모듈 계약');
  const missing = actual.filter(f => !listed.has(f)&&!lazy.has(f)&&!f.startsWith('standalone/')); assert(!missing.length, '목록에 빠짐: ' + missing.join(', '));
  const extra=[...listed].filter(f=>f!=='./'&&!actual.includes(f));assert(!extra.length,'오래된 목록: '+extra.join(', '));
  for(const g of gamesIndex.games.filter(g=>g.file))assert(listed.has('games/'+g.file),`${g.id}: offline module missing`);
});
await test('배포 파일', 'index.html·매니페스트가 가리키는 파일이 모두 존재한다 (아이콘·스크립트·스타일)', () => {
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  for (const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)) if (!/^https?:/.test(m[1])) assert(existsSync(join(ROOT, m[1].split('?')[0])), `없음: ${m[1]}`);
  for (const i of readJson('manifest.webmanifest').icons) assert(existsSync(join(ROOT, i.src)), `아이콘 없음: ${i.src}`);
});
await test('배포 파일', '모든 경로가 상대 경로다 (하위 폴더에 올려도 동작: 절대경로 "/..." 사용 없음)', () => {
  for (const f of ['index.html', 'sw.js', 'platform/src/app.js', 'platform/src/host.js', 'platform/src/views.js']) {
    const t = readFileSync(join(ROOT, f), 'utf8');
    assert(!/(?:src|href)="\/[^/]/.test(t) && !/fetch\(\s*['"`]\//.test(t) && !/from\s+['"]\//.test(t), `${f}에 절대경로 사용`);
  }
});

await test('통계', '통계: 난이도 필터는 해당 난이도 판만 남기고, 기대 승률(1/인원)을 계산한다', () => {
  const mk = (diff, rank) => ({ v: 1, id: 'x' + Math.random(), at: '2026-01-01T00:00:00Z', gameId: 'g', mode: 'solo', difficulty: diff,
    players: [{ seat: 0, human: true, characterId: null, rank, score: 0 }, { seat: 1, human: false, characterId: 'rapi', rank: rank === 1 ? 2 : 1, score: 0 }] });
  const recs = [mk('easy', 1), mk('easy', 1), mk('hard', 2), mk(undefined, 1)];
  eq(filterByDifficulty(recs, 'all').length, 4);
  eq(filterByDifficulty(recs, 'easy').length, 2);
  eq(filterByDifficulty(recs, 'hard').length, 1);
  eq(filterByDifficulty(recs, 'normal').length, 0);
  const o = overall(filterByDifficulty(recs, 'easy'));
  eq(o.winRate, 1); assert(Math.abs(o.expected - 0.5) < 1e-9, '기대 승률 0.5');
  const b = botStats(filterByDifficulty(recs, 'hard')); eq(b.rapi.winRate, 1); assert(Math.abs(b.rapi.expected - 0.5) < 1e-9);
  assert(Math.abs(gameStats(recs).g.expected - 0.5) < 1e-9);
});


await test('이미지 백업', '이미지 백업: 이미지만 내보내고 가져오며 기록은 건드리지 않고, 형식이 다른 파일·이상한 이미지는 거른다', async () => {
  const A = createMemoryStorage(), B = createMemoryStorage();
  const img = 'data:image/jpeg;base64,AAAA';
  await A.put('portraits', 'rapi', { dataUrl: img, updatedAt: '2026-01-02' });
  await A.put('portraits', 'art:splendor:card-r:01', { dataUrl: img, updatedAt: '2026-01-02' });
  await A.put('records', 'r1', { id: 'r1' });
  const out = await exportImages(A);
  eq(out.format, 'boardarchive-images'); eq(Object.keys(out.data.portraits).length, 2); assert(!('records' in out.data), '기록이 섞임');
  await B.put('records', 'keep', { id: 'keep' }); await B.put('portraits', 'rapi', { dataUrl: img, updatedAt: '2026-02-01' });
  const sum = await importImages(B, parseImages(JSON.stringify(out)));
  eq(sum.added, 1); eq(sum.kept, 1); eq((await B.all('records')).length, 1);
  throws(() => parseImages(JSON.stringify({ format: 'boardarchive-backup' })));
  const bad = { format: 'boardarchive-images', data: { portraits: { 'x-1': { dataUrl: 'javascript:alert(1)' }, 'BAD KEY': { dataUrl: img } } } };
  eq((await importImages(B, bad)).invalid, 2);
});


await test('기록', '기록 detail(게임 전용 요약)은 4000자 이하 객체만 허용하고, 없어도 된다', () => {
  const base = { v: 1, id: 'abcdefgh1', at: '2026-01-01T00:00:00Z', gameId: 'game-x', gameVersion: '1', mode: 'solo',
    players: [{ seat: 0, human: true, characterId: null, rank: 1, score: 3 }, { seat: 1, human: false, characterId: 'rapi', rank: 2, score: 2 }] };
  eq(validateRecord(base).length, 0);
  eq(validateRecord({ ...base, detail: { a: 1 } }).length, 0);
  assert(validateRecord({ ...base, detail: 'x' }).length > 0 && validateRecord({ ...base, detail: [1] }).length > 0);
  assert(validateRecord({ ...base, detail: { s: 'x'.repeat(4100) } }).length > 0, '너무 큰 detail');
  const r = buildRecord({ game: { id: 'game-x', version: '1' }, seats: [{ seat: 0, human: true }, { seat: 1, characterId: 'rapi' }], result: { ranking: [{ seat: 0, rank: 1, score: 3 }, { seat: 1, rank: 2, score: 2 }], summary: '', detail: { k: 1 } } });
  eq(r.detail, { k: 1 });
});


await test('폰트', '폰트: 저장·선택·삭제(선택도 같이 정리)·이미지 백업 왕복·이상한 폰트 거르기', async () => {
  const A = createMemoryStorage(), B = createMemoryStorage();
  const mk = (id, t) => ({ id, name: id, ext: 'ttf', size: 10, dataUrl: 'data:font/ttf;base64,AAAA', updatedAt: t });
  await saveFont(A, mk('fa1', '2026-01-01')); await saveFont(A, mk('fb2', '2026-01-02'));
  eq((await listFonts(A)).map(f => f.id), ['fa1', 'fb2']);
  await savePref(A, 'splendor', 'body', 'fa1'); await savePref(A, 'splendor', 'title', 'fb2'); await savePref(A, '_album', 'body', 'fb2');
  eq((await loadPrefs(A)).splendor, { body: 'fa1', title: 'fb2' });
  await savePref(A, 'splendor', 'title', null); eq((await loadPrefs(A)).splendor, { body: 'fa1' });
  const img = await exportImages(A); assert(img.data.fonts && Object.keys(img.data.fonts.fonts).length === 2, '이미지 백업에 폰트');
  const full = await exportBackup(A); assert(full.data.fonts, '전체 백업에 폰트');
  const sum = await importImages(B, parseImages(JSON.stringify(img))); eq(sum.fonts.added, 2);
  eq((await loadPrefs(B)).splendor, { body: 'fa1' }); eq((await loadPrefs(B))._album, { body: 'fb2' });
  await deleteFont(A, 'fb2'); eq((await listFonts(A)).length, 1); eq(await loadPrefs(A), { splendor: { body: 'fa1' } });
  assert(isSafeFont('data:font/woff2;base64,AAAA') && !isSafeFont('data:text/html;base64,AAAA') && !isSafeFont('javascript:1'));
  const bad = await importFonts(B, { fonts: { 'x': mk('x', '1'), 'ok1': { ...mk('ok1', '1'), dataUrl: 'data:text/html;base64,AA' } } });
  eq(bad.invalid, 2);
});

const fail = report('코어·규격 자동 테스트');

// ---- 참고: 시험용 게임 봇 대전 승률 (4인, 2000판) ----

if(slice.kind==='all'||slice.kind==='base'){
const s4 = simulate(stopTest, REAL, { games: 2000, count: 4, seed: 99 });
console.log('\n[참고] 시험용 게임 4인 2000판 승률 (사람 자리=기준봇)');
for (const [id, v] of Object.entries(s4.perCharacter)) console.log(`  ${id.padEnd(8)} ${(v.winRate * 100).toFixed(1)}%`);
console.log(`  평균 ${s4.avgSteps.toFixed(0)}수, 경고: ${s4.warnings.length ? s4.warnings.join('; ') : '없음'}`);
}
process.exit(fail ? 1 : 0);
