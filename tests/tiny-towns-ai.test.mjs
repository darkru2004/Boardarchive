import test from "node:test";
import assert from "node:assert/strict";
import { newDraftGame,draftLegalMoves,draftApply } from "../games/tiny-towns-turns.mjs";
import { draftBotChoose } from "../games/tiny-towns-ai.mjs";
test("draft bot plays only legal moves through a solo and multiplayer game",()=>{for(const [mode,playerCount] of [["solo",1],["standard",3]]){let v=15;const rng=()=>((v=(Math.imul(v,1664525)+1013904223)>>>0)/4294967296);let s=newDraftGame({mode,playerCount,monumentEdition:mode==="solo"?"base":null,rng});let n=0;while(s.phase!=="over"&&n++<2000){const {move}=draftBotChoose(s,{skill:.7},rng);assert.ok(draftLegalMoves(s).some(m=>JSON.stringify(m)===JSON.stringify(move)));s=draftApply(s,move,rng);}assert.equal(s.phase,"over");}});
