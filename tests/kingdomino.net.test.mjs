// 킹도미노 정식 Wi-Fi: 공개 뷰, 수 검증, 대기 화면, 종료, 손님 이탈.
import assert from 'node:assert/strict';
import kd from '../games/kingdomino/kingdomino.js';
import { makeRng } from '../sdk/core/rng.js';
import { makeNetHost, makeNetGuest, memoryLinkPair } from '../sdk/core/netplay.js';

const cases = [{ n: 2, duel: false }, { n: 2, duel: true }, { n: 3 }, { n: 4 }];
let games = 0, moves = 0, rejects = 0;
for (const { n, duel } of cases) {
  for (let seed = 0; seed < 200; seed++) {
    const rng = makeRng(seed + 10000 * n), guestSeat = 1 + seed % (n - 1);
    const players = Array.from({ length: n }, (_, seat) => ({
      seat, human: seat === 0, remote: seat === guestSeat, name: 'P' + seat
    }));
    const [a, b] = memoryLinkPair({ async: false });
    const host = makeNetHost({ guests: [{ seat: guestSeat, link: a }], viewFor: kd.viewFor, players });
    const guest = makeNetGuest({ link: b });
    let s = null, result = null;
    guest.on('end', r => { result = r; });
    guest.on('reject', () => rejects++);
    host.onMove((seat, m) => {
      if (!host.isRemote(seat) || !kd._t.remoteMoveOK(s, seat, m)) return false;
      kd.applyMove(s, m); host.publish(s); return true;
    });
    host.publish({ setup: true, n });
    assert.deepEqual(guest.view, { setup: true, humanSeat: guestSeat, n });
    s = kd.newGame({ players, rng, options: { duel, mk: !!(seed % 2), harmony: !!(seed % 3) } });
    host.publish(s);
    while (!kd.isOver(s)) {
      const seat = kd.currentSeat(s), v = guest.view;
      assert.equal(v.humanSeat, guestSeat);
      assert.equal(v.deck.length, s.deck.length);
      assert(v.deck.every(x => x === null), '미공개 덱 노출');
      assert.deepEqual(v.boards, s.boards);
      assert.deepEqual(v.opts, s.opts);
      const legal = kd.legalMoves(s);
      assert(legal.length);
      if (seat === guestSeat) {
        assert.deepEqual(kd.legalMoves(v), legal);
        const rev = host.rev;
        guest.move({ t: 'pick', i: -1 });
        assert.equal(host.rev, rev, '불법 수 허용');
        const m = rng.pick(kd.legalMoves(v));
        assert(kd._t.remoteMoveOK(s, seat, m));
        guest.move(m);
        assert.equal(host.rev, rev + 1);
      } else {
        if (seed % 25 === 0) {
          const rev = host.rev;
          guest.move(legal[0]);
          assert.equal(host.rev, rev, '다른 좌석 수 허용');
        }
        kd.applyMove(s, rng.pick(legal)); host.publish(s);
      }
      moves++;
      assert(moves < 100000);
    }
    host.end(kd.result(s));
    assert.deepEqual(result, kd.result(s));
    assert.deepEqual(kd.result(guest.view), result);
    a.close(); assert(!host.isRemote(guestSeat));
    host.close(); guest.close(); games++;
  }
}
console.log(`킹도미노 Wi-Fi: ${games}판 · ${moves}수 · ${rejects}개 불법/좌석 오류 거절`);
