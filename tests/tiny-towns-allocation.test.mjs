import test from "node:test";
import assert from "node:assert/strict";
import {optimizeFeeding} from "../games/tiny-towns/tiny-towns-scoring.mjs";
import {randomDraftCards} from "../games/tiny-towns/tiny-towns-turns.mjs";
import {CARDS} from "../games/tiny-towns/tiny-towns-data.mjs";
test("food allocation maximizes actual points rather than greedily feeding first cottages",()=>{const b=Array(16).fill(null);b[0]={buildingId:"farm"};for(const i of [1,2,3,4,5])b[i]={buildingId:"cottage"};b[6]={buildingId:"temple"};const a=optimizeFeeding(b);assert.equal(a.result.fed.length,4);assert.equal(a.result.entries.find(e=>e.key==="6:temple").points,4);});
test("random draft setup selects one per category and correct edition",()=>{for(const edition of ["base","architects","mixed"]){const cards=randomDraftCards({edition,rng:()=>.42}).map(id=>CARDS.find(c=>c.id===id));assert.equal(new Set(cards.map(c=>c.type)).size,7);assert.ok(cards.every(c=>edition==="mixed"||c.edition===edition));}});