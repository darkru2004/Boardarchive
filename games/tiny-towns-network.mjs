// Host-only rules. Projection intentionally excludes all resource deck order and other private monuments.
// Use the common ctx.net transport when the production module is registered.
import { draftLegalMoves } from "./tiny-towns-turns.mjs";
const clone=v=>JSON.parse(JSON.stringify(v));
export function viewFor(s,seat){
 if(s.setup)return {setup:true,n:s.n,humanSeat:seat};
 const index=s.seats?s.seats.indexOf(seat):seat;
 if(!Number.isInteger(index)||index<0||index>=s.towns.length)throw Error("Invalid seat");
 const v=clone(s);
 for(let i=0;i<v.towns.length;i++)if(i!==index){const t=v.towns[i];t.monumentOptions=[];if(!t.monumentBuilt)t.monument=null;}
 if(v.deck){if(Array.isArray(v.deck.deck))v.deck.deck=v.deck.deck.map(()=>null);if(Array.isArray(v.deck.discard))v.deck.discard=v.deck.discard.map(()=>null);}
 if(v.seat!==index)v.events=[];
 v.humanSeat=seat;
 return v;
}
export function remoteMoveOK(s,seat,move){
 if(!s||s.phase==="over"||s.seat!==seat||!Number.isInteger(seat)||!move||typeof move!=="object")return false;
 try{return draftLegalMoves(s).some(m=>JSON.stringify(m)===JSON.stringify(move));}catch{return false;}
}
