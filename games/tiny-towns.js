// Candidate SDK entry. Do not add to the archive registry before rule/contract gates pass.
import {newDraftGame,draftLegalMoves,draftApply,autoDraftResults} from "./tiny-towns-turns.mjs";
import {draftBotChoose} from "./tiny-towns-ai.mjs";
import {viewFor,remoteMoveOK} from "./tiny-towns-network.mjs";
import {mountDraft} from "./tiny-towns-preview.mjs";
export const meta={id:"tiny-towns",name:"타이니 타운",version:"0.1.0",compatVersion:1,players:{min:1,max:6},minutes:45,autosave:{schema:1},draft:true};
const random=rng=>typeof rng==="function"?rng:typeof rng?.next==="function"?()=>rng.next():Math.random;
export function newGame({players,options={},rng}){
 const mode=options.mode??(players.length===1?"solo":"standard");
 const edition=options.edition??"base";
 const s=newDraftGame({playerCount:players.length,mode,edition,cardIds:options.cardIds??null,monumentEdition:options.monumentEdition===false?null:(options.monumentEdition??(mode==="solo"?"base":edition==="architects"&&players.length>2?"mixed":edition)),cavern:options.cavern??false,rng:random(rng)});
 s.seats=players.map((p,i)=>p.seat??i);return s;
}
export const currentSeat=s=>s.phase==="over"?-1:s.seats?.[s.seat]??s.seat;
export const isOver=s=>s.phase==="over";
export const legalMoves=draftLegalMoves;
export function applyMove(s,m,rng){const next=draftApply(s,m,random(rng));Object.assign(s,next);return s;}
export function botChoose(s,t={},rng,opts={}){if(s.towns.length>1){const raw=t.skill??5;if(raw>1)t={...t,skill:raw<=3?2:raw<=6?5:raw<=8?8:10};}const r=random(rng);if(t.random){const moves=legalMoves(s);return {move:moves[Math.floor(r()*moves.length)],reason:"무작위 성향"};}return draftBotChoose(s,{skill:(t.skill??5)/10,planning:(t.patience??5)/10,risk:(t.risk??5)/10},r);}
export function result(s){const r=autoDraftResults(s),seat=i=>s.seats?.[i]??i;return {ranking:r.ranking?.map(x=>({seat:seat(x.seat),rank:x.rank,score:x.score}))??null,scores:r.scores.map(x=>({seat:seat(x.seat),score:x.score,detail:x.detail,tiny:x.tiny})),summary:"타이니 타운 정산",...(s.towns.length===1?{mode:"solo"}:{})};}
export function mount(container,ctx){
 const players=ctx.players,guest=ctx.net?.role==="guest";let handle=null,setup=null;
 function start(options,initialState){
  const state=guest?null:initialState??newGame({players,options,rng:ctx.rng});
  setup?.remove();setup=null;handle=mountDraft(container,{players,initialState:state,net:ctx.net,rng:random(ctx.rng),art:(g,n)=>(ctx.artAt?.(g)??ctx.art?.(g)??[])[n-1],fx:ctx.fx,delay:ctx.delay,choose:botChoose,result,finish:ctx.finish,onState:s=>{if(!ctx.net&&!isOver(s))ctx.autosave?.(s);},tokens:ctx.tokens,dialogue:ctx.dialogue,ui:ctx.ui,numbers:ctx.numbers,numberMotion:ctx.numberMotion,avatar:ctx.avatar,standingAvatars:ctx.standingAvatars,readMs:ctx.readMs});
 }
 if(guest||ctx.resumeState)start({},ctx.resumeState);
 else{
  setup=document.createElement("section");setup.style.cssText="display:grid;gap:12px;padding:18px;max-width:460px;margin:auto;color:inherit;font:inherit";
  const title=document.createElement("h3");title.textContent="플레이 방식";setup.append(title);
  const select=(label,items)=>{const l=document.createElement("label"),s=document.createElement("select");l.textContent=label+" ";for(const [v,t] of items){const o=document.createElement("option");o.value=v;o.textContent=t;s.append(o);}l.append(s);setup.append(l);return s;};
  const edition=select("판본",[["base","본판"],["architects","Architects"],["mixed","혼합"]]);
  const mode=select("규칙",players.length===1?[["solo","솔로"]]:[["standard","일반"],["town-hall","타운홀"]]);
  const mon=select("기념물",players.length===1?[["base","본판"],["architects","Architects"],["mixed","혼합"],["none","사용 안 함"]]:[["base","본판"],["mixed","혼합"],...(players.length<=2?[["architects","Architects"]]:[]),["none","사용 안 함"]]);
  edition.onchange=()=>{if(edition.value==="architects")mon.value=players.length<=2?"architects":"mixed";else mon.value=edition.value;};
  const cav=document.createElement("label"),check=document.createElement("input");check.type="checkbox";cav.append(check,document.createTextNode(" 동굴 규칙"));if(players.length>1)setup.append(cav);
  const startButton=document.createElement("button");startButton.textContent="시작";ctx.ui?.role?.(startButton,"button-primary");startButton.onclick=()=>{try{start({edition:edition.value,mode:mode.value,monumentEdition:mon.value==="none"?false:mon.value,cavern:check.checked});}catch(e){startButton.textContent="시작 오류: "+e.message;}};setup.append(startButton);container.append(setup);
  if(ctx.net?.role==="host")ctx.net.publish({setup:true,n:players.length});
 }
 return {destroy(){handle?.destroy();setup?.remove();}};
}
export {viewFor,remoteMoveOK};
export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,mount,viewFor,remoteMoveOK};
