// Duel presentation adapter: only public views and rule-approved intents cross this boundary.
import {createCardRenderer} from '../../src/card-renderer.js';
import {createCardInspector} from '../../src/card-inspector.js';
import {mountTokenEngine} from '../../src/token-engine.js';
import {mountBoardMap} from '../../src/board-space-map.js';
import {BoardDrag} from '../../src/board-drag.js';
const pos={lindon:[46,47],arnor:[130,36],rhovanion:[263,57],enedwaith:[115,123],rohan:[235,137],gondor:[181,208],mordor:[339,168]};
const glyph={brown:'◆',grey:'◇',yellow:'●',blue:'★',red:'⚔',green:'✦',purple:'♜',senator:'♟'};
const match=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const css=`
.g-duel{--dw:clamp(35px,min(13.8vw,6.25vh),78px);--dh:calc(var(--dw)*1.4);--ds:calc(var(--dh)*.45);width:100%;max-width:1320px!important;gap:4px!important;padding:5px!important;background:radial-gradient(ellipse at 45% 35%,#594b33,#2e291f 85%)!important;border:1px solid #88724e;border-radius:10px}
.g-duel.g-duel-middle-earth{background:radial-gradient(ellipse at 45% 35%,#435943,#182b23 85%)!important}
.g-duel .duel-panel{background:#191b1580!important;border-color:#a18c605c!important;padding:4px 6px!important;min-width:0}
.g-duel .duel-seat{position:relative;display:flex;flex-wrap:wrap;gap:3px 6px;min-height:36px!important}
.g-duel .duel-seat strong{font-size:13px}.g-duel .duel-seat .duel-city{flex-basis:100%;display:flex;gap:3px;align-items:center;min-height:18px}
.g-duel .duel-city span{font-size:10px;border-radius:3px;padding:1px 4px;color:white;white-space:nowrap}
.g-duel .duel-draft{position:relative;height:calc(var(--dh) + var(--ds)*var(--rows) + 3px);width:100%;min-width:0;isolation:isolate}
.g-duel .duel-card{position:absolute;display:block!important;width:var(--dw)!important;height:var(--dh)!important;min-height:0!important;transform:translateX(-50%);padding:0!important;border:0!important;border-radius:5px!important;overflow:visible!important;background:transparent!important;touch-action:none}
.g-duel .duel-card:disabled{opacity:1!important;pointer-events:none}.g-duel .duel-card:enabled{outline:1.5px solid #e8ca7b;outline-offset:1px}.g-duel .duel-card[data-chosen=true]{outline:3px solid #fff0a8;z-index:20!important}
.g-duel .duel-card .ba-card{width:100%;height:100%}.g-duel .duel-card .ba-card-body{border:1px solid #c8b080;color:#fdf1da;box-shadow:0 2px 5px #000a}
.g-duel .duel-face{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:1px;padding:4%;border:1px solid #fff3;border-radius:6%;background:linear-gradient(150deg,#fff2,transparent 45%,#0003);overflow:hidden;color:#fff;text-shadow:0 1px 1px #0009}
.g-duel .duel-face b{width:100%;text-align:center;font-size:clamp(8px,15cqw,30px);line-height:1.06;overflow-wrap:anywhere}
.g-duel .duel-face .duel-symbol{font-size:clamp(12px,32cqw,85px);line-height:1}
.g-duel .duel-face small{font-size:clamp(7px,11cqw,22px);line-height:1.1;text-align:center;max-height:none;overflow:hidden;display:block}
.g-duel .duel-back-art{position:absolute;inset:8%;border:1px solid #c9b27c;border-radius:5%;display:grid;place-items:center;font-size:clamp(12px,28cqw,80px);color:#e4c990;box-shadow:inset 0 0 0 3px #342c23}
.g-duel .duel-dropbar{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}
.g-duel .duel-dropbar button{padding:4px 1px;min-height:29px;font-size:11px;background:#6e5734;border-color:#bda372}
.g-duel .duel-dropbar button[data-valid=true],.g-duel .duel-regions button[data-valid=true]{outline:2px solid #ffe181;background:#58734b}
.g-duel .duel-track{display:block!important}.g-duel .duel-military{display:grid;grid-template-columns:repeat(19,minmax(0,1fr));height:30px;align-items:stretch;gap:1px}
.g-duel .duel-military-cell{position:relative;font-size:8px;display:flex;align-items:flex-end;justify-content:center;background:#a0524933;padding:1px!important;overflow:visible}
.g-duel .duel-military-cell:nth-child(n+10){background:#688d6e44}.g-duel .duel-military-cell:nth-child(10){background:#d5c18a44}
.g-duel .duel-military-cell .duel-token-anchor{position:absolute;inset:0;display:flex;justify-content:center;align-items:center;pointer-events:none}
.g-duel .duel-progress{display:flex;gap:3px;align-items:center;justify-content:center;min-height:26px}.g-duel .duel-progress-item{display:flex;align-items:center;gap:2px;font-size:8px;min-width:0}
.g-duel .duel-token-anchor{position:relative;display:inline-flex;align-items:center;justify-content:center;min-width:22px;min-height:23px;padding:0!important;background:none!important}
.g-duel .duel-map{height:clamp(105px,16vh,210px);overflow:hidden;border-radius:6px;border:1px solid #9d8c65}
.g-duel .duel-regions{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px;margin-top:3px}
.g-duel .duel-regions button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;min-height:31px;font-size:9px;padding:2px;line-height:1.05;background:#314537;min-width:0}
.g-duel .duel-regions .duel-token-anchor{min-height:18px;min-width:17px}
.g-duel .duel-region-pieces{display:flex;gap:0;align-items:center;justify-content:center}
.g-duel .duel-ring{display:flex;align-items:center;justify-content:space-between;font-size:10px;margin-bottom:2px}
.g-duel .duel-ring-track{flex:1;height:8px;background:#70614c;position:relative;border-radius:5px;margin:0 6px}
.g-duel .duel-ring-track i{position:absolute;top:-3px;width:14px;height:14px;border-radius:50%;border:2px solid #f8de8d;background:#937b39;transform:translateX(-50%)}
.g-duel .duel-actions{max-height:104px!important;gap:3px!important}.g-duel .duel-actions button{min-height:29px;font-size:11px!important;padding:4px!important}
.g-duel .duel-speech{z-index:30!important;top:100%;left:6px;max-width:82%;box-shadow:0 2px 10px #0009}
.g-duel .duel-status{min-height:29px}.g-duel .duel-status button{min-height:27px;padding:3px 5px;font-size:11px}
.g-duel .duel-count{font-size:12px!important;display:inline-flex;align-items:center;gap:2px}
.g-duel .duel-detail{flex:1 1 100%;font-size:11px!important}.g-duel .duel-muted{font-size:10px!important}
.g-duel .ba-card-inspector{color:#fff;background:#282820}
@media(min-width:1000px){.g-duel{--dw:clamp(57px,7.5vh,90px);--ds:calc(var(--dh)*.48)}.g-duel .duel-body{display:grid!important;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);align-items:start;gap:7px}.g-duel .duel-status,.g-duel .duel-opponent,.g-duel .duel-seat:not(.duel-opponent){grid-column:1/-1}.g-duel .duel-draft{grid-column:1;grid-row:3/6}.g-duel .duel-track{grid-column:2;grid-row:3}.g-duel .duel-dropbar,.g-duel .duel-actions{grid-column:2}.g-duel .duel-map{height:235px}}

/* Seven Wonders only: the portrait board owns all remaining viewport height.
   Card aspect, logical covering graph, legal actions and asset IDs stay intact. */
@media(max-width:700px) and (orientation:portrait){
 .g-duel.g-7-wonders-duel{height:calc(100dvh - 10px - env(safe-area-inset-bottom));min-height:0;max-width:none!important;margin:0!important;padding:4px!important;gap:0!important;border-radius:6px}
 .g-7-wonders-duel .duel-body{display:flex!important;flex:1 1 0;min-height:0;min-width:0;flex-direction:column;gap:4px}
 .g-7-wonders-duel .duel-body>*{flex:0 0 auto;min-width:0}
 .g-7-wonders-duel .duel-status{padding-right:38px;min-height:44px;flex-wrap:wrap;justify-content:flex-start}
 .g-7-wonders-duel .duel-status strong{flex:1 1 auto}
 .g-7-wonders-duel .duel-status button,.g-7-wonders-duel .duel-dropbar button,.g-7-wonders-duel .duel-actions button{min-height:44px!important;font-size:12px!important}
 .g-7-wonders-duel .duel-draft{flex:1 1 0!important;height:auto!important;min-height:calc(44px + var(--rows)*15px);container-type:size}
 .g-7-wonders-duel .duel-draft[data-empty=true]{display:none}
 .g-7-wonders-duel .duel-draft .duel-card{
   --dw:max(1px,min(calc((100cqw - 8px - var(--duel-gaps)*2px)/var(--duel-cols)),calc((100cqh - 8px)/var(--duel-height-factor))));
   --dh:calc(var(--dw)*1.4);--ds:calc(var(--dh)*.45);--duel-pitch:calc(var(--dw) + 2px);
   --duel-offset:calc((100cqh - var(--dh) - var(--rows)*var(--ds))/2);
 }
 .g-7-wonders-duel .duel-seat{min-height:48px!important}
 .g-7-wonders-duel .duel-city{flex-wrap:wrap}
 .g-7-wonders-duel .duel-progress{justify-content:space-around;flex-wrap:wrap}
 .g-7-wonders-duel .duel-progress-item{min-width:0;max-width:19%}
 .g-7-wonders-duel .duel-progress-item small{overflow-wrap:anywhere}
 .g-7-wonders-duel .duel-exp-header button{min-height:32px}
 .g-7-wonders-duel .duel-exp-cell{min-height:44px!important}
 .g-7-wonders-duel .duel-dropbar{grid-template-columns:repeat(4,minmax(0,1fr))}
 .g-7-wonders-duel .duel-dropbar:empty{display:none}
 .g-7-wonders-duel .duel-actions{max-height:min(122px,19dvh)!important;min-height:0;overflow:auto;align-content:start}
 .g-7-wonders-duel .duel-body:has(.duel-draft[data-empty=true]) .duel-actions{flex:1 1 0;max-height:none!important;align-content:center}
}

.g-7-wonders-duel .duel-owned-row{flex-basis:100%;display:flex;align-items:stretch;gap:3px;min-width:0;overflow-x:auto;overscroll-behavior-inline:contain;scrollbar-width:thin}
.g-7-wonders-duel .duel-owned-row button{flex:0 0 auto;min-width:65px;max-width:112px;min-height:44px;padding:3px 5px;font-size:11px;line-height:1.12;white-space:normal;overflow-wrap:anywhere}
.g-7-wonders-duel .duel-owned-row .duel-owned-all{position:sticky;left:0;z-index:1;background:#373329;min-width:52px}
.g-7-wonders-duel .duel-owned-row .duel-owned-empty{font-size:11px;align-self:center;opacity:.8}
.g-7-wonders-duel .duel-owned-row .duel-wonder{border-color:#c9ad69;background:#54452c}
.g-7-wonders-duel .duel-wonder[data-built=true]{background:#45634b;border-color:#b7d49e}
.g-7-wonders-duel .duel-city span{font-size:11px}
@media(max-width:700px) and (orientation:portrait){
 .g-7-wonders-duel .duel-draft .duel-card{--ds:clamp(calc(var(--dh)*.45),calc((100cqh - var(--dh) - 8px)/max(1,var(--rows))),calc(var(--dh)*.85))}
 .g-7-wonders-duel .duel-seat{gap:2px 5px}
}
`;
export function createDuelPresentation({root,ctx,isSeven,cards,data,colors,names,showDef,cost,desc,getView,openOwned,selectCard,commit,selectSpecial}){
 const doc=root.ownerDocument,el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 for(const path of ['src/card-kit.css','src/board-interaction.css','src/token-engine.css']){const l=el('link');l.rel='stylesheet';l.href=path;root.append(l);}
 const st=el('style');st.textContent=css;root.append(st);
 const definitions=Object.values(cards).map(c=>({id:c.id,aspect:{width:5,height:7},renderer:'custom',label:showDef(c.id),fallback:{label:showDef(c.id),color:colors[c.color]??'#444444'}}));
 const factories=Object.fromEntries(Object.values(cards).map(c=>[c.id,()=>{const n=el('div','duel-face');n.append(el('small','',cost(c)),el('b','',/^\d-\d+$/.test(c.name??'')?c.name:showDef(c.id)),el('span','duel-symbol',glyph[c.color]??'◆'),el('small','',desc(c)));return n;}]));
 const backs=[1,2,3].map(i=>({id:'age-'+i,aspect:{width:5,height:7},label:['I','II','III'][i-1],color:isSeven?'#58462f':'#364838'}));
 const renderer=createCardRenderer({document:doc,definitions,backs,factories,numbers:ctx.numbers});
 const projection=d=>d?.face==='front'?{id:d.id,face:'front',definitionId:d.definitionId,selectable:!!d.selectable}:d?.face==='back'?{id:d.id,face:'back',backKey:d.backKey,selectable:false}:null;
 const inspector=createCardInspector({root,renderer,getCard:(_,id)=>projection(getView().game.draft.find(d=>d.id===id)),canInspect:(_,v)=>v.face==='front'});
 const handles=[],anchors=new Map();let tokenRevision=0,mapHandle=null,mapNode=null,mapData=[],origin=null,disposed=false;
 const tokenDefs=[{type:'coin',kind:'chip',label:'주화',size:21,stack:'compact',material:'metal',fallback:{shape:'circle',color:'#b38c36',glyph:'●'}},{type:'military',kind:'pawn',label:'군사 말',size:24,material:'wood',fallback:{shape:'pawn',color:'#a2493c',glyph:'⚔'}},...['0','1'].flatMap((x,i)=>[{type:'unit-'+x,kind:'miniature',label:i?'사우론 병력':'원정대 병력',size:17,stack:'compact',fallback:{shape:'pawn',color:i?'#983e36':'#648b58',glyph:i?'S':'F'}},{type:'fort-'+x,kind:'marker',label:i?'사우론 요새':'원정대 요새',size:17,material:'wood',fallback:{shape:'square',color:i?'#a3483b':'#688e60',glyph:'▣'}}]),...(data.progressTokens??[]).map(t=>({type:'progress-'+t.id,kind:'chip',label:t.name??t.id,size:20,material:'wood',fallback:{shape:'circle',color:'#537c4b',glyph:'✦'}}))];
 const opts={definitions:tokenDefs,resolveAnchor:l=>anchors.get(l.zoneId),adapters:{numbers:ctx.numberMotion}};
 let token=null;try{token=ctx.tokens?.mount?ctx.tokens.mount(root,opts):mountTokenEngine(root,opts);}catch{}
 const zones=[],pieces=[];
 function anchor(id,parent,type,quantity=1,owner=null,layout='compact'){const n=el('span','duel-token-anchor');n.dataset.duelTokenAnchor=id;parent.append(n);anchors.set(id,n);zones.push({id,layout});if(quantity>0)pieces.push({id,type,quantity,owner,location:{zoneId:id,slot:0},visibility:'public',interactive:false});if(!token)n.textContent=type==='coin'?'●':type.startsWith('unit')?'♟'+quantity:type.startsWith('fort')?'▣':'◆';return n;}
 const legal=()=>getView().legalActions;
 function chooseRegion(id){const v=getView();if(v.pending?.kind==='move'){if(origin){const a=legal().find(x=>x.kind==='choose'&&x.option===origin+'>'+id);if(a){origin=null;commit(a);return;}}if(legal().some(x=>x.kind==='choose'&&x.option?.startsWith(id+'>'))){origin=id;root.querySelectorAll('[data-duel-region]').forEach(n=>n.dataset.valid=String(legal().some(a=>a.option===id+'>'+n.dataset.duelRegion)));return;}}const a=legal().find(x=>x.kind==='choose'&&x.option===id);if(a&&['deploy','remove_unit','remove_fortress','ally_remove_all'].includes(v.pending?.kind)){origin=null;commit(a);}}
 function resolveDrop(source,target){if(source.army){const a=legal().find(x=>x.kind==='choose'&&x.option===source.army+'>'+target.region);return a?[a]:[];}return legal().filter(a=>a.slot===source.slot&&(target.kind==='special'?a.kind==='wonder':a.kind===target.kind));}
 const drag=BoardDrag.mount(root,{selector:'.duel-card:enabled,[data-duel-army]',enabled:()=>!disposed,revision:()=>getView().revision,source:n=>n.dataset.duelArmy?{army:n.dataset.duelArmy}:{slot:n.dataset.slot},target:(p,s)=>{const n=BoardDrag.hitDOM(root,p,s.army?'[data-duel-region]':'[data-duel-drop]');return n?s.army?{region:n.dataset.duelRegion}:{kind:n.dataset.duelDrop}:null;},targets:s=>[...root.querySelectorAll(s.army?'[data-duel-region]':'[data-duel-drop]')].map(n=>s.army?{region:n.dataset.duelRegion}:{kind:n.dataset.duelDrop}),validate:(s,t)=>resolveDrop(s,t).length>0,commit:(s,t)=>{const a=resolveDrop(s,t);if(a.length===1){commit(a[0]);return true;}if(a.length>1){if(t.kind==='special')selectSpecial(s.slot);else selectCard(s.slot);return true;}return false;},highlightTargets:(s,ts)=>{for(const {target,ok} of ts){const n=[...root.querySelectorAll(s.army?'[data-duel-region]':'[data-duel-drop]')].find(x=>s.army?x.dataset.duelRegion===target.region:x.dataset.duelDrop===target.kind);if(n)n.dataset.valid=String(ok);}},end:()=>root.querySelectorAll('[data-valid]').forEach(n=>delete n.dataset.valid)});
 function begin(){inspector.reconcile();for(const h of handles.splice(0))h.dispose();anchors.clear();zones.length=0;pieces.length=0;mapHandle?.destroy();mapHandle=null;mapNode=null;mapData=[];origin=null;}
 function draft(v,selected){const g=v.game,n=el('div','duel-draft');const rows=Math.max(0,...g.draft.map(d=>d.row));n.style.setProperty('--rows',String(rows));if(isSeven){const cols=Math.max(1,...g.draft.map(d=>Math.abs(d.x)+1));n.style.setProperty('--duel-cols',String(cols));n.style.setProperty('--duel-gaps',String(cols-1));n.style.setProperty('--duel-height-factor',String(1.4*(1+.45*rows)));n.dataset.empty=String(!g.draft.length);}if(!g.draft.length){n.style.height='0';return n;}
 for(const d of g.draft){if(d.face==='empty')continue;const b=el('button','duel-card');b.type='button';b.dataset.face=d.face;b.dataset.slot=d.slotId;b.dataset.chosen=String(selected===d.slotId);b.disabled=!d.selectable;b.style.left='calc(50% + '+d.x/2+' * var(--duel-pitch, var(--dw)))';b.style.top='calc(var(--duel-offset, 0px) + '+d.row+' * var(--ds))';b.style.zIndex=String(d.row+1);b.onclick=()=>selectCard(d.slotId);const h=renderer.render(projection(d));handles.push(h);b.append(h.element);if(d.face==='back'){h.element.querySelector('.ba-card-body').append(el('div','duel-back-art',['I','II','III'][g.stage-1]));h.element.querySelector('.ba-card-fallback').hidden=true;}else{b.title=showDef(d.definitionId)+' · '+desc(cards[d.definitionId]);b.setAttribute('aria-label',showDef(d.definitionId));}const token=g.pantheon?.tokens?.[d.slotId];if(token!==undefined||g.allies?.slots.includes(d.slotId)){const badge=el('span','duel-card-badge',g.allies?.slots.includes(d.slotId)?'✦':typeof token==='number'?String(token):'◇');badge.title=g.allies?.slots.includes(d.slotId)?'힘 토큰':typeof token==='number'?'공물 '+token:'신화 토큰';b.append(badge);}if(g.allies?.forced?.some(f=>f?.slot===d.slotId)){const forced=el('span','duel-card-badge','!');forced.style.top='auto';forced.style.bottom='-4px';forced.title='그리마 강제 카드';b.append(forced);}n.append(b);}
 return n;}
 function city(panel,p,seat,g){const n=el('div','duel-city');if(isSeven){
 const fixed={},science=new Set(),choices=[];for(const id of p.cards){for(const e of cards[id]?.effects??[]){if(e.op==='produce')fixed[e.resource]=(fixed[e.resource]??0)+e.amount;if(e.op==='produce_choice')choices.push(e.resources.map(k=>names[k]??k).join('/'));if(e.op==='science')science.add(e.symbol);}}
 if(p.progress?.includes('law')||p.divinities?.includes('ishtar'))science.add('law');if(p.snakeSymbol)science.add(p.snakeSymbol);
 for(const k of ['wood','stone','clay','glass','papyrus']){const x=el('span','',names[k]+' '+(fixed[k]??0));x.style.background='#594831';n.append(x);}
 if(choices.length){const x=el('span','','선택 생산 '+choices.length);x.title=choices.join(' · ');n.append(x);}
 const sci=el('span','','과학 '+science.size+'/6');sci.style.background=colors.green;sci.title=[...science].map(showDef).join(' · ');n.append(sci);
 }for(const c of Object.keys(glyph)){const k=p.cards.filter(id=>cards[id]?.color===c).length;if(k){const x=el('span','',glyph[c]+' '+k);x.style.background=colors[c];x.title=names[c]??c;n.append(x);}}if(isSeven&&p.progress?.length)n.append(el('span','','진보 '+p.progress.length));if(p.protectedCoins)n.append(el('span','','보호 '+p.protectedCoins));if(p.divinities?.length)n.append(el('span','','신 '+p.divinities.length));if(g.allies)n.append(el('span','','힘 '+g.allies.power[seat]));if(!isSeven&&p.races?.length)n.append(el('span','','종족 '+p.races.length));panel.append(n);if(isSeven){
 const makeRow=(ids,title,wonder=false)=>{const row=el('div','duel-owned-row');row.dataset.owned=title;const all=el('button','duel-owned-all',title+' '+ids.length);all.type='button';all.onclick=()=>openOwned(ids,title);row.append(all);if(!ids.length)row.append(el('span','duel-owned-empty','아직 없음'));for(const id of ids){const b=el('button',wonder?'duel-wonder':'duel-owned-card',showDef(id));b.type='button';b.onclick=()=>openOwned([id],showDef(id));if(wonder){const built=p.built?.some(x=>x.id===id);b.dataset.built=String(!!built);b.textContent+=(built?' ✓':'');}else b.style.background=colors[cards[id]?.color]??'#4e493b';row.append(b);}panel.append(row);};
 makeRow(p.cards,'건물');makeRow(p.wonders??[],'불가사의',true);
 }const coin=el('span','duel-count');anchor('coin-'+seat,coin,'coin',p.coins);coin.append(el('span','',String(p.coins)));return coin;}
 function track(v){const g=v.game,n=el('div','duel-panel duel-track');
 if(isSeven){const line=el('div','duel-military');for(let i=-9;i<=9;i++){const x=el('span','duel-military-cell',i===0?'0':Math.abs(i));x.title='군사 '+i;if(i===g.military)anchor('military',x,'military',1,null,'single');if(g.pantheon?.minerva===i){x.style.outline='1px solid #dfcb81';x.title+=' · 미네르바';}line.append(x);}n.append(line);const progress=el('div','duel-progress');for(const id of g.progressDisplay){const x=el('span','duel-progress-item');x.title=showDef(id);anchor('progress-'+id,x,'progress-'+id,1,null,'single');x.append(el('small','',showDef(id)));progress.append(x);}n.append(progress);}
 else{const ring=el('div','duel-ring');ring.append(el('b','','원정대 '+g.ring[0]));const r=el('div','duel-ring-track');for(const [i,p] of g.ring.entries()){const x=el('i');x.style.left=Math.max(0,Math.min(100,(i===0?p:14-p)/14*100))+'%';if(i)x.style.background='#a3483b';r.append(x);}ring.append(r,el('b','','사우론 '+g.ring[1]));n.append(ring);
 mapNode=el('div','duel-map');n.append(mapNode);mapData=[...data.regionEdges.map(([a,b])=>({kind:'route',id:a+'-'+b,label:names[a]+' / '+names[b],points:[{x:pos[a][0],y:pos[a][1]},{x:pos[b][0],y:pos[b][1]}],color:g.allies?.edgeLocks.some(locks=>locks.includes([a,b].sort().join('>')))?'#c45749':'#8f7953',eligible:false,built:true,disabled:true})),...Object.entries(g.board).map(([id,b])=>({kind:'node',id,x:pos[id][0],y:pos[id][1],label:names[id]+' '+b.units.join(':'),color:b.fortress===0?'#75995e':b.fortress===1?'#ad5749':'#fff4d2',marked:legal().some(a=>a.kind==='choose'&&(a.option===id||a.option?.startsWith(id+'>')))}))];
 const regions=el('div','duel-regions');for(const [id,b] of Object.entries(g.board)){const x=el('button','',names[id]);x.type='button';x.dataset.duelRegion=id;if(v.pending?.kind==='move'&&legal().some(a=>a.option?.startsWith(id+'>')))x.dataset.duelArmy=id;x.onclick=()=>chooseRegion(id);const p=el('span','duel-region-pieces');for(let i=0;i<2;i++)if(b.units[i])anchor(id+'-army-'+i,p,'unit-'+i,b.units[i],i);if(b.fortress!==null)anchor(id+'-fort',p,'fort-'+b.fortress,1,b.fortress,'single');if(!b.units[0]&&!b.units[1]&&b.fortress===null)p.textContent='·';x.append(p);regions.append(x);}n.append(regions);}
 return n;}
 function dropbar(v,selected){const n=el('div','duel-dropbar');if(!v.game.draft.length||v.pending||v.result||!legal().some(a=>['build','discard','wonder','prepare_conspiracy'].includes(a.kind)))return n;for(const [kind,t] of [['build','건설'],['discard','판매'],['special',isSeven?'불가사의':'장소 선택']]){const b=el('button','',t);b.type='button';if(kind!=='special'||isSeven)b.dataset.duelDrop=kind;b.onclick=()=>{if(!selected){if(!isSeven&&kind==='special'){root.querySelector('.duel-actions')?.scrollIntoView({block:'nearest'});}return;}const a=resolveDrop({slot:selected},{kind});if(a.length===1)commit(a[0]);else if(a.length>1){if(kind==='special')selectSpecial(selected);else selectCard(selected);}};n.append(b);}const b=el('button','','확대');b.type='button';b.disabled=!selected;b.onclick=()=>{const d=v.game.draft.find(x=>x.slotId===selected);if(d)inspector.inspect('draft',d.id);};n.append(b);return n;}
 function finish(){if(mapNode){mapHandle=mountBoardMap(mapNode,{width:385,height:245,items:mapData,autoFocus:false,onSelect:chooseRegion});mapHandle.root.querySelector('svg')?.setAttribute('aria-label','가운데땅 7개 지역 지도');}if(token){const x=token.setView({revision:++tokenRevision,zones:[...zones],tokens:[...pieces]},{animate:false});if(!x.applied)throw Error('DUEL_TOKEN_VIEW_'+x.reason);}ctx.numberMotion?.paintSlots?.(root);}
 function capture(move,fx){const n=[...root.querySelectorAll('.duel-card')].find(n=>n.dataset.slot===move.slot);return n?{from:fx?.rect?.(n),node:n.cloneNode(true)}:null;}
 function effect(fx,cap,move,actor,before,after){if(!fx)return;const dst=root.querySelector('[data-duel-seat="'+actor+'"]');if(cap?.from&&cap.node&&dst){cap.node.style.cssText='position:relative;width:100%;height:100%;padding:0;transform:none;background:transparent;border:0;';if(move.kind==='discard')fx.play?.('discard',{...cap});else fx.play?.('play',{...cap,to:dst});}else if(move.kind==='choose'&&after.pending!==before.pending)fx.sfx?.('ui.tap');const revealed=after.game.draft.filter(d=>d.face==='front'&&before.game.draft.some(b=>b.id===d.id&&b.face==='back')).map(d=>[...root.querySelectorAll('.duel-card')].find(n=>n.dataset.slot===d.slotId)).filter(Boolean);if(revealed.length)fx.play?.('reveal',{els:revealed,power:1});if(after.result)fx.play?.(after.result.winner===actor?'win':'lose',{el:dst});}
 return {begin,draft,city,track,dropbar,finish,capture,effect,destroy(){disposed=true;drag.destroy();mapHandle?.destroy();token?.destroy();inspector.dispose();renderer.dispose();}};
}
