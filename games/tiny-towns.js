// Candidate SDK entry. Do not add to the archive registry before rule/contract gates pass.
import {newDraftGame,draftLegalMoves,draftApply,autoDraftResults} from "./tiny-towns-turns.mjs";
import {draftBotChoose} from "./tiny-towns-ai.mjs";
import {viewFor,remoteMoveOK} from "./tiny-towns-network.mjs";
import {mountDraft} from "./tiny-towns-preview.mjs";
export const meta={id:"tiny-towns",name:"타이니 타운",version:"0.1.0",compatVersion:1,players:{min:1,max:6},minutes:45,net:{guests:1,multiGuests:3},autosave:{schema:1},draft:true};
const random=rng=>typeof rng==="function"?rng:typeof rng?.next==="function"?()=>rng.next():Math.random;
export function newGame({players,options={},rng}){
 const mode=options.mode??(players.length===1?"solo":"standard");
 const edition=options.edition??"base";
 const s=newDraftGame({playerCount:players.length,mode,edition,cardIds:options.cardIds??null,monumentEdition:options.monumentEdition??(mode==="solo"?"base":edition),cavern:options.cavern??false,rng:random(rng)});
 s.seats=players.map((p,i)=>p.seat??i);return s;
}
export const currentSeat=s=>s.phase==="over"?-1:s.seats?.[s.seat]??s.seat;
export const isOver=s=>s.phase==="over";
export const legalMoves=draftLegalMoves;
export function applyMove(s,m,rng){const next=draftApply(s,m,random(rng));Object.assign(s,next);return s;}
export function botChoose(s,t={},rng,opts={}){const r=random(rng);if(t.random){const moves=legalMoves(s);return {move:moves[Math.floor(r()*moves.length)],reason:"무작위 성향"};}return draftBotChoose(s,{skill:(t.skill??5)/10,planning:(t.patience??5)/10,risk:(t.risk??5)/10},r);}
export function result(s){const r=autoDraftResults(s),seat=i=>s.seats?.[i]??i;return {ranking:r.ranking?.map(x=>({seat:seat(x.seat),rank:x.rank,score:x.score}))??null,scores:r.scores.map(x=>({seat:seat(x.seat),score:x.score,detail:x.detail,tiny:x.tiny})),...(s.towns.length===1?{mode:"solo"}:{})};}
export function mount(container,ctx){
 const players=ctx.players,guest=ctx.net?.role==="guest";const initialState=guest?null:ctx.resumeState??newGame({players,options:{edition:"base"},rng:ctx.rng});
 return mountDraft(container,{players,initialState,net:ctx.net,rng:random(ctx.rng),art:(g,n)=>(ctx.artAt?.(g)??ctx.art?.(g)??[])[n-1],fx:ctx.fx,delay:ctx.delay,choose:botChoose,result,finish:ctx.finish,onState:s=>ctx.save?.(s)});
}
export {viewFor,remoteMoveOK};
export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,mount,viewFor,remoteMoveOK};
