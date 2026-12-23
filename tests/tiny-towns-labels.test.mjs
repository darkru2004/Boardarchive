import test from "node:test";import assert from "node:assert/strict";import {CARDS} from "../games/tiny-towns/tiny-towns-data.mjs";import {CARD_LABELS} from "../games/tiny-towns/tiny-towns-labels.mjs";
test("70 card descriptions",()=>{assert.equal(Object.keys(CARD_LABELS).length,70);for(const c of CARDS)assert.ok(CARD_LABELS[c.id]?.every(Boolean));});
