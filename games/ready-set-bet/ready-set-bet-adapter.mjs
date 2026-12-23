import {makeRng} from "../../sdk/core/rng.js";
import {createGame,transition,legalBets,legalVip,publicView,result} from "./ready-set-bet-game.mjs";
import {chooseBet,chooseVip} from "./ready-set-bet-ai.mjs";
export const meta={id:"ready-set-bet",name:"레디 셋 벳",version:"0.1.0",compatVersion:1,players:{min:2,max:8},minutes:30,autosave:{schema:1}};
export function newGame(args){return {...createGame(args),cursor:0,botSeed:Math.floor(args.rng.next()*4294967296)>>>0};}
export const currentSeat=s=>s.phase==="vip"?Math.max(0,s.players.findIndex(p=>p.offer.length)):s.phase==="race"?s.cursor%s.players.length:0;
export const isOver=s=>s.phase==="over";
export function legalMoves(s){
 if(isOver(s))return [];
 if(s.phase==="ready")return [{type:"start"}];
 if(s.phase==="result")return [{type:"continue"}];
 const i=currentSeat(s);
 if(s.phase==="vip")return legalVip(s,i);
 if(s.phase==="race")return s.cursor>=s.players.length?[{type:"roll"}]:[{type:"wait"},...legalBets(s,i)];
 return [];
}
export function applyMove(s,m,rng){
 if(!legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m)))throw Error("illegal move");
 if(m.type==="wait"){s.cursor++;s.revision++;return;}
 const next=transition(s,m,rng);
 next.cursor=m.type==="bet"?s.cursor+1:m.type==="roll"||m.type==="start"||next.phase==="ready"?0:s.cursor;
 Object.assign(s,next);
}
export function botRng(s,seat,salt=0){return makeRng((s.botSeed^Math.imul(s.revision+1,0x9e3779b1)^Math.imul(seat+1,0x85ebca6b)^salt)>>>0);}
export function botChoose(s,traits){
 const ms=legalMoves(s);if(ms.length===1)return {move:ms[0],reason:"forced"};
 const i=currentSeat(s),r=botRng(s,i),v=publicView(s,i);
 const m=s.phase==="vip"?chooseVip(v,i,traits,r):chooseBet(v,i,traits,r);
 return {move:m||ms[0],reason:m?m.type:"wait"};
}
export {result};
