// 대전 호환 검사 (화면 없음 → Node 테스트 가능). 규칙: docs/AI-GAME-RULES.md 2장 6.
//
// 버전 4가지는 따로 관리한다.
//   version          게임 버전(문자열, 예 "1.2.0"). 진단용으로만 교환한다. 달라도 대전은 막지 않는다
//                    (UI·그림·소리·연출만 바뀐 경우).
//   compatVersion    대전 호환 버전(정수 ≥1, games/index.json). 규칙·행동(수)·동기화 상태가
//                    예전 판과 맞지 않게 바뀌면 1 올린다. 다르면 대전 시작을 막고, 이어하기 저장도 쓰지 않는다.
//                    필드가 없으면 1로 본다(옛 목록·옛 저장이 그대로 열림).
//   protocolVersion  통신 규격 버전(정수 ≥1, 앱 전체에 하나 = 아래 PROTOCOL_VERSION).
//                    core/multiplayer.js의 메시지 모양이 예전과 맞지 않게 바뀌면 1 올린다.
//   schemaVersion    자산 JSON·백업 형식 버전. 대전과 무관(sdk/core/assets.js, sdk/core/backup.js).
//
// 첫 인사(hello) 메시지는 protocolVersion이 달라도 서로 읽을 수 있어야 하므로 **모양이 영구**다:
//   { v:<protocolVersion>, kind:"hello", payload:{ app, gameId, version, compatVersion, protocolVersion } }
// 필드는 추가만 하고, 이 다섯 필드의 이름·뜻은 바꾸지 않는다.

export const PROTOCOL_VERSION = 1;

// games/index.json 한 줄(또는 meta) → 대전 때 교환할 정보
export function compatInfo(entry, app = 'boardarchive') {
  if (!entry || typeof entry.id !== 'string') throw new Error('게임 정보가 없어요');
  return {
    app: String(app),
    gameId: entry.id,
    version: typeof entry.version === 'string' ? entry.version : '',
    compatVersion: compatOf(entry),
    protocolVersion: PROTOCOL_VERSION
  };
}

// 없으면 1. 이상한 값(0, 음수, 소수, 문자열)은 목록 검사(validateCompatFields)에서 잡는다.
export const compatOf = entry => (entry && entry.compatVersion != null ? entry.compatVersion : 1);

const posInt = n => Number.isSafeInteger(n) && n >= 1;

// 상대가 보낸 hello payload가 읽을 수 있는 모양인지
export function isHello(p) {
  return !!p && typeof p === 'object' && !Array.isArray(p) && typeof p.gameId === 'string' && p.gameId.length > 0 && p.gameId.length <= 64
    && posInt(p.compatVersion) && posInt(p.protocolVersion) && (p.version == null || typeof p.version === 'string');
}

// 내 정보와 상대 정보 비교 → { ok, code, update, message, note }
//   code:   'ok' | 'bad-hello' | 'game' | 'protocol' | 'compat'
//   update: 'me' | 'them' | 'both' | null  (누가 업데이트해야 하나)
//   note:   막지는 않지만 알려 줄 것(게임 버전만 다를 때)
export function checkCompat(mine, theirs) {
  if (!isHello(theirs)) return { ok: false, code: 'bad-hello', update: null, message: '상대 앱이 보낸 연결 정보를 읽을 수 없어요. 두 기기 모두 최신으로 업데이트해 주세요.' };
  if (mine.gameId !== theirs.gameId) return { ok: false, code: 'game', update: null, message: `서로 다른 게임이에요(나: ${mine.gameId}, 상대: ${theirs.gameId}). 같은 게임을 골라 주세요.` };
  const who = (a, b) => (a < b ? 'me' : a > b ? 'them' : 'both');
  const say = { me: '내 앱을 업데이트해 주세요.', them: '상대 앱을 업데이트해 주세요.', both: '두 기기 모두 업데이트해 주세요.' };
  if (mine.protocolVersion !== theirs.protocolVersion) {
    const u = who(mine.protocolVersion, theirs.protocolVersion);
    return { ok: false, code: 'protocol', update: u, message: `통신 규격이 달라요(나 ${mine.protocolVersion}, 상대 ${theirs.protocolVersion}). ${say[u]}` };
  }
  if (mine.compatVersion !== theirs.compatVersion) {
    const u = who(mine.compatVersion, theirs.compatVersion);
    return { ok: false, code: 'compat', update: u, message: `게임 규칙 버전이 달라요(나 ${mine.compatVersion}, 상대 ${theirs.compatVersion}). ${say[u]}` };
  }
  const note = mine.version && theirs.version && mine.version !== theirs.version
    ? `게임 버전이 조금 달라요(나 v${mine.version}, 상대 v${theirs.version}). 규칙은 같아서 함께 할 수 있어요.` : null;
  return { ok: true, code: 'ok', update: null, message: '', note };
}

// 이어하기 저장(saveCampaign 기록)을 지금 게임으로 열어도 되나. 저장에 compatVersion이 없으면 1로 본다.
export function canResume(saved, entry) {
  if (!saved || !saved.data) return { ok: false, reason: 'empty' };
  const was = saved.compatVersion != null ? saved.compatVersion : 1, now = compatOf(entry);
  // Splendor COMPLETE adds a separate v2 state without changing classic v1
  // rules. Permit only structurally recognizable classic saves from compat 1.
  const st=saved.data.state;
  if (entry?.id==='splendor' && now===2 && was===1 &&
      (!saved.gameId || saved.gameId==='splendor') &&
      st?.v===1 && Number.isInteger(st.n) && st.n>=2 && st.n<=4 &&
      Number.isInteger(st.humanSeat) && st.humanSeat>=0 && st.humanSeat<st.n &&
      Number.isInteger(st.turn) && st.turn>=0 && st.turn<st.n &&
      !st.over && Array.isArray(st.players) && st.players.length===st.n &&
      Array.isArray(st.table) && st.table.length===3 &&
      Array.isArray(st.decks) && st.decks.length===3 &&
      Array.isArray(st.supply) && st.supply.length===6) return {ok:true};
  if (was !== now) return { ok: false, reason: 'compat', message: `게임 규칙이 바뀌어서(규칙 버전 ${was} → ${now}) 이 저장은 이어할 수 없어요. 지우고 새로 시작해 주세요.` };
  return { ok: true };
}

// games/index.json 검사: 모든 게임에 compatVersion(정수 ≥1)이 있어야 한다. 문제 목록을 돌려준다.
export function validateCompatFields(index) {
  const out = [];
  for (const g of (index && index.games) || []) {
    if (!('compatVersion' in g)) out.push(`${g.id}: compatVersion 없음`);
    else if (!posInt(g.compatVersion)) out.push(`${g.id}: compatVersion은 1 이상의 정수여야 함(${JSON.stringify(g.compatVersion)})`);
    if ('protocolVersion' in g) out.push(`${g.id}: protocolVersion은 게임별이 아니라 앱 전체 값(sdk/core/compat.js PROTOCOL_VERSION)`);
  }
  return out;
}

// 영구 기록용: 이전 목록과 비교해 compatVersion이 내려가면 문제(올리기만 가능)
export function compatRegressions(before, after) {
  const prev = new Map(((before && before.games) || []).map(g => [g.id, compatOf(g)]));
  return ((after && after.games) || []).filter(g => prev.has(g.id) && compatOf(g) < prev.get(g.id)).map(g => `${g.id}: compatVersion ${prev.get(g.id)} → ${compatOf(g)} (내릴 수 없음)`);
}
