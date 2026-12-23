// 패키지 게임 연결 원본(sdk/src/pkg-link.js) 시험: 우노·폭발 고양이 중계가 같은 코드로 돌고, 방 번호 연결 전에 첫 인사(호환 정보)를 비교한다.
// 가짜 ntfy 서버 + 가짜 iframe(postMessage)로 방장·참가자 앱 두 개를 흉내 낸다.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createRelay, attachBridge, helloCheck, LINKS } from "../sdk/src/pkg-link.js";
import { createRelay as ekRelay } from "../games/exploding-kittens/ek-relay.js";
import { compatInfo } from "../sdk/core/compat.js";
const PORT = 8198;
const srv = spawn(process.execPath, [new URL("./fixtures/fake-ntfy.mjs", import.meta.url).pathname], { env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await new Promise(r => setTimeout(r, 600));
let pass = 0; const ok = async (name, fn) => { await fn(); pass++; console.log("✅", name); };

// 가짜 앱 하나: 부모 창(win) + 게임 iframe(frame). ask(op, payload) = 게임이 앱에 부탁하는 것.
function fakeApp(link, compat) {
  const handlers = new Set(), replies = new Map(); let n = 0;
  const child = { postMessage: d => { const r = replies.get(d[link.reply]); if (r) { replies.delete(d[link.reply]); d.error ? r.reject(Error(d.error)) : r.resolve(d.value); } } };
  const win = { crypto: globalThis.crypto, fetch: globalThis.fetch, AbortController, [link.relayVar]: "http://127.0.0.1:" + PORT,
    addEventListener: (t, f) => handlers.add(f), removeEventListener: (t, f) => handlers.delete(f), navigator: {} };
  const doc = { defaultView: win, getElementById: () => null };
  const frame = { contentWindow: child };
  const detach = attachBridge(frame, doc, link, { compat });
  const ask = (op, payload) => new Promise((resolve, reject) => { const id = "q" + (++n); replies.set(id, { resolve, reject }); for (const h of handlers) h({ source: child, data: { [link.msg]: op, id, payload } }); });
  return { ask, detach };
}

try {
  await ok("옛 이름(ek-relay)도 같은 원본으로 돈다", async () => {
    const win = { crypto: globalThis.crypto, fetch: globalThis.fetch, AbortController, __EK_RELAY: "http://127.0.0.1:" + PORT };
    const A = ekRelay(win), B = createRelay(win, LINKS.ek), room = A.newRoom();
    await A.post(room, "o", "EK1:x"); assert.equal(await B.wait(room, "o", 3000), "EK1:x");
  });
  await ok("우노와 폭발 고양이는 같은 번호라도 서로의 방을 못 본다", async () => {
    const win = { crypto: globalThis.crypto, fetch: globalThis.fetch, AbortController, __EK_RELAY: "http://127.0.0.1:" + PORT, __UNO_RELAY: "http://127.0.0.1:" + PORT };
    const E = createRelay(win, LINKS.ek), U = createRelay(win, LINKS.uno), room = "246802";
    await U.post(room, "o", "UNO1:u"); await assert.rejects(E.wait(room, "o", 900), /찾지 못했어요/);
    assert.equal(await U.wait(room, "o", 3000), "UNO1:u");
  });
  await ok("첫 인사 비교: 같으면 통과, 규칙 버전이 다르면 이유, 읽을 수 없으면 거절, 내 정보가 없으면 검사 안 함", async () => {
    const me = compatInfo({ id: "uno", version: "1.0", compatVersion: 1 }, "ribbon");
    assert.equal(helloCheck(me, JSON.stringify(compatInfo({ id: "uno", version: "1.1", compatVersion: 1 }))).ok, true);
    assert.throws(() => helloCheck(me, JSON.stringify(compatInfo({ id: "uno", version: "2.0", compatVersion: 2 }))), /규칙 버전이 달라요.*내 앱을 업데이트/);
    assert.throws(() => helloCheck(me, "{"), /읽을 수 없어요/);
    assert.equal(helloCheck(null, "{"), null);
  });
  for (const id of ["uno", "ek"]) {
    const link = LINKS[id], gid = id === "uno" ? "uno" : "exploding-kittens", P = link.prefix;
    const info = (app, c = 1) => compatInfo({ id: gid, version: "1", compatVersion: c }, app);
    await ok(`${id}: 같은 버전끼리 방 번호로 연결 코드가 오간다(첫 인사 포함)`, async () => {
      const host = fakeApp(link, info("boardarchive")), guest = fakeApp(link, info("ribbon"));
      const room = await host.ask("relayPut", P + "offer");
      const got = host.ask("relayWait", room);
      assert.equal(await guest.ask("relayGet", room), P + "offer");
      await guest.ask("relayAnswer", { room, code: P + "answer" });
      assert.equal(await got, P + "answer");
      host.detach(); guest.detach();
    });
    await ok(`${id}: 규칙 버전이 다르면 참가자는 코드를 못 받고, 방장도 바로 이유를 본다`, async () => {
      const host = fakeApp(link, info("boardarchive", 2)), guest = fakeApp(link, info("ribbon", 1));
      const room = await host.ask("relayPut", P + "offer");
      const got = host.ask("relayWait", room);
      await assert.rejects(guest.ask("relayGet", room), /규칙 버전이 달라요\(나 1, 상대 2\)\. 내 앱을 업데이트/);
      await assert.rejects(got, /규칙 버전이 달라요\(나 2, 상대 1\)\. 상대 앱을 업데이트/);
      host.detach(); guest.detach();
    });
    await ok(`${id}: 첫 인사가 없는 옛 앱과는 예전처럼 연결된다`, async () => {
      const host = fakeApp(link, null), guest = fakeApp(link, info("ribbon"));
      const room = await host.ask("relayPut", P + "offer");
      const got = host.ask("relayWait", room);
      assert.equal(await guest.ask("relayGet", room), P + "offer");
      await guest.ask("relayAnswer", { room, code: P + "answer" }); assert.equal(await got, P + "answer");
      host.detach(); guest.detach();
    });
  }
  await ok("다른 게임의 코드는 중계에 올리지 않는다", async () => {
    const host = fakeApp(LINKS.uno, null);
    await assert.rejects(host.ask("relayPut", "EK1:offer"), /보낼 수 없는/);
    host.detach();
  });
  console.log(`pkg-link ${pass}/${pass}`);
} finally { srv.kill(); }
