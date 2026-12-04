import { SCHEMA, uuid, validateRecord } from './schema.js';
import { deleteCampaign } from './storage.js';

// 판 하나 = 기록 한 줄. 원본만 저장하고 통계는 stats.js에서 계산한다.
// game: {id, version}, seats: [{seat, human, characterId}], result: {ranking:[{seat,rank,score}], summary}
// 협력 게임(result.coop = {won, score?})은 mode:'coop' + outcome으로 따로 기록하고, 경쟁 통계와 섞이지 않는다.
export function buildRecord({ game, seats, result, at = new Date(), slot = null, difficulty = null, takeovers = [] }) {
  const coop = result.coop ? { won: !!result.coop.won, score: result.coop.score ?? null } : null;
  const players = seats.map(s => {
    const who = s.remote ? { seat: s.seat, human: false, remote: true, characterId: null, name: String(s.name || '손님').slice(0, 12) }   // Wi-Fi 손님(캐릭터 아님)
      : { seat: s.seat, human: !!s.human, characterId: s.human ? null : s.characterId };
    const sub=s.remote&&takeovers.find(t=>t.seat===s.seat);
    if(sub){who.substituteId=sub.characterId||null;who.substituteName=String(sub.name||'대타 AI').slice(0,40);}
    if (coop) return { ...who, rank: coop.won ? 1 : 2, score: null };
    const r = result.ranking.find(x => x.seat === s.seat);
    if (!r) throw new Error(`결과에 ${s.seat}번 자리가 없음`);
    return { ...who, rank: r.rank, score: r.score ?? null };
  });
  const rec = { v: SCHEMA.record, id: uuid(), at: at.toISOString(), gameId: game.id, gameVersion: game.version,
    mode: coop ? 'coop' : 'solo', slot, players, summary: result.summary || '' };
  if (coop) { rec.outcome = coop.won ? 'win' : 'lose'; if (coop.score != null) rec.score = coop.score; }
  if (seats.some(s => s.remote)) rec.net = true;   // Wi-Fi 대전 판(선택 필드)
  if (difficulty) rec.difficulty = difficulty;   // 선택 필드(옛 기록엔 없음)
  if (result.detail) rec.detail = result.detail;  // 선택 필드: 게임 전용 기록 보드용 요약(result().detail)
  const errs = validateRecord(rec);
  if (errs.length) throw new Error('기록 형식 오류: ' + errs.join(', '));
  return rec;
}

export async function saveRecord(storage, rec) {
  const errs = validateRecord(rec);
  if (errs.length) throw new Error('기록 형식 오류: ' + errs.join(', '));
  await storage.put('records', rec.id, rec);
  return rec;
}

// A failed record write must never destroy the last recoverable game state.
export async function saveRecordAndClearCampaign(storage, rec, slot = null) {
  await saveRecord(storage, rec);
  if (slot == null) return { cleanupError: null };
  try { await deleteCampaign(storage, rec.gameId, slot); return { cleanupError: null }; }
  catch (cleanupError) { return { cleanupError }; }
}

export async function listRecords(storage) {
  const all = (await storage.all('records')).map(x => x.value);
  all.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.id < b.id ? -1 : 1));
  return all;
}
