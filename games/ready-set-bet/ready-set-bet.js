import {BoardDrag} from "../../sdk/src/board-drag.js";
import {createCardKit} from "../../sdk/src/card-kit.js";
import {createDicePresenter} from "../../sdk/src/dice-presenter.js";
import {HORSES,PROP_CARDS,EXOTIC_CARDS,VIP_CARDS} from "./ready-set-bet-data.mjs";
import {betTokens,ranking} from "./ready-set-bet-rules.mjs";
import {transition,spotsFor,legalBets,publicView,result} from "./ready-set-bet-game.mjs";
import {chooseBet,chooseVip} from "./ready-set-bet-ai.mjs";
import {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,botRng} from "./ready-set-bet-adapter.mjs";

const COLORS=["#467bdd","#e15a58","#55a16a","#e8b34e","#ae75ce","#e99251","#46b7b7","#e9e3d0"];
const HORSE_COLORS={blue:"#458bd7",orange:"#dd8541",red:"#d2524d",black:"#33363c"};
const hLabel=id=>HORSES.find(h=>h.id===id)?.label||String(id);
const hName=id=>HORSES.find(h=>h.id===id)?.name||hLabel(id);
const hFull=id=>hLabel(id)+" "+hName(id);
const VIP_LABEL={complimentary:"환영 포인트","snake-boxcars":"2·12 보너스",favorite:"선호 경주마","side-bet":"추가 순위 보너스","high-roller":"하이롤러",bold:"대담한 선택","last-minute":"막판 선택",piggyback:"동승 토큰","extra-token":"추가 토큰"};
const EXOTIC_LABEL={"tight-race":"접전","late-start":"늦은 출발","photo-finish":"사진 판정","by-a-nose":"코 차이","blow-out":"압도적 승리"};
const EXOTIC_DESC={"tight-race":"모든 말 6칸 이상","late-start":"2마리 이상 3칸 이하","photo-finish":"3위 결승선 3칸 이내","by-a-nose":"2위 결승선 1칸 차이","blow-out":"2위 결승선 5칸 초과"};
const vipText=c=>({complimentary:"즉시 보너스 포인트","snake-boxcars":"합계 2·12마다 +1",favorite:hName(c.horse)+" 이동마다 +1, 이퀴녹스 우승 시 소멸","side-bet":(c.horses||[]).map(hName).join("·")+" 순위 보너스","high-roller":"우승 칸 색상별 추가 배율",bold:"성공 +2 / 실패 -1","last-minute":"마감 이후에도 배치",piggyback:c.value+" 토큰으로 점유 칸 이용","extra-token":c.value+" 토큰 / 추가 손실 "+c.extraLoss+(c.waiveSpotLoss?" / 칸 손실 면제":"")}[c.kind]||"");
const desc=a=>a.kind==="prop"?hLabel(a.horse)+" > "+a.opponents.map(hLabel).join("·"):a.kind==="exotic"?EXOTIC_LABEL[a.cardId||a.id]:a.kind==="color"?({blue:"파랑",orange:"주황",red:"빨강"}[a.color]||a.color)+" 우승":a.kind==="rank-worse"?"이퀴녹스 5위 이하":hFull(a.horse)+" "+({win:"우승",place:"2위 이내",show:"3위 이내"}[a.kind]||"");
const points=a=>"×"+a.multiplier+(a.loss?" / −"+a.loss:"");
// Keep presentation compatible with cached older rule modules.
const raceSpeed=s=>s.phase==="race"&&Math.max(...Object.values(s.race.positions))<13&&!s.players.some(p=>legalBets(s,p.seat).length>0)?3:1;
export {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result};

export function mount(container,ctx){
 const doc=container.ownerDocument,win=doc.defaultView||globalThis;
 const el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const role=(n,id)=>{ctx.ui?.role?.(n,id);return n;};
 const root=el("section","g-rsb"),style=el("style");style.textContent=CSS;
 const art=(group,index=0)=>{try{const v=ctx.artAt?.(group)?.[index];return typeof v==="string"&&v.length?v:null;}catch(e){console.warn("RSB optional art",group,e);return null;}};
 const paint=(node,url)=>{if(url){node.style.backgroundImage=`url(${JSON.stringify(url)})`;node.style.backgroundSize="100% 100%";}};
 paint(root,art("bg"));
 const links=["card-kit.css","card-hand.css","card-zones.css","card-adapters.css","token-engine.css","board-interaction.css"].map(name=>{const l=el("link");l.rel="stylesheet";l.href=new URL("../../sdk/src/"+name,import.meta.url).href;return l;});
 container.append(...links,style,root);
 let s=ctx.resumeState?.botSeed!==undefined&&ctx.resumeState.players?.length===ctx.players.length?JSON.parse(JSON.stringify(ctx.resumeState)):newGame({players:ctx.players,rng:ctx.rng});
 const me=ctx.players.findIndex(p=>p.human);const human=me<0?0:me;
 const fx=ctx.fx?.scope?.(root)||ctx.fx;
 let dead=false,finished=false,chosen=null,tab="normal",rollTimer=null,botTimer=null,botTick=0,drag=null,tokens=null,tokenRevision=0,cardRevision=0,cardKey="",boardKey="",roundKey="",lastDiceKey="",paused=false;
 const fast=ctx.delay?.(100)===5;
 const delay=(ms)=>ctx.delay?.(ms)??ms;
 const seats=el("div","rsb-seats"),hud=role(el("div","rsb-hud"),"panel-standard"),status=el("strong","rsb-status"),dice=el("div","rsb-dice"),fallback=el("span","rsb-fallback"),race=el("div","rsb-race"),tabs=el("div","rsb-tabs"),normal=el("div","rsb-normal"),special=el("div","rsb-special"),cardZone=el("div","rsb-cards"),specialSpots=el("div","rsb-special-spots"),board=el("div","rsb-board"),footer=role(el("div","rsb-footer"),"panel-standard"),tray=el("div","rsb-tray"),msg=el("div","rsb-msg"),action=role(el("button","rsb-action"),"button-primary"),pause=role(el("button","rsb-pause","일시정지"),"button-secondary"),modal=role(el("div","rsb-overlay"),"panel-modal"),modalTitle=el("strong","rsb-modal-title"),modalCards=el("div","rsb-modal-cards"),modalDetail=el("div","rsb-modal-detail"),modalButton=role(el("button","rsb-next"),"button-primary");
 const ownSeat=el("div","rsb-own-seat"),ownControls=el("div","rsb-own-controls");
 const horseOverlay=el("div","rsb-horse-overlay"),horsePanel=el("div","rsb-horse-panel"),speedLabel=el("span","rsb-speed");horseOverlay.hidden=true;horseOverlay.append(horsePanel);horseOverlay.onclick=e=>{if(e.target===horseOverlay)horseOverlay.hidden=true;};
 let moveMessage="",speed=1;
 dice.append(fallback);hud.append(status,dice,speedLabel,pause);special.append(cardZone,specialSpots);board.append(normal,special);ownControls.append(msg,tray,action);footer.append(ownSeat,ownControls);seats.style.setProperty("--opponents",String(s.players.length-1));root.dataset.seats=String(s.players.length);modal.append(modalTitle,modalCards,modalDetail,modalButton);root.append(seats,hud,race,tabs,board,footer,modal,horseOverlay);modal.hidden=true;
 const anchors=new Map(),seatNodes=[],horseNodes=new Map(),spotNodes=new Map(),trayNodes=new Map(),speechNodes=[];
 function anchor(id,n){anchors.set(id,n);return n;}
 function button(text,fn){const b=el("button","",text);b.type="button";b.onclick=fn;return b;}
 function openHorse(h){
  if(s.phase==="result"||s.phase==="vip"||s.phase==="over")return;
  const ways=h.id===3||h.id===11?3:6-Math.abs(7-h.id);
  const title=el("strong","rsb-horse-title",h.label+" · "+h.name);title.style.borderColor=HORSE_COLORS[h.color];
  const close=button("닫기",()=>{horseOverlay.hidden=true;});close.className="rsb-horse-close";
  horsePanel.replaceChildren(title,el("div","", "이동 확률 "+ways+"/36 ("+(ways/36*100).toFixed(2)+"%)"),el("div","","기본 이동 1칸 · 연속 발동 두 번째마다 "+(1+h.bonus)+"칸"),el("div","",h.bonus?"추가 이동 +"+h.bonus+"칸":"연속 추가 이동 없음"),el("div","","현재 "+s.race.positions[h.id]+"칸 · "+ranking(s.race.positions)[h.id]+"위"),el("small","","주사위 합계 "+h.label+" · 경주는 계속 진행돼"),close);
  horseOverlay.hidden=false;
 }
 function labelStatus(){return s.phase==="race"?(s.race.closed?"선택 마감":"선택 가능"):s.phase==="ready"?"출발 준비":s.phase==="vip"?"VIP 선택":s.phase==="result"?"경주 종료":"최종 결과";}
 for(const p of s.players){
  const n=role(el("div","rsb-seat"),"panel-player"),av=el("div","rsb-avatar"),name=el("span","rsb-name",p.name),score=role(el("b","rsb-score"),"counter-score");
  n.style.setProperty("--seat-color",COLORS[p.seat]);const avatar=ctx.avatar?.(p.seat,"css");if(avatar)av.append(avatar);else av.textContent=p.name.slice(0,1);const speech=el("span","rsb-speech");speech.hidden=true;const info=el("div","rsb-seat-info");info.append(name,score);n.append(av,info,speech);if(p.seat===human){n.classList.add("rsb-self");ownSeat.append(n);}else seats.append(n);seatNodes.push(score);speechNodes.push(speech);
 }
 for(const h of HORSES){
  const row=el("div","rsb-lane"),label=el("b","rsb-horse-label"),track=el("div","rsb-track");label.append(el("span","rsb-horse-no",h.label),el("span","rsb-horse-name",h.name));label.title=h.label+" "+h.name;label.tabIndex=0;label.setAttribute("role","button");label.onclick=()=>openHorse(h);label.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openHorse(h);}};
  label.style.background=HORSE_COLORS[h.color];const cells=[];
  for(let j=0;j<=15;j++){const c=el("div","rsb-cell");if(j===10)c.classList.add("rsb-redline");if(j===15)c.classList.add("rsb-finish");anchor("horse-"+h.id+"-"+j,c);track.append(c);cells.push(c);}
  paint(track,art("track"));row.append(label,track);race.append(row);horseNodes.set(h.id,cells);
 }
 const vipZone=el("div","rsb-vip-zone");board.append(vipZone);paint(board,art("felt"));const normalTab=button("일반",()=>setTab("normal")),specialTab=button("특수·상대 순위",()=>setTab("special")),vipTab=button("내 VIP",()=>setTab("vip"));tabs.append(normalTab,specialTab,vipTab);
 function setTab(v){tab=v;normal.hidden=v!=="normal";special.hidden=v!=="special";vipZone.hidden=v!=="vip";vipTab.classList.toggle("rsb-on",v==="vip");normalTab.classList.toggle("rsb-on",v==="normal");specialTab.classList.toggle("rsb-on",v==="special");kit?.refreshLayout();}
 function makeSpot(a,parent){
  const b=el("button","rsb-spot"),label=el("span","rsb-spot-label",a.kind==="show"||a.kind==="place"||a.kind==="win"?"×"+a.multiplier:desc(a)+" ×"+a.multiplier),loss=el("small","rsb-loss",a.loss?"−"+a.loss:""),chip=anchor("spot-"+a.id,el("span","rsb-chip-anchor"));
  b.type="button";b.dataset.spot=a.id;b.title=(a.kind==="prop"?hFull(a.horse)+" > "+a.opponents.map(hFull).join(" · "):desc(a))+" "+points(a);b.setAttribute("aria-label",b.title);b.append(label,loss,chip);b.onclick=()=>{if(chosen)place(chosen,a.id);};parent.append(b);spotNodes.set(a.id,{b,chip});return b;
 }
 function buildBoard(){
  if(roundKey===String(s.round))return;
  for(const id of spotNodes.keys())anchors.delete("spot-"+id);spotNodes.clear();normal.replaceChildren();specialSpots.replaceChildren();
  const header=el("div","rsb-matrix");header.append(el("span","","말"),el("span","rsb-col2","3위 이내"),el("span","rsb-col2","2위 이내"),el("span","rsb-col3","우승"));normal.append(header);
  const all=spotsFor(s);
  for(const h of HORSES){
   const row=el("div","rsb-matrix"),n=el("b","rsb-board-horse");n.append(el("span","rsb-horse-no",h.label),el("span","rsb-horse-name",h.name));n.title=h.label+" "+h.name;n.tabIndex=0;n.setAttribute("role","button");n.onclick=()=>openHorse(h);n.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openHorse(h);}};n.style.background=HORSE_COLORS[h.color];row.append(n);for(const a of all.filter(a=>a.horse===h.id&&a.column!==undefined))makeSpot(a,row);normal.append(row);
  }
  const color=el("div","rsb-color");for(const a of all.filter(a=>a.kind==="color"||a.kind==="rank-worse"))makeSpot(a,color);normal.append(color);
  for(const a of all.filter(a=>a.kind==="prop"||a.kind==="exotic"))makeSpot(a,specialSpots);
  roundKey=String(s.round);
 }
 function rebuildTray(){
  const owned=betTokens(s.players.length,s.players[human].vip);
  tray.style.setProperty("--rsb-tokens",String(owned.length));const key=owned.map(t=>t.id).join("|");
  if(boardKey===key)return;for(const id of trayNodes.keys())anchors.delete("tray-"+id);trayNodes.clear();tray.replaceChildren();
  for(const t of owned){const b=el("button","rsb-token"),a=anchor("tray-"+t.id,el("span","rsb-chip-anchor"));b.type="button";b.dataset.token=t.id;b.title="토큰 "+t.value;b.append(a);b.onclick=()=>{if(b.disabled)return;chosen=chosen===t.id?null:t.id;render(false);};tray.append(b);trayNodes.set(t.id,b);}
  boardKey=key;
 }
 const tokenDefs=[...HORSES.map(h=>({type:"horse-"+h.id,kind:"miniature",label:h.label+" "+h.name,size:12,artKey:"horse-"+h.id,material:"wood",fallback:{shape:"pawn",color:HORSE_COLORS[h.color],glyph:h.label}})),...s.players.flatMap(p=>[2,3,4,5,6,7].map(v=>({type:"chip-"+p.seat+"-"+v,kind:"chip",label:p.name+" "+v,size:23,artKey:art("bet-chip")?"bet-chip":"token-chip-casino",tint:art("bet-chip")?"none":"resource",material:"plastic",fallback:{shape:"circle",color:COLORS[p.seat],glyph:String(v)}})))];
 try{tokens=ctx.tokens?.mount?.(root,{definitions:tokenDefs,resolveAnchor:l=>anchors.get(l.zoneId),resolveArt:(id)=>id.startsWith("horse-")?art("horses",["blue","orange","red","black"].indexOf(HORSES.find(h=>"horse-"+h.id===id)?.color)):id==="bet-chip"||id==="token-chip-casino"?art("bet-chip"):null,onDiagnostic:code=>console.warn("RSB token",code)})||null;}catch(e){console.warn("RSB tokens",e);}
 function syncTokens(){
  const zones=[],entries=[];const add=(z,t)=>{zones.push({id:z,layout:"single"});if(t)entries.push({...t,quantity:1,visibility:"public",location:{zoneId:z,slot:0},interactive:false});};
  for(const h of HORSES)add("horse-"+h.id+"-"+s.race.positions[h.id],{id:"horse-"+h.id,type:"horse-"+h.id});
  const own=betTokens(s.players.length,s.players[human].vip),used=new Set(s.bets.filter(b=>b.seat===human).map(b=>b.tokenId));
  for(const t of own)if(!used.has(t.id))add("tray-"+t.id,{id:"chip-"+human+"-"+t.id,type:"chip-"+human+"-"+t.value,owner:human});
  for(const [id] of spotNodes){const bs=s.bets.filter(b=>b.spotId===id);if(!bs.length)continue;const z="spot-"+id;zones.push({id:z,layout:"compact"});bs.forEach((b,i)=>{const t=betTokens(s.players.length,s.players[b.seat].vip).find(t=>t.id===b.tokenId);if(t)entries.push({id:"chip-"+b.seat+"-"+t.id,type:"chip-"+b.seat+"-"+t.value,quantity:1,owner:b.seat,visibility:"public",location:{zoneId:z,slot:i},interactive:false});});}
  let ok=false;try{ok=!!tokens?.setView({revision:++tokenRevision,zones,tokens:entries},{animate:false})?.applied;}catch(e){console.warn(e);}
  for(const n of anchors.values())n.querySelectorAll(".rsb-token-fallback").forEach(x=>x.remove());
  for(const n of anchors.values())n.querySelectorAll(".rsb-chip-value").forEach(x=>x.remove());
  const chipArt=art("bet-chip");
  function decorateChip(node,t,visual=node){
   const value=Number(t.type.split("-").at(-1)),numberArt=art("chip-number",value-1);
   node.classList.toggle("rsb-premium-chip",!!chipArt);node.style.setProperty("--rsb-chip-owner",COLORS[t.owner]);
   if(chipArt){visual.style.backgroundImage="url("+JSON.stringify(chipArt)+")";visual.classList.add("rsb-premium-face");}
   const label=el("span","rsb-chip-value");
   if(numberArt){const img=el("img","rsb-chip-number");img.alt=String(value);img.draggable=false;img.onerror=()=>{label.textContent=String(value);};img.src=numberArt;label.append(img);}else label.textContent=String(value);
   if(chipArt||numberArt)node.classList.add("rsb-art-number");
   visual.append(label);
  }
  if(ok){const byId=new Map(entries.map(t=>[t.id,t]));for(const n of anchors.values())for(const node of n.querySelectorAll(".ba-token")){if(!node.closest(".rsb-chip-anchor"))continue;const t=byId.get(node.dataset.tokenId);if(!t||!t.type.startsWith("chip-"))continue;try{decorateChip(node,t,node.querySelector(".ba-token-visual")||node);}catch(e){console.warn("RSB chip decoration",e);node.classList.remove("rsb-art-number","rsb-premium-chip");}}}
  if(!ok)for(const t of entries){const n=anchors.get(t.location.zoneId),d=tokenDefs.find(d=>d.type===t.type);if(n&&d){const x=el("span","rsb-token-fallback",d.fallback.glyph);x.style.backgroundColor=d.fallback.color;n.append(x);if(t.type.startsWith("chip-")){try{decorateChip(x,t);if(chipArt||art("chip-number",Number(d.fallback.glyph)-1)){for(const n of [...x.childNodes])if(n.nodeType===3)n.remove();}}catch(e){x.textContent=d.fallback.glyph;console.warn("RSB fallback chip",e);}}}}
 }
 const allCards=[...PROP_CARDS.map(c=>({...c,kind:"prop"})),...EXOTIC_CARDS.map(c=>({...c,kind:"exotic"})),...VIP_CARDS];
 const cardName=c=>c.kind==="prop"?desc(c):c.kind==="exotic"?EXOTIC_LABEL[c.id]:VIP_LABEL[c.kind];
 const cardBody=c=>c.kind==="prop"?hName(c.horse)+" > "+c.opponents.map(hName).join("·")+" / "+points(c):c.kind==="exotic"?EXOTIC_DESC[c.id]+" · "+points(c):vipText(c);
 const definitions=allCards.map(c=>({id:c.id,label:cardName(c),aspect:{width:5,height:7},renderer:"custom",material:"glare"}));
 const vipKinds=["complimentary","snake-boxcars","favorite","side-bet","high-roller","bold","last-minute","piggyback","extra-token"];const vipFrames=[0,1,2,3,4,3,5,6,7];
 const factories=Object.fromEntries(allCards.map(c=>[c.id,()=>{const n=el("div","rsb-card-face");const vi=vipKinds.indexOf(c.kind),ei=EXOTIC_CARDS.findIndex(x=>x.id===c.id);const frame=c.kind==="prop"?art("prop-frame"):c.kind==="exotic"?art("exotic-frame"):art("vip-frame",vipFrames[vi]);if(frame){paint(n,frame);n.classList.add(c.kind==="prop"||c.kind==="exotic"?"rsb-dark-card":"rsb-vip-card");}n.append(el("b","",cardName(c)));const icon=c.kind==="exotic"?art("exotic-icon",ei):vi>=0?art("vip-icon",vi):null;if(icon){const img=el("img","rsb-card-icon");img.src=icon;img.alt="";n.append(img);}n.append(el("span","",cardBody(c)));return n;}]));
 const kit=createCardKit({root,definitions,factories,numbers:ctx.numbers,numberMotion:ctx.numberMotion,fx,fxOwner:"game",onIntent(intent){
  if(intent.type!=="activate")return;const id=intent.cardIds[0];
  if(intent.zoneId==="offer")commit({type:"vip",seat:human,cardId:id});
  else if(intent.zoneId==="special"&&chosen&&s.props.some(c=>c.id===id))place(chosen,id);
 },onError:e=>console.warn("RSB card kit",e)});
 kit.mountZone(cardZone,{id:"special",heightLimit:()=>Math.max(50,cardZone.clientHeight)});
 kit.mountZone(modalCards,{id:"offer",heightLimit:()=>180});kit.mountZone(vipZone,{id:"owned",heightLimit:()=>Math.max(100,vipZone.clientHeight)});
 function syncCards(){
  const offered=s.phase==="vip"?s.players[human].offer:[],specials=[...s.props,...s.exotics];
  const owned=s.players[human].vip;const key=JSON.stringify([specials.map(c=>c.id),offered.map(c=>c.id),owned.map(c=>c.id)]);
  if(key===cardKey)return;
  const v=(c,selectable)=>({id:c.id,face:"front",definitionId:c.id,selectable});
  if(kit.setView({revision:++cardRevision,fullSync:true,zones:[
   {id:"special",label:"특수 카드",role:"market",layout:"row",selection:"single",inspect:"front",cards:specials.map(c=>v(c,true)),minCardPx:28,preferredCardPx:56,gap:3,padding:0,lift:0},
   {id:"offer",label:"VIP 카드 선택",role:"hand",layout:"row",selection:"single",inspect:"front",cards:offered.map(c=>v(c,true)),minCardPx:64,preferredCardPx:120,gap:8,padding:2,lift:0},
   {id:"owned",label:"보유 VIP",role:"collection",layout:"row",selection:"none",inspect:"front",cards:owned.map(c=>v(c,false)),minCardPx:60,preferredCardPx:110,gap:5,padding:2,lift:0}
  ]}))cardKey=key;
 }
 const dialogue=ctx.dialogue?.createDisplay?.({readMs:ctx.readMs,onChange:(seat,line)=>{const n=speechNodes[seat];if(n){n.textContent=line||"";n.hidden=!line;}}});
 const presenter=createDicePresenter({ctx:{...ctx,diceSpeed:2},fx,surface:"felt",height:"24px",name:"경주 주사위",engine:"v4"});
 function syncDice(animate){const values=s.race.dice||[];const key=s.round+":"+s.race.rolls;if(key===lastDiceKey)return;lastDiceKey=key;fallback.replaceChildren();for(const v of values){const n=el("span","rsb-die");n.textContent=["","⚀","⚁","⚂","⚃","⚄","⚅"][v];fallback.append(n);}if(values.length)presenter.attach(fallback,values.map((result,id)=>({id,type:"d6",result,color:"#eee5cb",ink:"#242623",style:"pips",material:"resin"})),{key,animate:animate&&speed===1,label:values.join(" + ")});else presenter.attach(fallback,[],{key});}
 function valid(tokenId,spotId){return s.phase==="race"&&!paused&&legalBets(s,human).some(m=>m.tokenId===tokenId&&m.spotId===spotId);}
 function place(tokenId,spotId){if(!valid(tokenId,spotId))return false;chosen=null;return commit({type:"bet",seat:human,tokenId,spotId});}
 drag=BoardDrag.mount(root,{selector:"[data-token]",keyboard:false,threshold:9,touchLift:0,enabled:()=>!dead&&!paused&&s.phase==="race",revision:()=>s.round,targetRevision:()=>s.revision,source:n=>n.disabled?null:{id:n.dataset.token},target:p=>{const n=BoardDrag.hitDOM(root,p,"[data-spot]");return n?{id:n.dataset.spot}:null;},validate:(d,t)=>valid(d.id,t.id),ghost:(_d,n)=>BoardDrag.visualClone(n),commit:(d,t)=>place(d.id,t.id),onError:e=>console.warn("RSB drag",e)});
 const signed=n=>(n>0?"+":"")+n;
 function renderSettlement(last){
  modalDetail.replaceChildren();const mine=last.summary.find(p=>p.seat===human);if(!mine)return;
  const line=(label,detail,value)=>{const row=el("div","rsb-settle-row"),col=el("div","rsb-settle-label");col.append(el("b","",label));if(detail)col.append(el("small","",detail));const amount=el("strong",value<0?"rsb-minus":value>0?"rsb-plus":"",signed(value)+"점");row.append(col,amount);modalDetail.append(row);};
  line("경주 시작 점수",mine.complete===false?"이전 저장분은 정산 직전 기준":"",mine.scoreBefore);
  const ranks=ranking(last.positions);const winners=HORSES.filter(h=>ranks[h.id]<=3).sort((a,b)=>ranks[a.id]-ranks[b.id]);modalDetail.append(el("div","rsb-places",winners.map(h=>ranks[h.id]+"위 "+h.name).join(" · ")));
  if(mine.liveBonus)line("경주 중 VIP 보너스","2·12 주사위",mine.liveBonus);
  for(const b of mine.results){
   const spot=b.spot||spotsFor(s).find(a=>a.id===b.spotId),token=b.token||betTokens(s.players.length,s.players[human].vip).find(t=>t.id===b.tokenId);
   const label=spot?desc(spot):b.spotId;
   const base=spot&&token?(b.won?token.value*spot.multiplier:-(token.waiveSpotLoss?0:spot.loss)-(token.extraLoss||0)):b.delta;
   const bonus=b.delta-base;
   const detail=spot&&token?(b.won?token.value+" × "+spot.multiplier:(token.waiveSpotLoss?"칸 손실 면제":"칸 손실 "+(spot.loss||0))+(token.extraLoss?" · 추가 손실 "+token.extraLoss:""))+(bonus?" · VIP "+signed(bonus):""):"";
   line((b.won?"성공 · ":"실패 · ")+label,detail,b.delta);
  }
  if(!mine.results.length)modalDetail.append(el("small","","배치한 칩 없음"));
  if(mine.awardCards){for(const a of mine.awardCards){if(a.kind==="favorite"||a.kind==="side-bet")line("VIP · "+VIP_LABEL[a.kind],a.kind==="favorite"&&last.winner===7?"이퀴녹스 우승으로 보너스 소멸":"",a.delta);}}else if(mine.awards)line("VIP 보너스","",mine.awards);
  if(mine.floorAdjustment)line("0점 하한 보정","점수는 0점 미만으로 내려가지 않음",mine.floorAdjustment);
  line("최종 누적 점수","이번 경주 "+signed(mine.score-mine.scoreBefore)+"점",mine.score);
  modalDetail.append(el("div","rsb-other-results",last.summary.filter(p=>p.seat!==human).map(p=>s.players[p.seat].name+" "+p.score+"점").join(" · ")));
 }
 function render(animate=false){
  if(dead)return;buildBoard();rebuildTray();syncCards();
  speed=raceSpeed(s);status.textContent=s.round+"/4 · "+labelStatus();speedLabel.hidden=s.phase!=="race";speedLabel.textContent=speed+"×";pause.hidden=s.phase!=="race";pause.textContent=paused?"재개":"일시정지";
  for(const p of s.players){const n=seatNodes[p.seat];if(n.textContent!==String(p.score)){if(ctx.numberMotion?.set)ctx.numberMotion.set(n,p.score,{tier:"text",image:false});else n.textContent=String(p.score);}}
  const legal=s.phase==="race"&&!paused?legalBets(s,human):[],allowed=new Set(legal.filter(m=>m.tokenId===chosen).map(m=>m.spotId)),usable=new Set(legal.map(m=>m.tokenId));
  if(chosen&&!usable.has(chosen))chosen=null;
  for(const [id,{b}] of spotNodes){b.classList.toggle("rsb-legal",allowed.has(id));const count=s.bets.filter(x=>x.spotId===id).length;b.classList.toggle("rsb-occupied",count>0);b.classList.toggle("rsb-double",count>1);b.disabled=!!chosen&&!allowed.has(id);}
  for(const [id,b] of trayNodes){b.disabled=!usable.has(id);b.classList.toggle("rsb-picked",chosen===id);}
  msg.textContent=paused?"일시정지":s.phase==="race"?(chosen?"배치할 칸을 선택":(speed===3?"베팅 종료 · 3배속":legal.length?"토큰을 선택하거나 드래그":"베팅 종료")+(moveMessage?" · "+moveMessage:"")):"경주 결과와 VIP는 자동 진행에 맞춰 표시";
  action.hidden=s.phase!=="ready";action.textContent="경주 출발";
  modal.hidden=!["vip","result","over"].includes(s.phase);modalCards.hidden=s.phase!=="vip";modalButton.hidden=!["result","over"].includes(s.phase);
  if(s.phase==="result"||s.phase==="over"){const last=s.history.at(-1);modalTitle.textContent=hFull(last.winner)+" 우승";renderSettlement(last);modalButton.textContent=s.phase==="over"?"최종 기록 저장":s.round===4?"최종 결과":"다음 경주";}
  if(s.phase==="vip"){modalTitle.textContent="VIP 1장 선택";modalDetail.textContent=s.players[human].offer.length?"다음 경주부터 적용":"다른 참가자 선택 중";}
  setTab(tab);syncTokens();syncDice(animate);
 }
 function clearTimers(){if(rollTimer!==null)win.clearTimeout(rollTimer);if(botTimer!==null)win.clearTimeout(botTimer);rollTimer=botTimer=null;}
 function schedule(){
  if(dead||paused||doc.hidden)return;
  if(s.phase==="race"){
   if(rollTimer===null)rollTimer=win.setTimeout(()=>{rollTimer=null;commit({type:"roll"});},delay(Math.round(2300/raceSpeed(s))));
   if(botTimer===null&&raceSpeed(s)===1&&s.players.some(p=>!ctx.players[p.seat].human&&legalBets(s,p.seat).length))botTimer=win.setTimeout(botStep,delay(300));
  }else if(s.phase==="vip"&&botTimer===null)botTimer=win.setTimeout(botStep,delay(450));
 }
 function botStep(){
  botTimer=null;if(dead||paused||doc.hidden)return;
  const candidates=s.players.filter(p=>!ctx.players[p.seat].human);
  if(candidates.length){
   const p=candidates[botTick++%candidates.length],v=publicView(s,p.seat),traits=ctx.players[p.seat].traits||{skill:5},rng=botRng(s,p.seat,botTick);
   const a=s.phase==="vip"?chooseVip(v,p.seat,traits,rng):s.phase==="race"?chooseBet(v,p.seat,traits,rng):null;
   if(a)commit(a);
  }schedule();
 }
 function commit(a){
  if(dead||paused||finished)return false;const before=s;
  try{s=transition(s,a,ctx.rng);}catch(e){console.warn("RSB rejected",e.message);return false;}
  if(before.phase!==s.phase){clearTimers();chosen=null;horseOverlay.hidden=true;}
  if(a.type==="start")moveMessage="";if(a.type==="roll"){const h=s.race.previous,delta=s.race.positions[h]-before.race.positions[h];moveMessage=hName(h)+" +"+delta+"칸"+(delta>1?" 가속!":"");}
  if(s.phase==="race"&&raceSpeed(before)!==raceSpeed(s))clearTimers();
  ctx.autosave?.(s);render(a.type==="roll");
  if(a.type==="bet"){fx?.sfx?.("chip");if(a.seat!==human){const line=ctx.dialogue?.say?.(a.seat,"play",{eventId:"rsb-"+s.revision});if(line)dialogue?.show(a.seat,line);}}
  if(s.phase==="result"&&before.phase!==s.phase){fx?.play?.("win",{el:race,eventId:"rsb-race-"+s.round});for(const p of s.players){const d=p.score-before.players[p.seat].score;if(d)ctx.numberMotion?.popup?.(seatNodes[p.seat],d,{kind:"score",art:true,size:22});}}
  if(s.phase==="over"){finished=true;clearTimers();ctx.finish?.(result(s));return true;}
  schedule();return true;
 }
 action.onclick=()=>commit({type:"start"});modalButton.onclick=()=>{if(s.phase==="over"){if(!dead&&!finished){finished=true;clearTimers();ctx.finish?.(result(s));}}else commit({type:"continue"});};
 pause.onclick=()=>{paused=!paused;clearTimers();render(false);schedule();};
 function visibility(){clearTimers();if(!doc.hidden)schedule();}
 doc.addEventListener("visibilitychange",visibility);render(false);schedule();
 return {destroy(){dead=true;clearTimers();doc.removeEventListener("visibilitychange",visibility);drag?.destroy();dialogue?.dispose();presenter.destroy();kit.dispose();tokens?.destroy();root.remove();style.remove();links.forEach(n=>n.remove());}};
}

const CSS=`
.g-rsb{height:calc(100dvh - 54px);min-height:0;box-sizing:border-box;display:grid;grid-template-rows:auto auto minmax(105px,1fr) auto minmax(158px,1.2fr) auto;gap:4px;padding:5px;position:relative;overflow:hidden;background:#18352a;color:#fff0cd;font:12px var(--fk,sans-serif);width:100%}
.g-rsb *{box-sizing:border-box}.g-rsb [hidden]{display:none!important}.g-rsb button{font:inherit;color:inherit;border:1px solid #8b9c7e;background:#254e3a;border-radius:4px;cursor:pointer;min-width:0;padding:2px;touch-action:manipulation}.g-rsb button:disabled{opacity:.47;cursor:default}.rsb-seats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;min-height:0}.rsb-seat{position:relative;display:flex;align-items:center;gap:3px;min-width:0;background:#132b22;border-bottom:2px solid var(--seat-color);padding:2px}.rsb-speech{position:absolute;top:100%;left:0;min-width:90px;max-width:130px;z-index:12;pointer-events:none;background:#f0e2bd;color:#21332b;padding:3px 5px;border-radius:5px;font-size:10px;box-shadow:0 2px 4px #0007}.rsb-avatar{width:25px;height:25px;flex:none;overflow:hidden}.rsb-avatar>*{max-width:100%;max-height:100%}.rsb-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;font-size:10px}.rsb-score{font-size:12px;flex:none}.rsb-hud{display:flex;align-items:center;justify-content:space-between;gap:4px;height:55px}.rsb-status{font-size:13px}.rsb-dice{width:100px;height:52px;overflow:hidden}.rsb-dice .ba-dice-presenter>div{font-size:9px!important;padding:0!important}.rsb-fallback{display:flex;justify-content:center;gap:5px}.rsb-die{font-size:28px}.rsb-race{display:grid;grid-template-rows:repeat(9,minmax(0,1fr));gap:1px;min-height:0}.rsb-lane{display:grid;grid-template-columns:30px minmax(0,1fr);gap:2px;min-height:0}.rsb-horse-label,.rsb-board-horse{display:grid;place-items:center;color:white;font-size:10px;text-shadow:0 1px 2px #000}.rsb-track{display:grid;grid-template-columns:repeat(16,minmax(0,1fr));background:#83694a;min-height:0}.rsb-cell{position:relative;border-right:1px solid #ffffff26;display:grid;place-items:center;min-width:0;min-height:0;overflow:visible}.rsb-redline{border-left:2px solid #ee544d}.rsb-finish{border-left:2px dashed white}.rsb-tabs{display:flex;gap:4px}.rsb-tabs button{flex:1;min-height:26px}.rsb-on{outline:2px solid #e9be66;outline-offset:-2px}.rsb-board{min-height:0;overflow:auto}.rsb-normal{display:grid;grid-template-rows:19px repeat(9,minmax(18px,1fr)) auto;gap:2px;min-height:100%}.rsb-matrix{display:grid;grid-template-columns:30px repeat(7,minmax(0,1fr));gap:2px;min-height:0;text-align:center;align-items:stretch}.rsb-col2{grid-column:span 2}.rsb-col3{grid-column:span 3}.rsb-spot{position:relative;display:flex;justify-content:center;align-items:center;gap:2px;min-height:20px;overflow:visible}.rsb-spot-label{font-weight:bold;font-size:11px}.rsb-loss{font-size:9px;color:#ffc2a9}.rsb-occupied{background:#10271f!important}.rsb-legal{outline:1px solid #ffdf89;outline-offset:-1px}.rsb-chip-anchor{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none}.rsb-chip-anchor .ba-token,.rsb-cell .ba-token{min-width:0!important;min-height:0!important;pointer-events:none}.rsb-chip-anchor .ba-token-owner,.rsb-cell .ba-token-owner{display:none}.rsb-token-fallback{display:grid;place-items:center;width:17px;height:17px;border-radius:50%;border:1px solid #fff;color:white;font-weight:bold;text-shadow:0 1px #000;font-size:9px}.rsb-color{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px}.rsb-color .rsb-spot-label{font-size:9px}.rsb-footer{display:grid;gap:3px}.rsb-msg{font-size:11px;text-align:center}.rsb-tray{display:flex;justify-content:center;gap:6px}.rsb-token{position:relative;width:38px;height:38px;border-radius:50%!important;touch-action:none!important}.rsb-token .rsb-chip-anchor{inset:2px}.rsb-picked{outline:2px solid #ffdf89}.rsb-action,.rsb-next{min-height:33px}.rsb-vip-zone{height:100%;min-height:100px}.rsb-special{display:grid;grid-template-rows:80px auto;gap:4px}.rsb-cards{min-height:0;overflow:hidden}.rsb-cards .ba-card-zone-header{display:none}.rsb-special-spots{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px}.rsb-special-spots .rsb-spot{min-height:32px}.rsb-card-face{height:100%;padding:3px;display:flex;flex-direction:column;justify-content:center;text-align:center;gap:3px;background:#f0e2bd;color:#23382d;font-size:9px;overflow:hidden}.rsb-card-face b{font-size:10px}.rsb-overlay{position:absolute;z-index:30;left:5%;right:5%;top:25%;padding:12px;border:1px solid #d0b37a;border-radius:8px;background:#173a2e;box-shadow:0 0 0 100vmax #0007;text-align:center;display:grid;gap:8px}.rsb-modal-title{font-size:20px}.rsb-modal-cards{height:185px}.rsb-modal-detail{line-height:1.6}.rsb-overlay .rsb-card-face{font-size:13px}.rsb-overlay .rsb-card-face b{font-size:15px}@media(min-width:900px){.g-rsb{max-width:1200px;margin:auto;grid-template-rows:auto auto minmax(180px,1fr) auto minmax(220px,1.2fr) auto;gap:7px}.rsb-seat{padding:5px}.rsb-avatar{width:34px;height:34px}.rsb-name,.rsb-score{font-size:14px}.rsb-spot-label{font-size:15px}.rsb-loss{font-size:12px}.rsb-horse-label,.rsb-board-horse{font-size:14px}.rsb-lane,.rsb-matrix{grid-template-columns:44px minmax(0,1fr)}.rsb-matrix{grid-template-columns:44px repeat(7,minmax(0,1fr))}.rsb-token{width:46px;height:46px}}
/* P5.1: betting board is primary; fixed character silhouettes never cover its cells. */
.g-rsb{--rsb-opponent-h:clamp(72px,12dvh,104px);--rsb-track-h:clamp(80px,14dvh,120px);--rsb-own-h:clamp(66px,10dvh,92px);height:calc(100dvh - 54px);grid-template-rows:var(--rsb-opponent-h) 36px var(--rsb-track-h) 26px minmax(0,1fr) var(--rsb-own-h);gap:4px}
.g-rsb[data-seats="2"]{--rsb-opponent-h:clamp(76px,13dvh,112px)}
body.immersive .g-rsb{height:calc(100dvh - 14px - env(safe-area-inset-top) - env(safe-area-inset-bottom))}
.g-rsb .rsb-seats{display:grid;grid-template-columns:repeat(var(--opponents),minmax(0,1fr));gap:3px;align-items:stretch;overflow:visible}
.g-rsb .rsb-seat{display:grid;grid-template-rows:minmax(0,1fr) 17px;gap:1px;justify-items:center;align-items:stretch;min-width:0;min-height:0;padding:0!important;isolation:isolate;background:linear-gradient(0deg,#0e241fb3,#304b3920);border:0;border-bottom:2px solid var(--seat-color);border-radius:5px}
.g-rsb .rsb-avatar{width:100%;height:100%;min-height:0;max-width:100%;display:grid;place-items:end center;overflow:hidden}
.g-rsb .rsb-avatar>.av{width:min(100%,72px)!important;height:100%!important;max-width:100%;max-height:100%;min-width:0;min-height:0;margin:0!important;align-self:end}
.g-rsb .rsb-avatar>.av:is(.ba-profile-standing,[data-ba-standing]):not(#_):not(#_):not(#_):not(#_):not(#_){width:100%!important;height:100%!important;background-color:transparent!important;background-size:contain!important;background-position:center bottom!important;background-repeat:no-repeat!important;border:0!important;border-image:none!important;border-radius:0!important;box-shadow:none!important}
.g-rsb .rsb-avatar>.av:not([data-ba-standing]):not(.ba-profile-standing){height:auto!important;aspect-ratio:1;width:min(80%,46px)!important;align-self:center}
.g-rsb .rsb-seat-info{display:flex;justify-content:center;align-items:center;gap:3px;width:100%;min-width:0;white-space:nowrap;background:#10271ed9;padding:1px 2px}
.g-rsb .rsb-name{font-size:10px;flex:0 1 auto}
.g-rsb .rsb-score{font-size:12px;line-height:1;flex:none;padding:0!important;min-height:0!important}
.g-rsb .rsb-speech{top:auto;bottom:19px;left:50%;transform:translateX(-50%);width:max-content;min-width:0;max-width:100%;font-size:9px;z-index:12;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.g-rsb .rsb-speech[hidden]{display:none!important}
.g-rsb .rsb-hud{height:36px;min-height:0;padding:0 2px!important}
.g-rsb .rsb-dice{height:36px;width:84px}
.g-rsb .rsb-pause{min-height:26px!important;font-size:10px}
.g-rsb .rsb-race{height:100%;gap:0;overflow:hidden}
.g-rsb .rsb-lane{grid-template-columns:30px minmax(0,1fr);gap:2px}
.g-rsb .rsb-horse-label{font-size:9px;line-height:1}
.g-rsb .rsb-cell .ba-token-piece,.g-rsb .rsb-cell .ba-token-visual{max-height:100%;max-width:100%}
.g-rsb .rsb-cell .ba-token{width:100%!important;height:100%!important;min-width:0!important;min-height:0!important}
.g-rsb .rsb-cell .rsb-token-fallback{width:12px;height:12px;font-size:7px}
.g-rsb .rsb-board{height:100%;min-height:0;overflow:hidden}
.g-rsb .rsb-normal{height:100%;min-height:0;grid-template-rows:18px repeat(9,minmax(0,1fr)) minmax(25px,1fr);gap:2px}
.g-rsb .rsb-matrix{grid-template-columns:30px repeat(7,minmax(0,1fr));gap:2px;min-height:0}
.g-rsb .rsb-spot{min-height:0!important;gap:2px;padding:1px}
.g-rsb .rsb-spot-label{font-size:clamp(12px,3.8vw,16px)}
.g-rsb .rsb-loss{font-size:10px}
.g-rsb .rsb-color .rsb-spot-label{font-size:10px}
.g-rsb .rsb-special,.g-rsb .rsb-vip-zone{height:100%;min-height:0;overflow:auto}
.g-rsb .rsb-special-spots .rsb-spot{min-height:34px!important}
.g-rsb .rsb-special-spots .rsb-spot-label{font-size:11px}
.g-rsb .rsb-footer{display:grid;grid-template-columns:clamp(50px,17vw,74px) minmax(0,1fr);gap:5px;padding:0!important;align-items:stretch;min-height:0}
.g-rsb .rsb-own-seat,.g-rsb .rsb-self{height:100%;min-height:0}
.g-rsb .rsb-own-controls{display:flex;flex-direction:column;min-width:0;min-height:0;justify-content:center;gap:2px}
.g-rsb .rsb-tray{gap:3px;min-width:0}
.g-rsb .rsb-token{width:min(39px,calc((100% - 3px * (var(--rsb-tokens,5) - 1))/var(--rsb-tokens,5)));min-width:24px;height:auto;aspect-ratio:1}
.g-rsb .rsb-msg{font-size:10px}
@media(min-width:900px){.g-rsb{--rsb-opponent-h:clamp(90px,16dvh,140px);--rsb-track-h:clamp(95px,15dvh,140px);--rsb-own-h:clamp(76px,12dvh,112px);grid-template-rows:var(--rsb-opponent-h) 38px var(--rsb-track-h) 30px minmax(0,1fr) var(--rsb-own-h);gap:6px}.g-rsb .rsb-seats{width:min(100%,900px);justify-self:center}.g-rsb .rsb-seat{grid-template-rows:minmax(0,1fr) 22px}.g-rsb .rsb-name,.g-rsb .rsb-score{font-size:14px}.g-rsb .rsb-avatar>.av{max-width:110px}.g-rsb .rsb-lane{grid-template-columns:44px minmax(0,1fr)}.g-rsb .rsb-matrix{grid-template-columns:44px repeat(7,minmax(0,1fr))}.g-rsb .rsb-spot-label{font-size:18px}.g-rsb .rsb-loss{font-size:13px}.g-rsb .rsb-footer{grid-template-columns:100px minmax(0,1fr)}.g-rsb .rsb-token{width:44px}.g-rsb .rsb-color .rsb-spot-label{font-size:13px}}
@media(max-height:550px) and (orientation:landscape){.g-rsb{--rsb-opponent-h:50px;--rsb-track-h:70px;--rsb-own-h:46px;grid-template-rows:50px 28px 70px 22px minmax(0,1fr) 46px;gap:2px;padding:2px}.g-rsb .rsb-hud{height:28px}.g-rsb .rsb-normal{grid-template-rows:12px repeat(9,minmax(0,1fr)) 18px;gap:1px}.g-rsb .rsb-spot-label{font-size:10px}.g-rsb .rsb-loss{font-size:8px}.g-rsb .rsb-name,.g-rsb .rsb-score{font-size:9px}.g-rsb .rsb-token{width:26px}.g-rsb .rsb-footer{grid-template-columns:48px minmax(0,1fr)}}

/* Horse names are presentation-only; retain numbered betting identifiers. */
.g-rsb .rsb-lane{grid-template-columns:clamp(80px,25vw,102px) minmax(0,1fr)}
.g-rsb .rsb-matrix{grid-template-columns:clamp(80px,25vw,102px) repeat(7,minmax(0,1fr))}
.g-rsb .rsb-horse-label{display:flex;align-items:center;justify-content:flex-start;gap:2px;padding:0 2px;overflow:hidden;font-size:8px;white-space:nowrap}
.g-rsb .rsb-board-horse{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:1px;line-height:1.05;padding:0 1px;min-width:0;overflow:hidden}
.g-rsb .rsb-horse-no{font-weight:900;flex:none}
.g-rsb .rsb-horse-name{font-weight:700;font-size:9px;white-space:nowrap;min-width:0}
.g-rsb .rsb-horse-label .rsb-horse-name{font-size:8px}
.g-rsb .rsb-matrix .rsb-spot{flex-direction:column;gap:0;line-height:1}
.g-rsb .rsb-matrix .rsb-spot-label{font-size:clamp(11px,3.5vw,16px)}
.g-rsb .rsb-matrix .rsb-loss{font-size:8px}
@media(min-width:900px){.g-rsb .rsb-lane{grid-template-columns:138px minmax(0,1fr)}.g-rsb .rsb-matrix{grid-template-columns:138px repeat(7,minmax(0,1fr))}.g-rsb .rsb-horse-name,.g-rsb .rsb-horse-label .rsb-horse-name{font-size:12px}.g-rsb .rsb-horse-label{font-size:10px}.g-rsb .rsb-matrix .rsb-spot{flex-direction:row;gap:5px}.g-rsb .rsb-matrix .rsb-spot-label{font-size:18px}.g-rsb .rsb-matrix .rsb-loss{font-size:12px}}
@media(max-height:550px) and (orientation:landscape){.g-rsb .rsb-board-horse{flex-direction:row;gap:3px}.g-rsb .rsb-matrix .rsb-spot{flex-direction:row;gap:2px}.g-rsb .rsb-matrix .rsb-spot-label{font-size:10px}.g-rsb .rsb-horse-name{font-size:8px}}

.g-rsb{background-position:center;background-repeat:no-repeat}.g-rsb .rsb-board{background-position:center;background-size:cover}.g-rsb .rsb-card-face.rsb-dark-card{color:#fff1ca;padding:8%}.g-rsb .rsb-card-face.rsb-vip-card{padding:10%;color:#243a2d}.g-rsb .rsb-card-icon{display:block;width:42%;height:28%;object-fit:contain;margin:0 auto;min-height:0}.g-rsb .rsb-chip-value{position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-weight:900;font-size:11px;text-shadow:0 1px 2px #000,0 0 3px #000;pointer-events:none;z-index:2}.g-rsb .rsb-chip-anchor:has(.ba-token-fallback:not([hidden])) .rsb-chip-value{display:none}.g-rsb .rsb-spot{background-color:#234d3bd9}.g-rsb .rsb-track{background-size:100% 100%}

/* Readable settlement and cell-sized shared chips. */
.g-rsb .rsb-occupied .rsb-spot-label,.g-rsb .rsb-occupied .rsb-loss{visibility:hidden}
.g-rsb .rsb-occupied{opacity:1!important}
.g-rsb .rsb-occupied .rsb-chip-anchor{inset:1px;display:flex;align-items:center;justify-content:center;container-type:size}
.g-rsb .rsb-occupied .ba-token{width:min(100cqw,100cqh)!important;height:min(100cqw,100cqh)!important;flex:none;min-width:0!important;min-height:0!important}
.g-rsb .rsb-occupied .ba-token-piece,.g-rsb .rsb-occupied .ba-token-visual{width:100%!important;height:100%!important;left:0!important;top:0!important}
.g-rsb .rsb-double .ba-token{width:min(60cqw,90cqh)!important;height:min(60cqw,90cqh)!important;margin:0 -5%}
.g-rsb .rsb-occupied .rsb-token-fallback{width:min(100cqw,100cqh);height:min(100cqw,100cqh);font-size:clamp(10px,48cqh,20px)}
.g-rsb .rsb-double .rsb-token-fallback{width:min(50cqw,90cqh);height:min(50cqw,90cqh)}
.g-rsb .rsb-chip-value{font-size:clamp(10px,48cqh,20px)}
.g-rsb .ba-token:has(.ba-token-fallback:not([hidden])) .rsb-chip-value{display:none}
.g-rsb .rsb-token .rsb-chip-value{font-size:13px}
.g-rsb .rsb-speed{font-size:11px;font-weight:800;white-space:nowrap;color:#ffe49b}
.g-rsb .rsb-overlay{top:50%;transform:translateY(-50%);max-height:92%;grid-template-rows:auto minmax(0,auto) minmax(0,1fr) auto}
.g-rsb .rsb-modal-detail{overflow:auto;min-height:0;text-align:left;overscroll-behavior:contain}
.g-rsb .rsb-settle-row{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:7px 1px;border-bottom:1px solid #ffffff22}
.g-rsb .rsb-settle-label{display:grid;gap:1px;min-width:0}.g-rsb .rsb-settle-label small{font-size:10px;color:#e5d9be}
.g-rsb .rsb-settle-row strong{white-space:nowrap;font-size:14px}.g-rsb .rsb-plus{color:#8de7a2}.g-rsb .rsb-minus{color:#ffad99}
.g-rsb .rsb-places,.g-rsb .rsb-other-results{font-size:11px;padding:6px 0;color:#f2d8a1}
.g-rsb .rsb-horse-label,.g-rsb .rsb-board-horse{cursor:pointer}
.g-rsb .rsb-horse-overlay{position:absolute;inset:0;z-index:40;background:#0008;display:grid;place-items:center}
.g-rsb .rsb-horse-panel{width:min(90%,330px);padding:15px;display:grid;gap:10px;background:#173a2e;border:1px solid #d0b37a;border-radius:8px;text-align:center;font-size:13px}
.g-rsb .rsb-horse-title{font-size:18px;border-bottom:3px solid;padding:5px}.g-rsb .rsb-horse-close{min-height:32px}

.g-rsb .rsb-premium-chip .ba-token-image{border-radius:50%;border:2px solid var(--rsb-chip-owner);box-sizing:border-box;object-fit:contain}.g-rsb .rsb-premium-chip .rsb-chip-value{color:#18130b;text-shadow:none}.g-rsb .rsb-chip-number{width:58%;height:58%;object-fit:contain;pointer-events:none}.g-rsb .rsb-premium-chip .ba-token-owner{display:none}

/* Game-local art is authoritative even when the SDK image falls back. */
.g-rsb .rsb-premium-face{position:relative;background-size:100% 100%;background-position:center;background-repeat:no-repeat;border-radius:50%;box-shadow:inset 0 0 0 2px var(--rsb-chip-owner);color:#15110a}
.g-rsb .rsb-premium-face>.ba-token-image,.g-rsb .rsb-premium-face>.ba-token-fallback{visibility:hidden!important}
.g-rsb .rsb-art-number .rsb-chip-value{display:grid!important;position:absolute;inset:0;place-items:center;z-index:3;color:#15110a;text-shadow:none}
.g-rsb .rsb-art-number:not(.rsb-premium-chip) .ba-token-fallback{font-size:0}
.g-rsb .rsb-chip-number{width:58%;height:58%;max-width:100%;max-height:100%;object-fit:contain}
.g-rsb .rsb-token .ba-token{width:100%!important;height:100%!important;display:grid;place-items:center}
.g-rsb .rsb-token .ba-token-piece,.g-rsb .rsb-token .ba-token-visual{width:100%!important;height:100%!important;left:0!important;top:0!important}
.g-rsb .rsb-token-fallback.rsb-premium-chip{border:2px solid var(--rsb-chip-owner);background-color:transparent!important}

`;
export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,mount};
