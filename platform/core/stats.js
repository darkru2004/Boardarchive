import {computeAchievementsV2} from './achievements-v2.js';
// 통계는 기록(원본)에서 매번 계산한다. 업적 정의·계산식이 바뀌어도 과거 기록은 그대로.
const humanOf = r => r.players.find(p => p.human);
// 협력 게임 기록(mode:'coop')은 순위 경쟁이 아니므로 경쟁 통계·업적과 절대 섞지 않는다.
export const isCoop = r => r.mode === 'coop';
const compete = records => records.filter(r => !isCoop(r));
// 난이도 필터: 'all'(전체) 또는 기록에 남은 difficulty(easy/normal/hard/random). 난이도 기록이 없던 옛 판은 'all'에만 들어간다.
export const filterByDifficulty = (records, diff) => (!diff || diff === 'all' ? records : records.filter(r => r.difficulty === diff));
export const humanWon = r => { const h = humanOf(r); return !!h && h.rank === 1; };

export function overall(records) {
  records = compete(records);
  const played = records.length, wins = records.filter(humanWon).length;
  const exp = played ? records.reduce((a, r) => a + 1 / r.players.length, 0) / played : 0;   // 기대 승률: 전원이 같은 실력일 때의 승률
  return { played, wins, winRate: played ? wins / played : 0, expected: exp };
}

export function gameStats(records) {
  records = compete(records);
  const out = {};
  for (const r of records) {
    const g = (out[r.gameId] ||= { played: 0, wins: 0, rankSum: 0, expSum: 0, lastAt: null });
    g.played++; g.expSum += 1 / r.players.length; if (humanWon(r)) g.wins++;
    g.rankSum += humanOf(r).rank; g.lastAt = r.at;
  }
  for (const g of Object.values(out)) { g.winRate = g.wins / g.played; g.avgRank = g.rankSum / g.played; g.expected = g.expSum / g.played; }
  return out;
}

// 캐릭터별: 같은 판에 앉은 횟수, 나와의 순위 비교(내가 앞/뒤/동순위), 그 캐릭터가 1등 한 횟수
export function characterStats(records, { gameId } = {}) {
  records = compete(records);
  const out = {};
  for (const r of records) {
    if (gameId && r.gameId !== gameId) continue;
    const h = humanOf(r);
    for (const p of r.players) {
      if (p.human || p.remote) continue;
      const c = (out[p.characterId] ||= { met: 0, myWins: 0, myLosses: 0, ties: 0, theirWins: 0 });
      c.met++;
      if (h.rank < p.rank) c.myWins++; else if (h.rank > p.rank) c.myLosses++; else c.ties++;
      if (p.rank === 1) c.theirWins++;
    }
  }
  for (const c of Object.values(out)) c.winRateVs = c.met ? c.myWins / c.met : 0;
  return out;
}

// 캐릭터 본인의 전적: 그 캐릭터가 앉은 모든 판(내가 이겼든 아니든) 기준 승률·평균 순위, 게임별 세부.
// gameId 지정 시 그 게임만. 동순위 1등도 승으로 센다.
export function botStats(records, { gameId } = {}) {
  records = compete(records);
  const out = {};
  for (const r of records) {
    if (gameId && r.gameId !== gameId) continue;
    for (const p of r.players) {
      if (p.human || p.remote) continue;
      const c = (out[p.characterId] ||= { played: 0, wins: 0, rankSum: 0, expSum: 0, byGame: {}, lastAt: null });
      const g = (c.byGame[r.gameId] ||= { played: 0, wins: 0, rankSum: 0, expSum: 0 });
      for (const x of [c, g]) { x.played++; x.rankSum += p.rank; x.expSum += 1 / r.players.length; if (p.rank === 1) x.wins++; }
      c.lastAt = r.at;
    }
  }
  for (const c of Object.values(out)) {
    c.winRate = c.wins / c.played; c.avgRank = c.rankSum / c.played; c.expected = c.expSum / c.played;
    for (const g of Object.values(c.byGame)) { g.winRate = g.wins / g.played; g.avgRank = g.rankSum / g.played; g.expected = g.expSum / g.played; }
  }
  return out;
}

// ---- 협력 게임 통계 (경쟁 통계와 완전히 따로) ----
// 승패(클리어 여부)가 기준. 캐릭터는 '같이 한 동료'로서 함께한 판의 클리어율을 본다.
export function coopStats(records, { gameId } = {}) {
  const list = records.filter(r => isCoop(r) && (!gameId || r.gameId === gameId));
  const mk = () => ({ played: 0, wins: 0, best: null });
  const add = (o, r) => { o.played++; if (r.outcome === 'win') o.wins++; if (r.score != null) o.best = o.best == null ? r.score : Math.max(o.best, r.score); };
  const total = mk(), byGame = {}, byChar = {}, byPlayers = {}, byDiff = {};
  let cur = 0, bestStreak = 0;
  for (const r of list) {
    add(total, r); add(byGame[r.gameId] ||= mk(), r); add(byPlayers[r.players.length] ||= mk(), r);
    if (r.difficulty) add(byDiff[r.difficulty] ||= mk(), r);
    for (const p of r.players) if (!p.human && !p.remote) add(byChar[p.characterId] ||= mk(), r);
    cur = r.outcome === 'win' ? cur + 1 : 0; bestStreak = Math.max(bestStreak, cur);
  }
  const rate = o => { for (const v of Object.values(o)) v.clearRate = v.played ? v.wins / v.played : 0; };
  total.clearRate = total.played ? total.wins / total.played : 0; rate(byGame); rate(byChar); rate(byPlayers); rate(byDiff);
  return { total, byGame, byChar, byPlayers, byDiff, bestStreak, lastAt: list.length ? list[list.length - 1].at : null };
}

// ---- 업적: 선언형 정의(platform/data/achievements.json) + 아래 계산기 ----
const byGame = (d, r) => !d.gameId || d.gameId === r.gameId;
const dayOf = at => { const t = new Date(at); return `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`; };   // 기기 시간대 기준 날짜
const TYPES = {
  // ---- 협력 게임 전용 (coop:true 인 종류는 협력 기록만 본다) ----
  coop_played: { coop: true, init: () => 0, step: (a, r, d) => (byGame(d, r) ? a + 1 : a), value: a => a, target: d => d.n },
  coop_wins: { coop: true, init: () => 0, step: (a, r, d) => (byGame(d, r) && r.outcome === 'win' ? a + 1 : a), value: a => a, target: d => d.n },
  coop_streak: {
    coop: true, init: () => ({ cur: 0, best: 0 }),
    step: (a, r, d) => { if (!byGame(d, r)) return a; const c = r.outcome === 'win' ? a.cur + 1 : 0; return { cur: c, best: Math.max(a.best, c) }; },
    value: a => a.best, target: d => d.n
  },
  coop_wins_difficulty: { coop: true, init: () => 0, step: (a, r, d) => (byGame(d, r) && r.outcome === 'win' && r.difficulty === d.difficulty ? a + 1 : a), value: a => a, target: d => d.n },
  coop_with_character: {   // 이 캐릭터와 같이 클리어
    coop: true, init: () => 0,
    step: (a, r, d) => (byGame(d, r) && r.outcome === 'win' && r.players.some(p => p.characterId === d.characterId) ? a + 1 : a),
    value: a => a, target: d => d.n
  },
  coop_distinct_mates: {   // 서로 다른 동료 n명과 클리어
    coop: true, init: () => new Set(),
    step: (a, r, d) => { if (byGame(d, r) && r.outcome === 'win') r.players.forEach(p => p.characterId && a.add(p.characterId)); return a; },
    value: a => a.size, target: d => d.n
  },
  games_played: { init: () => 0, step: (a, r, d) => (byGame(d, r) ? a + 1 : a), value: a => a, target: d => d.n },
  wins: { init: () => 0, step: (a, r, d) => (byGame(d, r) && humanWon(r) ? a + 1 : a), value: a => a, target: d => d.n },
  win_streak: {   // gameId를 주면 그 게임 기록만 이어서 센다
    init: () => ({ cur: 0, best: 0 }),
    step: (a, r, d) => { if (!byGame(d, r)) return a; const c = humanWon(r) ? a.cur + 1 : 0; return { cur: c, best: Math.max(a.best, c) }; },
    value: a => a.best, target: d => d.n
  },
  last_streak: {  // 꼴찌(2위 이하 중 가장 낮은 순위)를 연속으로
    init: () => ({ cur: 0, best: 0 }),
    step: (a, r, d) => {
      if (!byGame(d, r)) return a;
      const me = humanOf(r), last = me.rank > 1 && me.rank >= Math.max(...r.players.map(p => p.rank));
      const c = last ? a.cur + 1 : 0; return { cur: c, best: Math.max(a.best, c) };
    },
    value: a => a.best, target: d => d.n
  },
  wins_with_players: {   // minPlayers명 이상 앉은 판에서 승리
    init: () => 0,
    step: (a, r, d) => (byGame(d, r) && humanWon(r) && r.players.length >= d.minPlayers ? a + 1 : a),
    value: a => a, target: d => d.n
  },
  wins_difficulty: {     // 난이도를 골라 이긴 판 (옛 기록엔 난이도가 없어 세지 않음)
    init: () => 0,
    step: (a, r, d) => (byGame(d, r) && humanWon(r) && r.difficulty === d.difficulty ? a + 1 : a),
    value: a => a, target: d => d.n
  },
  wins_distinct_games: {
    init: () => new Set(),
    step: (a, r) => { if (humanWon(r)) a.add(r.gameId); return a; },
    value: (a, ctx) => (ctx.gameIds ? ctx.gameIds.filter(id => a.has(id)).length : a.size),
    target: (d, ctx) => (d.all && ctx.gameIds ? ctx.gameIds.length : d.n)
  },
  beat_distinct: {       // 서로 다른 캐릭터 n명(all이면 도감 전원)보다 높은 순위로 끝내기
    init: () => new Set(),
    step: (a, r, d) => {
      if (!byGame(d, r)) return a;
      const h = humanOf(r); r.players.forEach(p => { if (!p.human && !p.remote && h.rank < p.rank) a.add(p.characterId); }); return a;
    },
    value: (a, ctx) => (ctx.activeIds && ctx.activeIds.length ? ctx.activeIds.filter(id => a.has(id)).length : a.size),
    target: (d, ctx) => (d.all ? ctx.activeIds.length : d.n)
  },
  play_days: {           // 서로 다른 날짜에 플레이
    init: () => new Set(),
    step: (a, r) => { a.add(dayOf(r.at)); return a; },
    value: a => a.size, target: d => d.n
  },
  day_games: {           // 하루에 몰아서 n판
    init: () => ({}),
    step: (a, r) => { const k = dayOf(r.at); a[k] = (a[k] || 0) + 1; return a; },
    value: a => Math.max(0, ...Object.values(a)), target: d => d.n
  },
  beat_character: {
    init: () => 0,
    step: (a, r, d) => {
      const h = humanOf(r);
      return r.players.some(p => !p.human && !p.remote && p.characterId === d.characterId && h.rank < p.rank) ? a + 1 : a;
    },
    value: a => a, target: d => d.n
  },
  games_tried: { init: () => new Set(), step: (a, r) => { a.add(r.gameId); return a; }, value: a => a.size, target: d => d.n },
  met_all_characters: {
    init: () => new Set(),
    step: (a, r) => { r.players.forEach(p => p.characterId && a.add(p.characterId)); return a; },
    value: (a, ctx) => ctx.activeIds.filter(id => a.has(id)).length,
    target: (d, ctx) => ctx.activeIds.length
  }
};

export function computeAchievements(records, defs, ctx = { activeIds: [] }) {
  const newer=defs.filter(d=>typeof d.type==='string'&&d.type.startsWith('v2-'));
  const v2=new Map((newer.length?computeAchievementsV2(records,newer,ctx):[]).map(a=>[a.id,a]));
  return defs.map(def => {
    if(v2.has(def.id))return v2.get(def.id);
    const base = { group: def.group || '기타', ...(def.gameId ? {gameId:def.gameId} : {}), ...(def.characterId ? {characterId:def.characterId} : {}) };
    const T = TYPES[def.type];
    if (!T) return { ...base, id: def.id, name: def.name, desc: def.desc, unknownType: true, unlocked: false, progress: 0, target: 0, at: null };
    let acc = T.init(), at = null;
    const target = T.target(def, ctx);
    for (const r of (T.coop ? records.filter(isCoop) : compete(records))) {
      acc = T.step(acc, r, def);
      if (at === null && target > 0 && T.value(acc, ctx) >= target) at = r.at;
    }
    return { ...base, id: def.id, name: def.name, desc: def.desc, progress: T.value(acc, ctx), target, unlocked: at !== null, at };
  });
}
