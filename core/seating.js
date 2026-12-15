import { traitsFor } from './characters.js';

export const DIFFICULTIES = ['easy', 'normal', 'hard', 'random'];
export const DIFF_LABEL = { easy: '쉬움', normal: '보통', hard: '어려움', random: '무작위' };

// 난이도 = 봇의 실력을 깎는 게 아니라 '앉는 캐릭터'를 고르는 방식.
// 이 게임에서의 실력(skill)으로 줄을 세워 쉬움=하위, 보통=중간, 어려움=상위 구간에서만 뽑는다.
// 구간 크기는 전체의 1/3, 단 필요한 봇 수보다 작아지지 않는다(캐릭터가 적을 때도 앉힐 수 있게).
export function difficultyPool(pool, difficulty, botsNeeded, gameId, rng) {
  if (!difficulty || difficulty === 'random' || pool.length <= botsNeeded) return pool;
  const sk = c => traitsFor(c, gameId).skill;
  const sorted = rng.shuffle(pool).sort((a, b) => sk(a) - sk(b));   // 동점은 무작위
  const size = Math.min(pool.length, Math.max(botsNeeded, Math.ceil(pool.length / 3)));
  // Azul C2: the enlarged roster must not push intermediate bots into the introductory table.
  // Use actual character levels, not a global change or a runtime skill override.
  if (gameId === 'azul') {
    const band = difficulty === 'easy' ? sorted.filter(c => sk(c) <= 3)
      : difficulty === 'normal' ? sorted.filter(c => sk(c) >= 4 && sk(c) <= 7)
      : difficulty === 'hard' ? sorted.filter(c => sk(c) >= 8) : [];
    if (band.length >= botsNeeded) return band;
  }
  const start = difficulty === 'easy' ? 0 : difficulty === 'hard' ? pool.length - size : Math.floor((pool.length - size) / 2);
  return sorted.slice(start, start + size);
}

// 판마다 캐릭터를 랜덤으로 앉힌다. 사람 자리도 랜덤. 퇴역(retired) 캐릭터는 뽑지 않는다.
// pinned: 꼭 앉힐 캐릭터 id (선택), excludeIds: 제외할 id (선택)
// difficulty: 'easy'|'normal'|'hard'|'random' (기본 random), gameId: 실력 보정(gameTweaks) 기준 게임
// guests: Wi-Fi 손님 수(기본 0). 손님 자리는 {human:false, remote:true, guest:<번호>, name, characterId:null} — 봇도 '나'도 아님.
export function drawSeats({ characters, count, rng, pinned = [], excludeIds = [], difficulty = 'random', gameId = null, guests = 0, guestNames = [] }) {
  const botsNeeded = count - 1 - guests;
  const all = characters.filter(c => c.status !== 'retired' && !excludeIds.includes(c.id));
  const pool = all.filter(c => pinned.includes(c.id)).concat(difficultyPool(all.filter(c => !pinned.includes(c.id)), difficulty, Math.max(0, botsNeeded - pinned.length), gameId, rng));
  if (botsNeeded < 0) throw new Error(guests ? '손님이 너무 많아요' : '인원은 1명 이상');
  if (pool.length < botsNeeded) throw new Error(`캐릭터가 부족합니다 (필요 ${botsNeeded}, 보유 ${pool.length})`);
  const pins = pinned.filter(id => pool.some(c => c.id === id)).slice(0, botsNeeded);
  const rest = rng.shuffle(pool.filter(c => !pins.includes(c.id)));
  const ids = rng.shuffle([...pins, ...rest.slice(0, botsNeeded - pins.length).map(c => c.id)]);
  const humanAt = rng.int(count);
  const guestAt = guests ? rng.shuffle(Array.from({ length: count }, (_, i) => i).filter(i => i !== humanAt)).slice(0, guests) : [];
  let k = 0;
  return Array.from({ length: count }, (_, seat) => {
    if (seat === humanAt) return { seat, human: true, characterId: null };
    const g = guestAt.indexOf(seat);
    if (g >= 0) return { seat, human: false, remote: true, guest: g, name: String(guestNames[g] || (guests > 1 ? `손님 ${g + 1}` : '손님')).slice(0, 12), characterId: null };
    return { seat, human: false, characterId: ids[k++] };
  });
}

// 같은 판에 앉은 라이벌 좌석 계산 (targetMode 'rival'용). 캐릭터 상성 relations 사용.
export function rivalSeatsFor(card, seats) {
  const rivals = new Set((card.relations || []).filter(r => r.type === 'rival').map(r => r.id));
  return seats.filter(s => !s.human && !s.remote && rivals.has(s.characterId)).map(s => s.seat);
}

// 같은 판에 앉은, 이 캐릭터가 돕는 자리 [{seat, strength}] (relations의 type 'ally')
export function allySeatsFor(card, seats) {
  const m = new Map((card.relations || []).filter(r => r.type === 'ally').map(r => [r.id, r.strength || 1]));
  return seats.filter(s => !s.human && !s.remote && m.has(s.characterId) && s.characterId !== card.id).map(s => ({ seat: s.seat, strength: m.get(s.characterId) }));
}


// Lobby-only layout. Game seat IDs remain contiguous; remote guest IDs travel with identities.
const humanSeat=s=>!!(s.human||s.remote);
export const canSeparateHumans=(count,humans)=>humans<=1||count>=humans*2;
export function humanAdjacency(seats){
  if(seats.length<2)return 0;
  return seats.reduce((n,s,i)=>n+Number(humanSeat(s)&&humanSeat(seats[(i+1)%seats.length])),0);
}
export function layoutSeats(seats,rng,mode='spread',strict=false){
  const n=seats.length,people=seats.filter(humanSeat),bots=seats.filter(s=>!humanSeat(s)),h=people.length;
  if(strict&&!canSeparateHumans(n,h))throw Error('인간끼리 인접하지 않으려면 AI가 더 필요해요.');
  if(mode==='random'&&!strict)return rng.shuffle(seats).map((s,seat)=>({...s,seat}));
  if(mode==='manual'&&(!strict||!humanAdjacency(seats)))return seats.map((s,seat)=>({...s,seat}));
  let positions=[];
  if(mode==='random'&&strict){
    const valid=[];
    function walk(start,pick){
      if(pick.length===h){if(!pick.includes(0)||!pick.includes(n-1))valid.push(pick);return;}
      for(let i=start;i<n;i++)walk(i+2,[...pick,i]);
    }
    if(h<=1)positions=h?[rng.int(n)]:[];else{walk(0,[]);positions=valid[rng.int(valid.length)];}
  }else{
    const offset=rng.int(n);
    positions=Array.from({length:h},(_,i)=>(offset+Math.floor(i*n/h))%n);
  }
  const ps=rng.shuffle(people),bs=rng.shuffle(bots),at=new Set(positions);
  return Array.from({length:n},(_,seat)=>({... (at.has(seat)?ps.shift():bs.shift()),seat}));
}
export function swapGameSeats(seats,a,b,strict=false){
  if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=seats.length||b>=seats.length)throw Error('잘못된 좌석이에요.');
  const out=seats.map((s,i)=>({...seats[i===a?b:i===b?a:i],seat:i}));
  if(strict&&humanAdjacency(out))throw Error('인간끼리 인접할 수 없어요.');
  return out;
}
