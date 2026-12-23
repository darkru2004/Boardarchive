import test from "node:test";
import assert from "node:assert/strict";
import { CARDS } from "../games/tiny-towns/tiny-towns-data.mjs";
import { alchemistChoices,bazaarEvent,eventChoices,applyEvent } from "../games/tiny-towns/tiny-towns-effects.mjs";
import { newDraftGame,draftLegalMoves } from "../games/tiny-towns/tiny-towns-turns.mjs";
import { viewFor,remoteMoveOK } from "../games/tiny-towns/tiny-towns-network.mjs";
test("alchemist can waive an off-board cell, never build there",()=>{const b=Array(16).fill(null);b[15]={buildingId:"alchemists-guild"};b[0]="R";b[1]="S";b[2]="S";const m=alchemistChoices(b,CARDS.find(c=>c.id==="abbey"));assert.ok(m.some(x=>x.missing===null&&x.consumed.length===3));assert.ok(m.every(x=>x.target!==x.missing));});
test("bazaar relocation stays on row or column",()=>{const b=Array(16).fill(null);b[0]={buildingId:"bivouac-bazaar",stored:[]};b[1]={buildingId:"cabin"};const e=bazaarEvent(b,1),m=eventChoices(b,e,[]);assert.ok(m.some(x=>x.index===4));assert.ok(!m.some(x=>x.index===5));const n=applyEvent(b,e,m.find(x=>x.index===4&&x.resource==="W")).board;assert.equal(n[0],null);assert.deepEqual(n[4].stored,["W"]);});
test("only own unbuilt monument is visible; other seat actions rejected",()=>{const s=newDraftGame({mode:"standard",playerCount:4,monumentEdition:"mixed",rng:()=>.42});const v=viewFor(s,0);assert.equal(v.towns[0].monumentOptions.length,2);assert.equal(v.towns[1].monumentOptions.length,0);assert.equal(remoteMoveOK(s,1,draftLegalMoves(s)[0]),false);assert.equal(remoteMoveOK(s,0,draftLegalMoves(s)[0]),true);});