import {createCardKit} from '../../src/card-kit.js';

const COLORS={red:'#c42c43',yellow:'#e6b526',green:'#258454',blue:'#2767ba'};
const COLOR_NAMES={red:'빨강',yellow:'노랑',green:'초록',blue:'파랑'};
const KINDS={blocked:'99',reverse:'↶',minus10:'−10',play2:'×2',wildDos:'2',wildPlay2:'×2',draw2:'+2',skip:'⊘'};
const NAMES={blocked:'오노 99 · 낼 수 없는 카드',reverse:'방향 전환',minus10:'10 빼기',play2:'다음 사람 두 장',wildDos:'와일드 2',wildPlay2:'와일드 두 장',draw2:'두 장 뽑기',skip:'건너뛰기'};
const LABELS={draw:'카드 뽑기',pass:'턴 종료',lose:'낼 카드 없음',exchange:'99 카드 4장 교환',next:'다음 라운드',catch:'DOS 적발!',continue:'그냥 진행',penalty:'벌칙 카드 뽑기'};
const CSS=`
.cc-trio{position:relative;isolation:isolate;box-sizing:border-box;width:100%;height:100%;min-height:0;overflow:hidden;display:grid;grid-template-rows:auto minmax(0,1fr) auto minmax(104px,27%) auto;gap:5px;padding:8px;background:radial-gradient(ellipse at 50% 40%,#30644e,#132f29);color:#fff9e9;font-family:var(--fk,system-ui);--cc-accent:#fbd57c}
.cc-trio *{box-sizing:border-box}.cc-trio button{font:inherit;cursor:pointer;touch-action:manipulation;min-height:44px}.cc-trio button:disabled{opacity:.45;cursor:default}
.cc-trio .cc-opps{display:grid;grid-template-columns:repeat(auto-fit,minmax(76px,1fr));gap:4px;min-height:0}
.cc-trio .cc-seat{position:relative;min-width:0;display:grid;grid-template-columns:32px minmax(0,1fr);gap:2px 5px;align-items:center;padding:4px;border:1px solid transparent;border-radius:8px;background:#102d2666}
.cc-trio .cc-seat.active{border-color:var(--cc-accent);box-shadow:0 0 9px #ffce6d44}.cc-trio .cc-seat.out{opacity:.5}
.cc-trio .cc-avatar{width:32px;height:32px;grid-row:span 2;overflow:hidden;border-radius:50%;display:grid;place-items:center}.cc-trio .cc-avatar>*{max-width:100%;max-height:100%}
.cc-trio .cc-name{font-weight:750;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cc-trio .cc-count{font-size:11px;font-variant-numeric:tabular-nums}.cc-trio .cc-opp-pile{height:32px;grid-column:1/-1;min-width:0}.cc-trio .cc-chiphost{position:relative;grid-column:1/-1;height:24px;min-width:0}
.cc-trio .cc-speech{position:absolute;top:100%;left:0;max-width:175px;width:max-content;background:#fff8dd;color:#263a30;border-radius:8px;z-index:4;padding:4px 7px;font-size:11px;pointer-events:none;box-shadow:0 2px 6px #0005}.cc-trio .cc-speech:empty{display:none}
.cc-trio .cc-middle{display:grid;grid-template-rows:minmax(40px,1fr) minmax(65px,1.15fr);gap:3px;min-height:0;align-content:center}
.cc-trio .cc-meter{display:flex;align-items:center;justify-content:center;flex-direction:column;min-height:0;text-align:center}.cc-trio .cc-total{font:900 clamp(46px,10dvh,96px)/1 var(--fd,system-ui);font-variant-numeric:tabular-nums;letter-spacing:-.045em;color:#fff1c3}.cc-trio .cc-total.danger{color:#ff9082}.cc-trio .cc-preview{min-height:20px;font-size:13px;color:#ffe5a0}.cc-trio .cc-state{font-size:12px;font-weight:700;color:#fff0d2;min-height:16px;text-align:center}
.cc-trio .cc-piles{display:flex;align-items:stretch;justify-content:center;gap:clamp(8px,4vw,32px);min-height:0}.cc-trio .cc-pile{position:relative;flex:0 1 150px;min-width:0;display:flex;flex-direction:column;align-items:stretch;justify-content:center}.cc-trio .cc-pile>.ba-card-zone{min-height:0}.cc-trio .cc-pile.cc-target{outline:2px solid #f9dc8a;outline-offset:2px;border-radius:9px}.cc-trio .cc-pile-color{font-size:11px;text-align:center;font-weight:bold;min-height:14px}
.cc-trio .cc-mybar{display:flex;justify-content:space-between;align-items:center;gap:6px;min-width:0}.cc-trio .cc-me{display:flex;align-items:center;gap:5px;min-width:0}.cc-trio .cc-me .cc-chiphost{width:84px;height:25px}.cc-trio .cc-mini-actions{display:flex;gap:3px}.cc-trio .cc-mini-actions button{padding:3px 6px;min-height:44px;font-size:12px}
.cc-trio .cc-hand{min-height:0;min-width:0;overflow:hidden;display:flex;align-items:center;justify-content:center}.cc-trio .cc-hand>.ba-card-zone{width:100%;max-height:100%}.cc-trio .cc-hand .ba-card-zone-title,.cc-trio .cc-opp-pile .ba-card-zone-title{display:none}
.cc-trio .cc-actions{display:flex;gap:5px;align-items:center;min-height:48px;min-width:0;overflow-x:auto}.cc-trio .cc-actions>button{flex:1 0 auto;min-width:68px;padding:5px 8px;font-weight:750;font-size:13px}.cc-trio .cc-actions .cc-main{background:#f6d578;color:#24392a}
.cc-trio .cc-face{position:relative;width:100%;height:100%;aspect-ratio:5/7;display:grid;place-items:center;overflow:hidden;border-radius:8%;background:var(--cc-card);border:2px solid #fffcf3;color:#fff;box-shadow:inset 0 0 0 2px #ffffff48}.cc-trio .cc-face:before{content:'';position:absolute;inset:13% 10%;border-radius:50%;transform:rotate(-22deg);background:#fff4}.cc-trio .cc-face img{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none}.cc-trio .cc-face b{position:relative;font:900 clamp(17px,5vw,36px)/1 var(--fd,system-ui);text-shadow:0 2px 3px #0007}.cc-trio .cc-face i{position:absolute;font:900 12px/1 var(--fd,system-ui);font-style:normal;top:5%;left:7%;text-shadow:0 1px 3px #0008}.cc-trio .cc-face i:last-child{top:auto;left:auto;bottom:5%;right:7%;transform:rotate(180deg)}
.cc-trio .cc-modal{position:absolute;inset:0;z-index:12;background:#0009;display:grid;place-items:center;padding:12px}.cc-trio .cc-modal[hidden]{display:none}.cc-trio .cc-sheet{width:min(100%,430px);max-height:90%;overflow:auto;display:grid;gap:7px;background:#193c30;color:#fff7e6;padding:13px;border-radius:12px}.cc-trio .cc-sheet button{white-space:normal;text-align:left;padding:8px}.cc-trio .cc-sheet h3,.cc-trio .cc-sheet p{margin:2px 0}.cc-trio .cc-sheet .cc-close{text-align:center}
@media(max-height:650px){.cc-trio{padding:4px;gap:2px;grid-template-rows:auto minmax(0,1fr) auto minmax(80px,25%) auto}.cc-trio .cc-avatar{width:26px;height:26px}.cc-trio .cc-opp-pile{height:22px}.cc-trio .cc-chiphost{height:18px}.cc-trio .cc-total{font-size:clamp(35px,8dvh,60px)}}
@media(min-width:780px){.cc-trio{max-width:1100px;margin:auto;padding:12px;grid-template-rows:auto minmax(0,1fr) auto minmax(125px,25%) auto}.cc-trio .cc-opps{grid-template-columns:repeat(auto-fit,minmax(120px,1fr))}.cc-trio .cc-avatar{width:40px;height:40px}.cc-trio .cc-pile{flex-basis:170px}.cc-trio .cc-opp-pile{height:46px}.cc-trio .cc-name,.cc-trio .cc-count{font-size:13px}}
`;
const equal=(a,b)=>a?.type===b?.type&&(a.type==='play'?(a.plays?JSON.stringify(a.plays)===JSON.stringify(b.plays):a.id===b.id):true);
const copy=s=>JSON.parse(JSON.stringify(s));
const idsOf=m=>m.plays?m.plays.flatMap(q=>q.ids):m.id===undefined?[]:[m.id];
const artSlot=(ctx,g,i)=>ctx.artAt?.(g)?.[i-1]??(i===1?ctx.art?.(g)?.[0]:null);
const node=(doc,tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
export function wrapCompact(rules,meta){
 const {cards}=rules;
 const validNetMove=(s,seat,m)=>!!s&&Number.isInteger(seat)&&seat===s.turn&&!rules.isOver(s)&&m&&typeof m==='object'&&(m.call===undefined||typeof m.call==='boolean')&&rules.legalMoves(s).some(x=>equal(x,m));
 return {...rules,meta,validNetMove,mount(container,ctx){return mountCompact(rules,meta,validNetMove,container,ctx)}};
}
function mountCompact(game,meta,validNetMove,container,ctx){
 const doc=container.ownerDocument,isDos=meta.id==='dos',isLobo=meta.id==='lobo-77',limit=isLobo?77:99,net=ctx.net,guest=net?.role==='guest',host=net?.role==='host',players=ctx.players,hs=guest?net.seat:players.findIndex(p=>p.human);
 let state=guest?net.view:game.newGame({players,rng:ctx.rng}),dead=false,done=false,waiting=false,lost=false,timer=null,rev=0,tokenRev=0,guestEnd=null,selected=[],call=false,inspectMode=false,assist=true,notice='',lastSeq=-1,lastViewRev=-1,finishTimer=null;
 const off=[],speechTimers=new Map(),fx=ctx.fx?.scope?.(container)||ctx.fx,root=node(doc,'div','cc-trio g-'+meta.id);
 const style=node(doc,'style');style.textContent=CSS;root.append(style);
 const bg=artSlot(ctx,'bg',1);if(bg){root.style.backgroundImage='url('+JSON.stringify(bg)+')';root.style.backgroundSize='cover';root.style.backgroundPosition='center';}
 container.append(root);const opps=node(doc,'div','cc-opps'),middle=node(doc,'div','cc-middle'),meter=node(doc,'div','cc-meter'),total=node(doc,'strong','cc-total'),preview=node(doc,'div','cc-preview'),status=node(doc,'div','cc-state'),piles=node(doc,'div','cc-piles'),mybar=node(doc,'div','cc-mybar'),me=node(doc,'div','cc-me'),tools=node(doc,'div','cc-mini-actions'),hand=node(doc,'div','cc-hand'),actions=node(doc,'div','cc-actions'),modal=node(doc,'div','cc-modal'),sheet=node(doc,'div','cc-sheet');modal.hidden=true;modal.append(sheet);
 meter.append(total,preview,status);middle.append(meter,piles);mybar.append(me,tools);root.append(opps,middle,mybar,hand,actions,modal);
 const role=(n,r)=>{n.dataset.uiRole=r;ctx.ui?.role?.(n,r);};
 const button=(text,fn,kind='button-secondary')=>{const n=node(doc,'button','',text);n.type='button';role(n,kind);n.addEventListener('click',fn);return n;};
 const name=i=>players[i]?.name||'플레이어 '+(i+1),symbol=c=>c.kind==='number'?String(c.value):KINDS[c.kind],label=c=>c.kind==='number'?(c.color?COLOR_NAMES[c.color]+' ':'')+c.value:NAMES[c.kind]||c.kind;
 const cardType=c=>(c.color||'neutral')+'-'+c.kind+'-'+(c.value??'x');
 const types=new Map();for(const c of game.cards)if(!types.has(cardType(c)))types.set(cardType(c),c);
 const definitions=[...types].map(([id,c])=>({id,label:label(c),renderer:'custom',material:'none',aspect:{width:5,height:7},fallback:{color:COLORS[c.color]||'#334954',label:label(c)}}));
 const factories=Object.fromEntries([...types].map(([id,c])=>[id,()=>{const n=node(doc,'div','cc-face');n.style.setProperty('--cc-card',COLORS[c.color]||(c.kind==='blocked'?'#973246':c.kind==='minus10'?'#29886c':c.kind==='play2'||c.kind==='wildPlay2'?'#9e5826':'#354b69'));const frame=artSlot(ctx,'frame',1);if(frame){const img=node(doc,'img');img.src=frame;img.alt='';n.append(img);}n.append(node(doc,'i','',symbol(c)),node(doc,'b','',symbol(c)),node(doc,'i','',symbol(c)));return n;}]));
 const seats=[],zones=new Map();function seatBox(i,isMe){let box=isMe?me:node(doc,'div','cc-seat');box.dataset.seat=String(i);role(box,'panel-player');let av=node(doc,'div','cc-avatar'),nm=node(doc,'div','cc-name',name(i)),ct=node(doc,'div','cc-count'),chip=node(doc,'div','cc-chiphost'),sp=node(doc,'div','cc-speech');role(av,'avatar-frame');if(ctx.avatar){let a=ctx.avatar(i,'css');if(a)av.append(a);}box.append(av,nm,ct);if(isLobo)box.append(chip);box.append(sp);let opp=null;if(!isMe){opp=node(doc,'div','cc-opp-pile');box.append(opp);opps.append(box);zones.set('opp'+i,opp);}seats[i]={box,av,nm,ct,chip,sp,opp};}
 for(let i=0;i<players.length;i++)if(i!==hs)seatBox(i,false);seatBox(hs,true);
 const addPile=(id,l)=>{let box=node(doc,'div','cc-pile'),slot=node(doc,'div'),caption=node(doc,'div','cc-pile-color',l);box.dataset.pile=id;box.append(slot,caption);piles.append(box);zones.set(id,slot);return {box,slot,caption};};
 const deck=addPile('deck','덱'),discard=Array.from({length:isDos?2:1},(_,i)=>addPile('pile'+i,isDos?'더미 '+(i+1):'버린 카드'));zones.set('hand',hand);
 role(status,'panel-standard');role(total,'counter-score');role(sheet,'panel-modal');
 const kit=createCardKit({root,definitions,backs:[{id:'common',label:'카드 뒷면',aspect:{width:5,height:7},color:'#354753',art:{group:'back',slot:1}}],resolveArt:r=>artSlot(ctx,r.group,r.slot),numbers:ctx.numbers,numberMotion:ctx.numberMotion,fx:ctx.fx,fxOwner:'card',factories,onIntent(it){if(it.type!=='activate'||it.zoneId!=='hand')return;const id=Number(it.cardIds[0].slice(1));if(inspectMode||!myTurn()||!legalIds().has(id)){kit.inspect('hand','c'+id);return;}select(id);},onError:e=>console.error(meta.id,'card kit',e)});
 for(const [id,el] of zones)kit.mountZone(el,{id,heightLimit:()=>Math.max(24,el.clientHeight-3)});
 let token=null;
 if(isLobo&&ctx.tokens?.mount)token=ctx.tokens.mount(root,{definitions:[{type:'life',kind:'chip',label:'생명칩',artKey:'life',size:19,material:'wood',fallback:{shape:'circle',color:'#eac45d',glyph:'♥'}}],resolveAnchor:l=>seats[Number(l.zoneId.slice(4))]?.chip||root,onDiagnostic:code=>console.warn(meta.id,'token',code)});
 const myTurn=()=>!!state&&!dead&&!done&&!waiting&&!lost&&state.turn===hs&&!game.isOver(state);
 const legal=()=>myTurn()?game.legalMoves(state):[];
 const legalIds=()=>new Set(legal().filter(m=>m.type==='play').flatMap(idsOf));
 const close=()=>{modal.hidden=true;sheet.replaceChildren();};
 function show(title,content){sheet.replaceChildren(node(doc,'h3','',title),...content,button('닫기',close));modal.hidden=false;}
 function rulesHelp(){let lines=isDos?['두 더미에 숫자 또는 색이 맞는 카드를 내요. 같은 색 숫자 두 장의 합도 맞출 수 있어요.','두 더미 모두에 카드를 낼 수 있어요. 손패가 두 장 이하로 줄면 DOS를 선언해요.','×2 공격을 받으면 카드 두 장을 내거나 벌칙을 받습니다.']:isLobo?['누적 합이 77 이상이면 라운드가 끝나고 생명칩을 잃어요.','11, 22, 33, 44, 55, 66에도 생명칩을 잃어요.','생명칩이 없는 상태에서 벌칙을 받으면 탈락해요.']:['99 이상이 되는 카드는 낼 수 없어요. 낼 수 있는 카드가 없으면 탈락해요.','99 카드는 낼 수 없지만 네 장이 모이면 교환해요.','×2 공격과 방향 전환을 활용해 상대를 곤란하게 만들어요.'];show('게임 방법',lines.map(t=>node(doc,'p','',t)));}
 tools.append(button('규칙',rulesHelp),button('확대',e=>{inspectMode=!inspectMode;e.currentTarget.textContent=inspectMode?'확대 켜짐':'확대';sync();}));
 if(!isDos)tools.append(button('계산',e=>{assist=!assist;e.currentTarget.textContent=assist?'계산':'계산 끔';renderControls();}));
 function sameIds(a,b){return a.length===b.length&&a.every(x=>b.includes(x));}
 function exact(){return legal().filter(m=>m.type==='play'&&sameIds(idsOf(m),selected));}
 function select(id){if(!myTurn())return;if(!isDos){selected=selected[0]===id?[]:[id];}else{let a=selected.includes(id)?selected.filter(v=>v!==id):[...selected,id];selected=legal().some(m=>m.type==='play'&&a.every(v=>idsOf(m).includes(v)))?a:[id];}syncSelection();renderControls();}
 function syncSelection(){kit.setSelection('hand',selected.map(id=>'c'+id));}
 function moveLabel(m){if(!m.plays)return label(game.cards[m.id]);return m.plays.map(q=>'더미 '+(q.pile+1)+' · '+q.ids.map(id=>symbol(game.cards[id])).join('+')+(q.color?' · '+COLOR_NAMES[q.color]:'')).join(' / ');}
 function confirm(){let m=exact();if(!m.length)return;if(m.length===1){perform(isDos?{...m[0],call}:m[0]);return;}show('제출 위치 / 색 선택',m.map(x=>button(moveLabel(x),()=>{close();perform({...x,call});},'button-primary')));}
 function renderControls(){actions.replaceChildren();if(!state){status.textContent='방장과 연결 중';return;}if(done)return;
 if(!isDos){const val=selected.length&&assist?game.preview(state,selected[0]):null;preview.textContent=typeof val==='number'?'예상 합계 '+val:'';}else preview.textContent=state.pending?'두 장 이상 내거나 벌칙을 받아요':selected.length?'선택 '+selected.length+'장':'숫자·색상 또는 두 숫자의 합';
 if(lost){status.textContent='방장과 연결이 끊겼어요';return;}if(waiting){status.textContent='상대 기기 확인 중';return;}
 const t=state.turn;status.textContent=notice|| (state.phase==='round'?'라운드 종료':state.phase==='catch'?name(state.call)+' DOS 선언 확인':state.out?.[hs]?'탈락 · 관전 중':(t===hs?'내 차례':name(t)+' 차례')+(state.need===2?' · '+(2-state.played)+'장 제출':''));
 if(!myTurn())return;
 const moves=legal();
 if(isDos&&state.phase==='play'){let c=button(call?'DOS 선언 ✓':'DOS!',()=>{call=!call;renderControls();},call?'button-primary':'button-secondary');actions.append(c);}
 if(moves.some(m=>m.type==='play')){let b=button(selected.length?'제출 '+selected.length+'장':'카드 제출',confirm,'button-primary');b.classList.add('cc-main');b.disabled=!exact().length;actions.append(b);if(isDos&&selected.length)actions.append(button('선택 취소',()=>{selected=[];syncSelection();renderControls();}));}
 for(const m of moves.filter(m=>m.type!=='play')){if(m.type==='penalty')actions.append(button('벌칙 '+state.pending+'장',()=>perform(m),'button-primary'));else actions.append(button(LABELS[m.type]||m.type,()=>perform(m),m.type==='draw'?'button-secondary':'button-primary'));}
 }
 function front(id,selectable=false){return {id:'c'+id,face:'front',definitionId:cardType(game.cards[id]),selectable};}
 function eventZone(i){return i===hs?'hand':'opp'+i;}
 function cardEvents(last){if(!last||last.seq!==state.seq)return [];let out=[],base=meta.id+':'+state.seq;
 if(last.type==='play'){let played=isDos?last.plays||[]:[{pile:0,ids:[last.id]}];for(let q of played){if(!q.ids?.length)continue;out.push({id:base+':play:'+q.pile,type:'play',fromZone:eventZone(last.seat),toZone:'pile'+q.pile,...(last.seat===hs?{cardIds:q.ids.map(id=>'c'+id)}:{publicCount:q.ids.length})});}}
 const draws=isDos?last.draws||[]:last.draw?.length?[{seat:last.seat,ids:last.draw}]:[];for(let d of draws){if(!d.ids.length)continue;out.push({id:base+':draw:'+d.seat,type:'draw',fromZone:'deck',toZone:eventZone(d.seat),...(d.seat===hs?{cardIds:d.ids.filter(id=>id!=null).map(id=>'c'+id)}:{publicCount:d.ids.length})});}
 // A played pair can have a buried member that was not visible in this projection.
 const known=new Set([...(kit.getView()?.zones||[]).flatMap(z=>z.cards.map(c=>c.id)),...(state.hands[hs]||[]).map(id=>'c'+id),...(isDos?state.piles:[state.dis]).map(a=>a.at(-1)).filter(id=>id!=null).map(id=>'c'+id)]);
 return out.map(e=>e.cardIds?{...e,cardIds:e.cardIds.filter(id=>known.has(id))}:e);
 }
 function sync(events=[],fullSync=false){if(!state)return;
 const cards=state.hands[hs]||[],can=legalIds(),active=myTurn(),width=root.clientWidth,pc=width>740?98:Math.max(52,Math.min(76,width*.19));
 const z=[{id:'hand',label:'내 카드',role:'hand',layout:cards.length>10?'overlap':'row',selection:isDos?'multi':'single',maxSelection:isDos?4:1,order:'locked',inspect:'front',cards:cards.filter(id=>id!=null).map(id=>front(id,true)),minCardPx:42,preferredCardPx:pc,minHitPx:44,gap:4,overlap:.66,padding:2},
 {id:'deck',label:'덱',role:'deck',count:state.deck?.length??state.deckCount??0,layout:'stack',backKey:'common',minCardPx:36,preferredCardPx:Math.max(48,Math.min(108,width*.25))}];
 const ps=isDos?state.piles:[state.dis];for(let i=0;i<ps.length;i++){let a=ps[i],top=a.at(-1);z.push({id:'pile'+i,label:isDos?'더미 '+(i+1):'버린 카드',role:'discard',layout:'stack',count:a.length,cards:top==null?[]:[front(top)],inspect:'front',minCardPx:40,preferredCardPx:Math.max(56,Math.min(124,width*.28))});}
 for(let i=0;i<players.length;i++)if(i!==hs)z.push({id:'opp'+i,label:'상대 손패',role:'deck',count:state.hands[i]?.length??0,layout:'stack',backKey:'common',minCardPx:16,preferredCardPx:23,gap:0,padding:0});
 if(!kit.setView({revision:++rev,zones:z,events,fullSync}))console.error(meta.id,'card view rejected',rev);
 syncSelection();for(let id of cards){let a=kit.getAnchor('hand','c'+id);if(a)a.classList.toggle('cc-unplayable',active&&!can.has(id));}
 for(let i=0;i<discard.length;i++){let c=isDos?state.colors[i]:null;discard[i].caption.textContent=isDos?'더미 '+(i+1)+(c?' · '+COLOR_NAMES[c]:''):'버린 카드';discard[i].box.classList.toggle('cc-target',isDos&&selected.length>0&&exact().some(m=>m.plays.some(p=>p.pile===i)));if(c)discard[i].caption.style.color=COLORS[c]==='#e6b526'?'#ffe084':'#fff';}
 }
 function render(e=[],full=false,animateFrom=null){if(!state){renderControls();return;}for(let i=0;i<players.length;i++){let p=seats[i];p.nm.textContent=name(i);p.ct.textContent=(state.out?.[i]?'탈락 · ':'')+(state.hands[i]?.length??0)+'장'+(isLobo?' · 칩 '+state.chips[i]+'개':'');p.box.classList.toggle('active',state.turn===i);p.box.classList.toggle('out',!!state.out?.[i]);}
 if(isDos){total.textContent='DOS';total.style.fontSize='clamp(34px,6dvh,58px)';}else{const value=state.total;total.classList.toggle('danger',value>=limit-12);if(animateFrom!=null&&animateFrom!==value&&ctx.numberMotion?.count){ctx.numberMotion.count(total,value,{from:animateFrom,forceFrom:true,tier:'text',image:false,duration:350});ctx.numberMotion.popup?.(total,value-animateFrom,{eventId:meta.id+':'+state.seq,art:true,size:32});}else if(ctx.numberMotion?.set)ctx.numberMotion.set(total,value,{tier:'text',image:false});else total.textContent=String(value);}
 if(token)token.setView({revision:++tokenRev,zones:seats.map((_,i)=>({id:'chip'+i,layout:'compact'})),tokens:state.chips.flatMap((n,i)=>Array.from({length:n},(_,k)=>({id:'life'+i+'-'+k,type:'life',quantity:1,owner:i,visibility:'public',location:{zoneId:'chip'+i,slot:k},interactive:false})))},{animate:!full});
 sync(e,full);renderControls();
 }
 const scene=(k,o)=>{try{return Promise.resolve(fx?.play?.(k,o)).catch(console.error)}catch{return Promise.resolve();}};
 function speech(i,key,fallback,seq){if(guest||i===hs||net?.isRemote?.(i)||players[i]?.human)return;let line=ctx.dialogue?.say?.(i,key,{eventId:meta.id+':'+seq+':'+i+':'+key,targetSeat:hs,fallback});if(typeof line!=='string')line=fallback;putSpeech(i,line);if(host)net.note('say',{seat:i,text:line});}
 function putSpeech(i,text){const p=seats[i];if(!p||i===hs)return;clearTimeout(speechTimers.get(i));p.sp.textContent=String(text||'').slice(0,120);speechTimers.set(i,setTimeout(()=>{p.sp.textContent='';speechTimers.delete(i);},1800));}
 function present(last,before){if(!last||last.seq!==state.seq||lastSeq>=state.seq)return;lastSeq=state.seq;const eventId=meta.id+':'+state.seq,cardIds=isDos?(last.plays||[]).flatMap(q=>q.ids):last.id===undefined?[]:[last.id];let kinds=cardIds.map(id=>game.cards[id]?.kind);if(last.eliminated){scene('eliminate',{el:seats[last.seat].box,eventId:eventId+':out'});speech(last.seat,'lose','앗, 탈락했어!',state.seq);}
 else if(last.chipLost){scene('cardAction',{el:seats[last.seat].chip,kind:'penalty',power:1.5,eventId:eventId+':chip'});speech(last.seat,'hurt','내 생명칩!',state.seq);}
 if(kinds.includes('reverse')){scene('cardAction',{el:piles,kind:'reverse',direction:state.dir,power:1,eventId:eventId+':reverse'});speech(last.seat,'attack','방향을 바꿀게!',state.seq);}
 if(kinds.some(k=>['play2','wildPlay2','draw2','skip'].includes(k))){scene('cardAction',{el:seats[state.turn].box,kind:'charge',power:1.3,eventId:eventId+':attack'});speech(last.seat,'attack','이번엔 네 차례야!',state.seq);}
 if(!isDos&&state.total>=limit-12&&(before?.total??0)<limit-12)scene('alert',{el:total,text:'위험!',eventId:eventId+':danger'});
 if(state.phase==='round')scene('roundEnd',{text:'라운드 종료',eventId:eventId+':round'});
 }
 function publish(){if(host)net.publish(state);}
 function schedule(){clearTimeout(timer);timer=null;if(dead||done||guest||!state||game.isOver(state))return;let i=state.turn;if(i===hs||net?.isRemote?.(i))return;const seq=state.seq,gen=net?.ownershipVersion?.(i);timer=setTimeout(()=>{timer=null;if(dead||done||state.seq!==seq||state.turn!==i||net?.isRemote?.(i)||gen!==net?.ownershipVersion?.(i))return;const p=players[i];let ch=game.botChoose(state,p?.traits||{},ctx.rng,{seat:i,rivalSeats:p?.rivalSeats,allySeats:p?.allySeats});perform(ch.move,true);},Math.max(280,ctx.delay?.(780)??780));}
 function finish(){if(done||dead||!state||!game.isOver(state)||guest&&!guestEnd)return;done=true;clearTimeout(timer);close();actions.replaceChildren();const res=guest?guestEnd:game.result(state),winner=res.ranking[0]?.seat;status.textContent=name(winner)+' 승리!';if(host)net.end(res);if(!guest)ctx.clearAutosave?.();scene(winner===hs?'win':'lose',{el:root,text:name(winner)+' 승리'});finishTimer=setTimeout(()=>{if(!dead)ctx.finish(res)},ctx.delay?.(950)??950);}
 function perform(m,automated=false){if(dead||done||!state||!m||!automated&&!myTurn())return false;if(guest){if(!validNetMove(state,hs,m)||waiting)return false;if(!net.move(m))return false;waiting=true;selected=[];call=false;syncSelection();renderControls();return true;}if(!validNetMove(state,state.turn,m))return false;
 const before={total:state.total,turn:state.turn};game.applyMove(state,m,ctx.rng);selected=[];call=false;notice='';close();publish();let last=state.last,events=cardEvents(last);render(events,last?.type==='deal',before.total);present(last,before);if(game.isOver(state))finish();else schedule();return true;}
 if(host){off.push(net.onMove((i,m)=>{if(dead||done||!net.isRemote(i)||!validNetMove(state,i,m))return false;return perform(m,true);}),net.on('lost',i=>{notice=name(i)+' · AI 대타';render([],true);schedule();}),net.on('restored',()=>{notice='';net.refreshState?.(state);render([],true);schedule();}));}
 if(guest){off.push(net.on('view',(v,r)=>{if(dead||!v||!Array.isArray(v.hands)||Number.isFinite(r)&&r<lastViewRev)return;const prior=state,changed=!prior||prior.seq!==v.seq;lastViewRev=Number.isFinite(r)?r:lastViewRev;state=v;waiting=false;lost=false;notice='';if(changed){selected=[];call=false;close();}render(changed&&prior?cardEvents(v.last):[],!prior||v.seq!==prior.seq+1,changed?prior?.total:null);if(changed&&prior)present(v.last,prior);finish();}),net.on('reject',()=>{waiting=false;notice='상태가 바뀌었어요. 다시 눌러 주세요.';renderControls();}),net.on('lost',()=>{lost=true;waiting=false;renderControls();}),net.on('note',(type,d)=>{if(type==='say'&&Number.isInteger(d?.seat))putSpeech(d.seat,d.text);}),net.on('end',r=>{guestEnd=r;finish();}));}
 if(state){lastSeq=state.seq;render([],true);if(host)publish();if(!guest)schedule();}else renderControls();
 const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>kit.refreshLayout()):null;ro?.observe(root);
 return {destroy(){dead=true;clearTimeout(timer);clearTimeout(finishTimer);for(const t of speechTimers.values())clearTimeout(t);for(const f of off)if(typeof f==='function')f();ro?.disconnect();kit.dispose();token?.destroy();fx?.releaseScope?.();root.remove();}};
}
