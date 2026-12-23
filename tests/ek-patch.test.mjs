// 폭발 고양이 연결 보강 패치(games/exploding-kittens/ek-patch.js)의 코드 줄이기·QR 만들기 단위 시험. 브라우저 없이 실행.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const G = { btoa, atob, TextEncoder, TextDecoder, console, Math, JSON, parent: null };
G.globalThis = G;
vm.runInNewContext(fs.readFileSync(new URL("../games/exploding-kittens/ek-patch.js", import.meta.url), "utf8"), G);
const { compact, expand, qr, PREFIX } = G.__EK_PATCH;
const SDP = ["v=0","o=- 1 2 IN IP4 127.0.0.1","s=-","t=0 0","a=group:BUNDLE 0","m=application 9 UDP/DTLS/SCTP webrtc-datachannel","c=IN IP4 0.0.0.0",
  "a=candidate:1 1 udp 2113937151 192.168.0.12 54321 typ host","a=candidate:2 1 udp 2113937151 fe80::1 54322 typ host",
  "a=ice-ufrag:AbCd","a=ice-pwd:" + "x".repeat(24),"a=fingerprint:sha-256 " + Array.from({length:32},(_, i)=>i.toString(16).padStart(2,"0").toUpperCase()).join(":"),
  "a=setup:actpass","a=mid:0"].join("\r\n");
const off = compact("offer", SDP);
assert.ok(off.startsWith(PREFIX) && off.length < 260, "짧은 코드");
const back = expand(off, "offer");
assert.equal(back.type, "offer");
assert.match(back.sdp, /192\.168\.0\.12 54321 typ host/);
assert.ok(!back.sdp.includes("fe80"), "링크로컬 주소 제외");
assert.match(back.sdp, /a=ice-ufrag:AbCd/);
assert.throws(() => expand(off, "answer"), /초대 코드/);                       // 종류가 틀리면 거절
assert.throws(() => expand(compact("answer", SDP), "offer"), /응답 코드/);
for (const bad of ["", "hello", "EK1:", "EK1:@@@@", "EK1:" + Buffer.from("[1,2]").toString("base64url"), "x".repeat(30000)]) assert.throws(() => expand(bad, "offer"), undefined, "거절: " + bad.slice(0, 12));
const evil = JSON.stringify([0, "AbCd", "x".repeat(24), Buffer.alloc(32).toString("base64url"), ["1.2.3.4\r\na=evil", 5]]);
assert.throws(() => expand(PREFIX + Buffer.from(evil).toString("base64url"), "offer"), /올바르지/);   // SDP 줄 끼워넣기 방지
const m = qr(off, { ec: "M" });                                                 // QR 구조
const n = m.matrix.length;
assert.ok(n >= 21 && (n - 17) % 4 === 0, "QR 크기 규격");
console.log("ek-patch ok");
