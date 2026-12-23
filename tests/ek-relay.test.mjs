// 방 번호 중계(games/exploding-kittens/ek-relay.js) 시험: 가짜 ntfy 서버로 올리기·기다리기·암호화·잘못된 번호 거절을 확인한다.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createRelay } from "../games/exploding-kittens/ek-relay.js";
const PORT = 8197;
const srv = spawn(process.execPath, [new URL("./fixtures/fake-ntfy.mjs", import.meta.url).pathname], { env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await new Promise(r => setTimeout(r, 600));
try {
  const win = { crypto: globalThis.crypto, fetch: globalThis.fetch, AbortController, __EK_RELAY: "http://127.0.0.1:" + PORT };
  const A = createRelay(win), B = createRelay(win);
  const room = A.newRoom(); assert.ok(A.okRoom(room)); assert.ok(!A.okRoom("12345") && !A.okRoom("abcdef"));
  const waitO = B.wait(room, "o", 5000);                       // 참가자가 먼저 기다려도, 나중에 올라와도 받는다
  await A.post(room, "o", "EK1:offer");
  assert.equal(await waitO, "EK1:offer");
  assert.equal(await B.wait(room, "o", 3000), "EK1:offer");    // 이미 올라와 있으면 바로
  const waitA = A.wait(room, "a", 5000); await B.post(room, "a", "EK1:answer"); assert.equal(await waitA, "EK1:answer");
  const wrong = room === "123456" ? "654321" : "123456";       // 다른 번호로는 못 본다
  await assert.rejects(B.wait(wrong, "o", 800), /찾지 못했어요/);
  const ctl = new AbortController(); const w = A.wait(room, "a", 5000, ctl.signal); ctl.abort(); await assert.rejects(w, /취소/);
  console.log("ek-relay ok");
} finally { srv.kill(); }
