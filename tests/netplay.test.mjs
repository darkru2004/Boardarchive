// 정식 게임 Wi-Fi 대전 공통 기반 시험: 손님 자리(좌석·기록·통계) · 방장/손님 세션(core/netplay.js) · 우노 숨은 정보(viewFor)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { makeNetHost, makeNetGuest, memoryLinkPair } from "../core/netplay.js";
import { drawSeats } from "../core/seating.js";
import { buildPlayers } from "../core/runner.js";
import { buildRecord } from "../core/records.js";
import { validateRecord } from "../core/schema.js";
import { characterStats, computeAchievements } from "../core/stats.js";
import { compatInfo } from "../core/compat.js";
import { makeRng } from "../core/rng.js";
import { guestPlayers } from "../src/netguest.js";
import uno from "../games/uno.js";

const chars = JSON.parse(readFileSync(new URL("../data/characters.json", import.meta.url))).characters
  ?? JSON.parse(readFileSync(new URL("../data/characters.json", import.meta.url)));
const games = JSON.parse(readFileSync(new URL("../games/index.json", import.meta.url)));
const list = Array.isArray(games) ? games : games.games;
const unoEntry = list.find(g => g.id === "uno");
const tick = (n = 5) => new Promise(r => setTimeout(r, n));
let pass = 0; const ok = async (name, fn) => { await fn(); pass++; console.log("  ✅", name); };

console.log("Wi-Fi 공통 기반");
await ok("자리 뽑기: 손님 1명 → 나 1 · 손님 1 · 나머지 봇, 손님 자리는 판마다 무작위", async () => {
  const at = new Set();
  for (let i = 0; i < 60; i++) {
    const seats = drawSeats({ characters: chars, count: 4, rng: makeRng(i), guests: 1 });
    assert.equal(seats.filter(s => s.human).length, 1);
    const g = seats.filter(s => s.remote); assert.equal(g.length, 1);
    assert.equal(g[0].characterId, null); assert.equal(g[0].human, false); assert.equal(g[0].name, "손님");
    assert.equal(seats.filter(s => !s.human && !s.remote && s.characterId).length, 2);
    at.add(g[0].seat);
  }
  assert.equal(at.size, 4);
  assert.throws(() => drawSeats({ characters: chars, count: 2, rng: makeRng(1), guests: 2 }), /손님이 너무 많아요/);
});
await ok("실행 정보: 손님은 봇 아님(이름 '손님', 성향 기본), 라이벌·동료 계산에서 빠짐", async () => {
  const seats = drawSeats({ characters: chars, count: 4, rng: makeRng(3), guests: 1 });
  const ps = buildPlayers(seats, chars, "uno"), g = ps.find(p => p.remote);
  assert.equal(g.name, "손님"); assert.equal(g.human, false); assert.equal(g.characterId, null);
  for (const p of ps) { assert.ok(!p.rivalSeats.includes(g.seat)); assert.ok(!p.allySeats.some(a => a.seat === g.seat)); }
});
await ok("기록: 손님 자리가 있는 판은 형식 통과 + net 표시, 캐릭터 통계·업적에 손님이 끼지 않음", async () => {
  const seats = drawSeats({ characters: chars, count: 3, rng: makeRng(5), guests: 1 });
  const ranking = seats.map((s, i) => ({ seat: s.seat, rank: i + 1, score: 10 - i }));
  const rec = buildRecord({ game: { id: "uno", version: "1.1.0" }, seats, result: { ranking, summary: "x" } });
  assert.deepEqual(validateRecord(rec), []); assert.equal(rec.net, true);
  const g = rec.players.find(p => p.remote); assert.equal(g.characterId, null); assert.equal(g.name, "손님");
  const st = characterStats([rec]); assert.ok(!("null" in st) && !(null in st));
  computeAchievements([rec], JSON.parse(readFileSync(new URL("../data/achievements.json", import.meta.url))).achievements ?? JSON.parse(readFileSync(new URL("../data/achievements.json", import.meta.url))), { activeIds: chars.map(c => c.id), gameIds: ["uno"] });
  assert.ok(validateRecord({ ...rec, players: rec.players.map(p => p.remote ? { ...p, characterId: "x" } : p) }).length > 0);
});

console.log("방장·손님 세션");
function pairSession(compatA = compatInfo(unoEntry), compatB = compatInfo(unoEntry, "ribbon")) {
  const [a, b] = memoryLinkPair();
  const host = makeNetHost({ guests: [{ seat: 1, link: a }], viewFor: (st, seat) => ({ me: seat, hand: st.hands[seat], others: st.hands.map(h => h.length) }), compat: compatA,
    players: [{ seat: 0, name: "방장", remote: true }, { seat: 1, name: "손님", remote: true }, { seat: 2, name: "봇", characterId: "c1" }] });
  const guest = makeNetGuest({ link: b, compat: compatB });
  return { a, b, host, guest };
}
await ok("첫 인사 → 시작 정보 → 자기 자리 화면만(남의 손패는 장수만)", async () => {
  const { host, guest } = pairSession();
  host.publish({ hands: [[1, 2], [3], [4, 5, 6]] });
  await tick(20);
  assert.equal(guest.seat, 1); assert.equal(guest.start.players.length, 3);
  assert.deepEqual(guest.view, { me: 1, hand: [3], others: [2, 1, 3] });
  const ps = guestPlayers(guest.start);
  assert.equal(ps[1].human, true); assert.equal(ps[0].remote, true); assert.equal(ps[0].name, "방장"); assert.equal(ps[2].characterId, "c1");
});
await ok("손님 수: 받아들이면 그대로, 거절·옛 화면 기준이면 reject 후 다시 맞춤", async () => {
  const { b, host, guest } = pairSession();
  const got = []; let rejects = 0;
  host.onMove((seat, m) => { got.push([seat, m]); return m.good === true; });
  guest.on("reject", () => rejects++);
  host.publish({ hands: [[1], [2], [3]] }); await tick(20);
  assert.ok(guest.move({ good: true })); await tick(20);
  assert.deepEqual(got, [[1, { good: true }]]); assert.equal(rejects, 0);
  guest.move({ good: false }); await tick(20); assert.equal(rejects, 1);
  host.publish({ hands: [[1], [2, 9], [3]] }); const old = guest.rev; await tick(20);
  assert.equal(guest.rev, old + 1);
  // 지난 화면 번호로 보낸 수·모양이 이상한 수는 게임까지 가지 않는다
  const n = got.length;
  b.send("move", { rev: old, move: { good: true } }); b.send("move", { rev: guest.rev, move: [1] }); await tick(20);
  assert.equal(got.length, n); assert.equal(rejects, 3);
  assert.equal(guest.move(["배열은 안 됨"]), false);
});
await ok("규칙 버전이 다르면 시작 정보도 화면도 안 감", async () => {
  const { host, guest } = pairSession(compatInfo(unoEntry), compatInfo({ ...unoEntry, compatVersion: 2 }, "ribbon"));
  let seen = null; guest.on("compat", c => { seen = c; });
  host.publish({ hands: [[1], [2], [3]] }); await tick(20);
  assert.equal(guest.start, null); assert.equal(guest.view, null); assert.equal(seen.ok, false); assert.match(seen.message, /규칙 버전/);
  assert.equal(guest.move({ t: 1 }), false);
});
await ok("판 끝 → 손님에게 결과, 연결이 끊기면 그 자리는 더 이상 손님이 아님(봇이 이어감)", async () => {
  const { a, host, guest } = pairSession();
  let res = null, lost = null; guest.on("end", r => { res = r; }); host.on("lost", s => { lost = s; });
  host.publish({ hands: [[1], [2], [3]] }); await tick(20);
  host.end({ ranking: [{ seat: 1, rank: 1, score: 5 }], summary: "끝" }); await tick(20);
  assert.equal(res.summary, "끝"); assert.equal(guest.move({ t: 1 }), false);
  assert.equal(host.isRemote(1), true); a.close(); await tick(5);
  assert.equal(lost, 1); assert.equal(host.isRemote(1), false);
});
await ok("방장 화면이 늦게 열려 손님 첫 인사를 놓쳐도 이어진다", async () => {
  const [a, b] = memoryLinkPair();
  const guest = makeNetGuest({ link: b, compat: compatInfo(unoEntry, "ribbon") });   // 손님 인사가 먼저 가서 사라짐
  await tick(10);
  const host = makeNetHost({ guests: [{ seat: 1, link: a }], viewFor: (st, seat) => ({ seat }), compat: compatInfo(unoEntry), players: [{ seat: 0, name: "방장" }, { seat: 1, name: "손님", remote: true }] });
  host.publish({}); await tick(30);
  assert.equal(guest.seat, 1); assert.deepEqual(guest.view, { seat: 1 });
});
await ok("손님이 나가기 → 방장이 바로 알아챔", async () => {
  const { host, guest } = pairSession(); let lost = null; host.on("lost", (s, why) => { lost = why; });
  host.publish({ hands: [[1], [2], [3]] }); await tick(20);
  guest.close(); await tick(20); assert.equal(lost, "bye");
});

console.log("우노 Wi-Fi");
await ok("우노 화면 정보: 남의 손패·덱·남이 뽑은 카드·+4 반칙 여부·남에게 공개된 손패를 가린다", async () => {
  const rng = makeRng(9);
  for (let g = 0; g < 80; g++) {
    const s = uno.newGame({ players: [{ human: true }, { human: false }, { human: false }], rng });
    let guard = 0;
    while (!uno.isOver(s) && guard++ < 400) {
      for (let seat = 0; seat < 3; seat++) {
        const v = uno.viewFor(s, seat), txt = JSON.stringify(v);
        assert.equal(v.humanSeat, seat);
        v.hands.forEach((h, i) => { assert.equal(h.length, s.hands[i].length); if (i !== seat) assert.ok(h.every(x => x === -1)); else assert.deepEqual(h, s.hands[i]); });
        assert.ok(v.deck.every(x => x === -1)); assert.equal(v.deck.length, s.deck.length);
        if (v.pending) assert.ok(!("illegal" in v.pending));
        for (const e of v.ev) { if (e.k === "draw" && e.seat !== seat) assert.ok(e.ids.every(x => x === -1)); if (e.k === "challenge" && e.seat !== seat) assert.equal(e.hand, null); }
        if (s.turn !== seat && s.drawn != null) assert.equal(v.drawn, -1);
        assert.ok(txt.length < 20000);
      }
      uno.applyMove(s, uno.botChoose(s, { skill: 5 }, rng, {}).move, rng);
    }
  }
});
await ok("손님 화면 정보만으로 둔 수는 진짜 판에서도 합법(2~4인 200판, 손님 자리는 화면만 보고 결정)", async () => {
  for (let n = 2; n <= 4; n++) {
    const rng = makeRng(100 + n);
    for (let g = 0; g < 200; g++) {
      const gs = g % n;
      const s = uno.newGame({ players: Array.from({ length: n }, (_, i) => ({ human: i === 0 })), rng });
      let steps = 0;
      while (!uno.isOver(s)) {
        assert.ok(++steps < 5000, "무한 루프");
        let m;
        if (s.turn === gs) { const v = uno.viewFor(s, gs); m = uno.botChoose(v, { skill: 2 + (g % 8) }, rng, {}).move; assert.ok(uno.legalMoves(s).some(x => JSON.stringify(x) === JSON.stringify(m)) || (m.t === "catch" && uno._t.canCatch(s, gs)), "화면 기준 수가 불법: " + JSON.stringify(m)); }
        else m = uno.botChoose(s, { skill: 5 }, rng, {}).move;
        uno.applyMove(s, m, rng);
      }
    }
  }
});

console.log(`\n합계: ${pass}/${pass} 통과`);

await ok("재대결: 전원 동의, 동일 링크, 이전 경기 수 거절, 세션 반복, 구버전 호환", async () => {
  const pairs=[memoryLinkPair(),memoryLinkPair()];
  const compat=compatInfo(unoEntry);
  const players=[{seat:0,name:"방장",remote:true},{seat:1,name:"A",remote:true},{seat:2,name:"B",remote:true}];
  const makeHost=(round,guests)=>makeNetHost({guests,players,viewFor:(s,seat)=>({seat,n:s.n}),compat,round,rematch:true});
  let host=makeHost(0,pairs.map(([link],i)=>({seat:i+1,link})));
  let guests=pairs.map(([,link])=>makeNetGuest({link,compat,rematch:true}));
  for(let round=0;round<3;round++){
    host.publish({n:round});await tick(25);
    assert.ok(guests.every(g=>g.view.n===round));
    assert.equal(host.setRematchReady(),false);
    let accepted=0;host.onMove(()=>{accepted++;return true;});
    if(round){pairs[0][1].send("move",{rev:host.rev,move:{x:1},round:round-1});await tick(10);assert.equal(accepted,0);assert.ok(guests[0].move({x:1}));await tick(10);assert.equal(accepted,1);}
    host.end({summary:"round "+round});await tick(20);
    assert.ok(host.rematchStatus.supported);
    assert.ok(host.setRematchReady());assert.ok(guests[0].setRematchReady());await tick(10);
    assert.equal(host.commitRematch(),null);
    assert.ok(guests[1].setRematchReady());await tick(10);
    assert.ok(guests[1].setRematchReady(false));await tick(10);
    assert.equal(host.commitRematch(),null);
    assert.ok(guests[1].setRematchReady());await tick(10);
    const fresh=[];guests.forEach((g,i)=>g.on("rematch-start",next=>{assert.ok(g.detach());fresh[i]=makeNetGuest({link:pairs[i][1],compat,rematch:true,round:next});}));
    const transfer=host.commitRematch();assert.equal(transfer.length,2);assert.equal(host.active,false);assert.equal(host.commitRematch(),null);
    await tick(10);assert.equal(fresh.length,2);assert.ok(pairs.every(([l])=>l.ready));host=makeHost(round+1,transfer);guests=fresh;
  }
  host.close();
  const [a,b]=memoryLinkPair(),oldHost=makeHost(0,[{seat:1,link:a}]),oldGuest=makeNetGuest({link:b,compat});
  oldHost.publish({n:1});await tick(20);oldHost.end({summary:"legacy"});await tick(20);
  assert.equal(oldGuest.result.summary,"legacy");assert.equal(oldHost.rematchStatus.supported,false);assert.equal(oldHost.commitRematch(),null);oldHost.close();
});
await ok("재대결: 종료 뒤 참가자 이탈, 남은 참가자 동의로 링크 승계",async()=>{
  const links=[memoryLinkPair(),memoryLinkPair()];
  const compat=compatInfo(unoEntry);
  const host=makeNetHost({guests:links.map(([link],i)=>({seat:i+1,link})),players:[{seat:0},{seat:1,remote:true},{seat:2,remote:true}],compat,rematch:true,viewFor:(s,seat)=>({seat})});
  const guests=links.map(([,link])=>makeNetGuest({link,compat,rematch:true}));
  host.publish({});await tick(20);host.end({summary:"done"});await tick(20);
  guests[1].close();await tick(20);assert.equal(host.rematchStatus.seats.length,1);
  host.setRematchReady();guests[0].setRematchReady();await tick(20);
  const next=host.commitRematch();assert.deepEqual(next.map(x=>x.seat),[1]);assert.ok(next[0].link.ready);next[0].link.close();
});

await ok("재대결 후 재접속: 새 경기 인증·좌석·주사위 설정 유지",async()=>{
 const compat=compatInfo(unoEntry),[a,b]=memoryLinkPair(),oldToken="a".repeat(32),token="b".repeat(32);
 const players=[{seat:0,name:"Host"},{seat:1,name:"Guest",remote:true}];
 const h=makeNetHost({guests:[{seat:1,link:a,resumeToken:token}],players,compat,rematch:true,round:1,options:{diceSpeed:2},viewFor:(s,i)=>({hand:s.hands[i]})});
 const g=makeNetGuest({link:b,compat,rematch:true,round:1});h.publish({hands:[[1],[2]]});await tick(20);assert.equal(g.start.options.diceSpeed,2);assert.equal(g.start.resumeToken,token);assert.deepEqual(g.view,{hand:[2]});
 b.close();await tick(20);const [x,y]=memoryLinkPair();assert.equal(h.reattach(1,x,oldToken),false);assert.ok(h.reattach(1,x,token));const next=makeNetGuest({link:y,compat,rematch:true,round:1});await tick(20);assert.equal(next.seat,1);assert.equal(next.round,1);assert.equal(next.start.options.diceSpeed,2);assert.deepEqual(next.view,{hand:[2]});h.close();
});
