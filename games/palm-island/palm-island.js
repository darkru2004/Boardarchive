import * as E from './palm-island/engine.js';
import {createCardKit} from '../src/card-kit.js';
import {BoardDrag} from '../src/board-drag.js';
import {definitions as defs,DATA_STATUS} from './palm-island/data.js';
export const meta={id:'palm-island',name:'팜 아일랜드',version:'0.1.0',players:{min:1,max:1},minutes:15,autosave:{schema:1}};
const names={canoe:'카누 제작소',logger:'벌목장',quarry:'채석장',market:'시장',trade:'교역소',tool:'도구 제작소',housing:'주택',temple:'사원',round:'라운드'};
const glyph={canoe:'🛶',logger:'🌳',quarry:'⛰️',market:'🏪',trade:'⛵',tool:'🛠️',housing:'🏠',temple:'🏛️'};
const res={wood:'🪵',fish:'🐟',stone:'🪨'}, labels={store:'저장',rotate:'회전',flip:'뒤집기',pass:'패스'};
const bundle=b=>Object.keys(res).filter(k=>b[k]).map(k=>res[k]+' '+b[k]).join(' · ')||'무료';
const costs=a=>a===null?'불가':a.map(bundle).join(' / ');
const rules={newGame:({rng})=>({...E.newState(defs,()=>rng.next()),v:1}),currentSeat:()=>0,isOver:s=>s.over,legalMoves:s=>E.legalMoves(s,defs),applyMove(s,m){Object.assign(s,E.applyMove(s,m,defs));},botChoose:(s,traits,rng)=>({move:rng.pick(E.legalMoves(s,defs)),reason:'solo-test'}),result(s){const score=E.score(s,defs);return{ranking:[{seat:0,rank:1,score}],summary:score+'점',detail:{score,round:s.round,turn:s.turn,buildings:s.deck.filter(c=>c.type!=='round').map(c=>({name:names[c.type],face:c.face,vp:defs[c.type][c.face].vp}))}};}};
const CSS=`
/* Palm Island layout: one stable play surface, SDK-owned cards/tokens, optional art. */
.g-palm-island{box-sizing:border-box;position:relative;width:100%;max-width:1280px;margin:auto;padding:clamp(6px,1.5vw,14px);height:calc(100vh - 10px - env(safe-area-inset-bottom,0px));height:calc(100dvh - 10px - env(safe-area-inset-bottom,0px));min-height:0;overflow:hidden;color:var(--v3-text,#fff4db);font-family:var(--fk,system-ui);background:var(--tm-background,linear-gradient(150deg,#416e62,#223e38));background-size:cover;background-position:center}
.g-palm-island[data-pi-art-bg="true"]{background:linear-gradient(#122f3026,#162d2b45),var(--pi-bg);background-size:cover;background-position:center}
.g-palm-island *{box-sizing:border-box}
.g-palm-island .pi-board{height:100%;min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;gap:clamp(5px,1dvh,12px)}
.g-palm-island .pi-panel{background:linear-gradient(150deg,var(--v3-surface,#385849),var(--v3-bg,#233c34));border:1px solid var(--v3-edge,#b4a27a);border-radius:12px;box-shadow:0 2px 6px #0004}
.g-palm-island button{font:inherit;cursor:pointer;min-width:0;min-height:44px;color:inherit;background:var(--v3-surface,#3d5948);border:1px solid var(--v3-edge,#a79b75);border-radius:9px;padding:5px;touch-action:manipulation}
.g-palm-island button:disabled{opacity:.4;cursor:default}
.g-palm-island button.on{outline:2px solid var(--v3-accent,#f4c969);outline-offset:-2px}
.g-palm-island .pi-hud{display:grid;grid-template-columns:1fr 1fr 1fr;align-items:center;gap:2px;padding:4px;margin-right:42px;min-height:36px;text-align:center;font-weight:750;font-size:clamp(10px,3vw,19px);font-variant-numeric:tabular-nums}
.g-palm-island .pi-hud>span{white-space:nowrap;min-width:0;padding:3px 2px}
.g-palm-island .pi-score{font-size:1.15em;color:var(--v3-accent,#ffda81)}
.g-palm-island .pi-main{min-height:0;min-width:0;display:grid;grid-template-columns:minmax(0,1fr) clamp(46px,15vw,110px);grid-template-rows:minmax(0,1fr);gap:clamp(3px,1vw,12px);align-items:stretch}
.g-palm-island .pi-card-host{min-width:0;min-height:0;height:100%;display:grid;align-items:center;overflow:hidden}
.g-palm-island .pi-card-host .ba-card-hand{overflow:hidden}
.g-palm-island .pi-card-host .ba-card-zone-header,.g-palm-island .pi-next-card .ba-card-zone-header,.g-palm-island .pi-deck-host .ba-card-zone-header,.g-palm-island .pi-stored-slot .ba-card-zone-header,.g-palm-island .pi-stored-slot .ba-card-zone-empty{display:none}
.g-palm-island button.ba-card-hand-item{padding:0;border:0;min-height:0;background:none;border-radius:0}
.g-palm-island .pi-card-host button.ba-card-hand-item,.g-palm-island .pi-stored-slot button.ba-card-hand-item{touch-action:none}
.g-palm-island .pi-card-host .ba-card-hand-selected>.ba-card,.g-palm-island .pi-stored-slot .ba-card-hand-selected>.ba-card{filter:drop-shadow(0 0 2px #ffe39b) drop-shadow(0 0 3px #ffc457)}
.g-palm-island .pi-card{position:relative;isolation:isolate;width:100%;height:100%;display:grid;grid-template-rows:15% 50% 35%;min-width:0;min-height:0;overflow:hidden;text-align:center;color:#35291c;background:#f2e3bf;border:1px solid #ae9463;border-radius:7%;padding:0 6%;box-shadow:inset 0 0 0 2px #fff8}
.g-palm-island .pi-frame-art{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;z-index:0;pointer-events:none}
.g-palm-island .pi-card.pi-art-frame{border:0;box-shadow:none}
.g-palm-island .pi-card>*:not(.pi-frame-art){position:relative;z-index:1}
.g-palm-island .pi-card-title{display:grid;place-items:center;font-size:clamp(8px,10cqw,40px);font-weight:800;line-height:1.04;min-width:0;overflow:hidden}
.g-palm-island .pi-illustration{display:grid;place-items:center;min-height:0;min-width:0;overflow:hidden;background:#a8c1a1;border-radius:5%;font-size:30cqw}
.g-palm-island .pi-art-frame .pi-illustration{background:transparent}
.g-palm-island .pi-illustration img{width:100%;height:100%;object-fit:contain;min-height:0;min-width:0}
.g-palm-island .pi-card .pi-card-bottom{display:grid;grid-template-rows:repeat(4,minmax(0,1fr));min-height:0;padding:1% 0 3%;gap:0}
.g-palm-island .pi-card .pi-small{display:flex;align-items:center;justify-content:center;font-size:clamp(6px,7.2cqw,28px);font-weight:750;white-space:nowrap}
.g-palm-island .pi-action-line{min-width:0;min-height:0;display:flex;align-items:center;gap:2%;line-height:1.05;font-size:clamp(6px,7.2cqw,28px);border-top:1px solid #8a71452b;text-align:left}
.g-palm-island .pi-action-line>.pi-symbol{width:11%;height:100%;max-height:1.15em;flex:none}
.g-palm-island .pi-action-line .pi-cost{flex:1;min-width:0;display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:0 2%;line-height:1.05}
.g-palm-island .pi-action-line.pi-unavailable{opacity:.45}
.g-palm-island .pi-symbol{display:inline-grid;place-items:center;vertical-align:middle;width:1.1em;height:1.1em;line-height:1;object-fit:contain;flex:none}
.g-palm-island .pi-bundle{display:inline-flex;align-items:center;justify-content:center;gap:.16em;white-space:nowrap;font-variant-numeric:tabular-nums}
.g-palm-island .pi-pair{display:inline-flex;align-items:center;gap:.05em;white-space:nowrap}
.g-palm-island .pi-next{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:0;min-width:0;text-align:center}
.g-palm-island .pi-next-label{font-weight:750;font-size:clamp(9px,2.7vw,16px);line-height:1.15;max-width:100%;overflow-wrap:anywhere}
.g-palm-island .pi-next-card{width:100%;height:clamp(56px,18vw,148px);min-width:0;overflow:hidden;display:grid;align-items:center}
.g-palm-island .pi-next-card .pi-card .pi-card-title{font-size:clamp(5px,11cqw,16px)}
.g-palm-island .pi-deck-host{width:82%;max-width:72px;min-width:0;flex:none}
.g-palm-island .pi-deck-host .ba-card-zone-decor{padding:0 3px 8px}
.g-palm-island .pi-deck-host .ba-card-zone-decor>.ba-card{width:100%}
.g-palm-island .pi-deck-host .ba-card-fallback{font-size:clamp(7px,2vw,12px)}
.g-palm-island .pi-storage{min-width:0;padding:6px;display:grid;gap:4px}
.g-palm-island .pi-storage-head{display:flex;justify-content:space-between;align-items:center;gap:4px;font-size:clamp(11px,3.2vw,17px)}
.g-palm-island .pi-storage-head span{font-size:.85em;opacity:.85}
.g-palm-island .pi-res{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;min-width:0}
.g-palm-island .pi-stored-slot{position:relative;min-width:0;aspect-ratio:7/5;max-height:100px;display:grid;align-items:center;overflow:hidden;border-radius:8px;border:1px solid #b9a47a55;background:#0002;box-shadow:inset 0 2px 5px #0003}
.g-palm-island .pi-stored-slot[data-empty="true"]::after{content:"+";position:absolute;inset:0;display:grid;place-items:center;color:inherit;opacity:.22;font-size:22px;pointer-events:none}
.g-palm-island .pi-stored-slot .ba-card-hand{overflow:hidden}
.g-palm-island .pi-stored-face{height:100%;width:100%;display:grid;grid-template-columns:38% minmax(0,1fr);align-items:center;gap:3%;padding:5%;background:#f2e3bf;color:#35291c;border:1px solid #ae9463;border-radius:7%;overflow:hidden;text-align:center}
.g-palm-island .pi-stored-face .pi-illustration{height:100%;font-size:27cqw}
.g-palm-island .pi-stored-text{display:grid;gap:3px;min-width:0;align-content:center;font-size:clamp(7px,12cqw,20px);font-weight:750;line-height:1.08}
.g-palm-island .pi-stored-text small{font-size:clamp(7px,10cqw,18px);overflow-wrap:anywhere}
.g-palm-island .pi-stored-text .pi-bundle{flex-wrap:wrap}
.g-palm-island .pi-resource-strip{display:grid;grid-template-columns:auto repeat(3,minmax(0,1fr));align-items:center;gap:4px;padding:3px 6px;border-radius:8px;min-height:32px;font-size:clamp(11px,3.2vw,17px);font-weight:750}
.g-palm-island .pi-resource-totals{display:contents}
.g-palm-island .pi-resource-cell{display:flex;justify-content:center;align-items:center;gap:4px;min-width:0}
.g-palm-island .pi-resource-anchor{display:flex;align-items:center;justify-content:center;height:25px;width:28px;flex:none}
.g-palm-island .pi-resource-anchor .ba-token{width:28px;height:25px}
.g-palm-island .pi-resource-anchor .ba-token-piece{top:1px;left:2px}
.g-palm-island .pi-resource-anchor .ba-token-count{display:none}
.g-palm-island .pi-resource-value{font-variant-numeric:tabular-nums;white-space:nowrap}
.g-palm-island .pi-footer{display:grid;grid-template-rows:auto auto;gap:5px;min-width:0}
.g-palm-island .pi-dock{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;padding:5px;min-width:0}
.g-palm-island .pi-dock>button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:clamp(50px,8dvh,76px);padding:4px 2px;font-size:clamp(10px,2.9vw,17px);font-weight:800;line-height:1.1;text-align:center;overflow-wrap:anywhere;box-shadow:0 2px 2px #0003}
.g-palm-island .pi-dock>button[data-pi-drop="store"]{--pi-action-color:#5e995b}
.g-palm-island .pi-dock>button[data-pi-drop="rotate"]{--pi-action-color:#4f8eae}
.g-palm-island .pi-dock>button[data-pi-drop="flip"]{--pi-action-color:#d4a34f}
.g-palm-island .pi-dock>button[data-pi-drop="pass"]{--pi-action-color:#9b876a}
.g-palm-island .pi-dock>button{border-bottom:3px solid var(--pi-action-color)}
.g-palm-island .pi-dock>button .pi-symbol{font-size:clamp(18px,5vw,30px);width:1.25em;height:1.25em}
.g-palm-island .pi-detail{min-width:0;height:clamp(112px,16dvh,150px);padding:6px;display:grid;grid-template-columns:clamp(36px,13vw,76px) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;gap:4px 8px;overflow:hidden}
.g-palm-island .pi-detail-art{grid-row:1;min-width:0;min-height:0;display:grid;place-items:center;background:#e5d4aa44;border-radius:7px;overflow:hidden;font-size:clamp(24px,7vw,42px)}
.g-palm-island .pi-detail-art img{width:100%;height:100%;object-fit:contain}
.g-palm-island .pi-detail-content{display:grid;align-content:start;gap:3px;min-width:0;overflow:hidden}
.g-palm-island .pi-detail-title{display:flex;align-items:center;justify-content:space-between;gap:4px;font-weight:800;font-size:clamp(12px,3.5vw,20px);line-height:1.15}
.g-palm-island .pi-detail-title small{font-size:.77em;font-weight:650;white-space:nowrap}
.g-palm-island .pi-detail-status,.g-palm-island .pi-note{font-size:clamp(10px,2.8vw,14px);line-height:1.17;overflow-wrap:anywhere}
.g-palm-island .pi-detail-costs{display:flex;flex-wrap:wrap;gap:3px 6px;font-size:clamp(10px,2.7vw,14px);line-height:1.08}
.g-palm-island .pi-detail-costs>span{display:inline-flex;align-items:center;gap:3px;min-width:0;flex-wrap:wrap}
.g-palm-island .pi-choices{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:4px;align-items:stretch}
.g-palm-island .pi-choices>button{min-height:44px;padding:3px;font-size:clamp(10px,3vw,15px);line-height:1.08;white-space:normal}
.g-palm-island .pi-dialog{max-height:90dvh;width:min(95%,660px);overflow:auto;background:var(--v3-surface,#314e3d);color:inherit;border:1px solid var(--v3-edge,#b9a57c);border-radius:12px;padding:12px}
.g-palm-island .pi-dialog::backdrop{background:#0009}
.g-palm-island .pi-dialog>button{width:100%;margin-top:8px}
.g-palm-island .pi-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.g-palm-island .pi-evolution-card{min-width:0;aspect-ratio:5/7;container-type:inline-size;position:relative}
.g-palm-island .pi-evolution-card[data-current="true"]{outline:3px solid #e4b969;border-radius:7%}
.g-palm-island .pi-pay{display:grid;grid-template-columns:1fr 1fr;gap:5px}
.g-palm-island [data-pi-drop].pi-drop-legal{outline:2px dashed #e8ce77;outline-offset:-2px}
.g-palm-island [data-pi-drop].pi-drop-hover{outline:3px solid #8be0a5;outline-offset:-3px;filter:brightness(1.12)}
.g-palm-island .pi-overview{overflow:auto;min-height:0;min-width:0;width:100%}
.g-palm-island .pi-overview .ba-card-zone-header{display:none}
.g-palm-island .pi-board[data-phase="setup"],.g-palm-island .pi-board[data-phase="finished"]{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto}
.g-palm-island .pi-board[data-phase="setup"]>.pi-main,.g-palm-island .pi-board[data-phase="finished"]>.pi-main{grid-row:2;grid-column:1;grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr)}
.g-palm-island .pi-board[data-phase="setup"]>button,.g-palm-island .pi-board[data-phase="finished"]>button{grid-row:3;grid-column:1}
@media(min-width:700px) and (orientation:portrait){.g-palm-island .pi-res{max-width:640px;width:100%;margin:auto}.g-palm-island .pi-storage{padding:8px}.g-palm-island .pi-next-card{height:148px}}
@media(orientation:landscape) and (min-aspect-ratio:5/4){.g-palm-island .pi-board[data-phase="play"]{grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto}.g-palm-island .pi-hud{grid-column:1/-1}.g-palm-island .pi-board[data-phase="play"]>.pi-main{grid-column:1;grid-row:2/4}.g-palm-island .pi-board[data-phase="play"]>.pi-storage{grid-column:2;grid-row:2;align-self:center}.g-palm-island .pi-board[data-phase="play"]>.pi-footer{grid-column:2;grid-row:3}.g-palm-island .pi-detail{height:clamp(104px,23dvh,160px)}.g-palm-island .pi-dock>button{min-height:48px;font-size:clamp(10px,1.4vw,16px)}.g-palm-island .pi-next-card{height:clamp(56px,20dvh,140px)}}
@media(max-height:700px) and (orientation:portrait){.g-palm-island .pi-board{gap:4px}.g-palm-island .pi-detail{height:108px}.g-palm-island .pi-dock>button{min-height:48px}.g-palm-island .pi-storage{padding:4px}.g-palm-island .pi-resource-strip{min-height:28px}.g-palm-island .pi-next-card{height:56px}}
`;
function mount(container,ctx){
 const doc=container.ownerDocument, root=doc.createElement('section');root.className='g-palm-island';const style=doc.createElement('style');style.textContent=CSS;const sheets=['card-kit.css','card-hand.css','card-zones.css','card-adapters.css','token-engine.css'].map(name=>{const l=doc.createElement('link');l.rel='stylesheet';l.href=new URL('../src/'+name,import.meta.url).href;return l});container.append(...sheets,style,root);
 let s=ctx.resumeState?.v===1&&Array.isArray(ctx.resumeState.deck)?ctx.resumeState:rules.newGame({rng:ctx.rng}), selected=null, action=null, paid=new Set(), release=null, disposed=false, sent=false;
 const fx=ctx.fx?.scope?.(root)||ctx.fx;const motion=ctx.numberMotion;let drag=null,tokenEngine=null,tokenRevision=0,tokenTotals=null,pendingCardEvents=[],renderedPhase=null;
 const order=Object.keys(E.COUNTS),artGroups=Object.fromEntries(['building','frame','resource','action','back','bg'].map(k=>[k,ctx.artAt?.(k)||[]])),art=artGroups.building;
 const artAt=(k,i=0)=>artGroups[k]?.[i]||null;const resolveArt=ref=>artAt(ref.group,ref.slot-1);
 const bg=artAt('bg');if(bg){root.style.setProperty('--pi-bg','url('+JSON.stringify(bg)+')');root.dataset.piArtBg='true';}
 const el=(tag,cls,text)=>{let n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
 const role=(n,id)=>{ctx.ui?.role?.(n,id);return n};
 const btn=(text,fn,disabled=false,cls='')=>{let b=el('button',cls,text);b.type='button';b.disabled=disabled;b.onclick=fn;return role(b,cls==='on'?'button-primary':'button-secondary')};
 const resourceNames={wood:'목재',fish:'생선',stone:'석재'},actionKeys=['store','rotate','flip'],actionGlyph={store:'↪',rotate:'↻',flip:'⇄',pass:'▶▶'};
 const artImage=(url,cls='')=>{const n=el('img',cls);n.src=url;n.alt='';n.draggable=false;return n};
 function symbol(group,key){const keys=group==='resource'?Object.keys(res):actionKeys,icon=artAt(group,keys.indexOf(key));return icon?artImage(icon,'pi-symbol'):el('span','pi-symbol',group==='resource'?res[key]:actionGlyph[key]);}
 function bundleView(b){const n=el('span','pi-bundle');for(const k of Object.keys(res))if(b[k]){const p=el('span','pi-pair');p.append(symbol('resource',k),el('span','',String(b[k])));n.append(p);}if(!n.childNodes.length)n.textContent='무료';return n;}
 function costView(a){const n=el('span','pi-cost');if(a===null){n.textContent='불가';return n;}a.forEach((b,i)=>{if(i)n.append(el('span','','/'));n.append(bundleView(b));});return n;}
 function illustration(type,faceIndex,cls='pi-illustration'){const n=el('div',cls),url=art[order.indexOf(type)*4+faceIndex];if(url)n.append(artImage(url));else n.textContent=glyph[type]||'◷';return n;}
 const panel=(cls,ui='panel-standard')=>role(el('div',cls+' pi-panel'),ui);
 const dialog=el('dialog','pi-dialog'),board=el('div','pi-board'),activeHost=el('div','pi-card-host'),deckHost=el('div','pi-deck-host'),nextHost=el('div','pi-next-card'),overviewHost=el('div','pi-overview');
 const hud=panel('pi-hud'),roundLabel=role(el('span'),'counter-resource'),scoreLabel=role(el('span','pi-score'),'counter-score'),remainingLabel=role(el('span'),'counter-resource');hud.append(roundLabel,scoreLabel,remainingLabel);
 const main=el('div','pi-main'),next=el('div','pi-next'),nextLabel=el('div','pi-next-label');next.append(nextLabel,nextHost,deckHost);main.append(activeHost,next);
 const storage=panel('pi-storage'),storageHead=el('div','pi-storage-head'),storageCount=el('b'),storageHint=el('span');storageHead.append(storageCount,storageHint);
 const storedRow=el('div','pi-res'),storedHosts=Array.from({length:4},()=>el('div','pi-stored-slot'));storedRow.append(...storedHosts);
 const resourceStrip=panel('pi-resource-strip'),resourceTotals=el('div','pi-resource-totals'),resourceAnchors={},resourceValues={};resourceStrip.append(el('b','','보유 자원'),resourceTotals);
 for(const k of Object.keys(res)){const cell=el('div','pi-resource-cell'),n=el('div','pi-resource-anchor'),value=el('span','pi-resource-value','0');cell.title=resourceNames[k];resourceAnchors[k]=n;resourceValues[k]=value;cell.append(n,value);resourceTotals.append(cell);}
 storage.append(storageHead,storedRow,resourceStrip);
 const footer=el('div','pi-footer'),dock=panel('pi-dock'),detail=panel('pi-detail'),detailArt=el('div','pi-detail-art'),detailContent=el('div','pi-detail-content'),detailControls=el('div','pi-choices');detail.append(detailArt,detailContent,detailControls);footer.append(dock,detail);
 root.append(dialog,board);board.append(hud,main,storage,footer);main.append(overviewHost);role(dialog,'panel-modal');storedRow.dataset.piDrop='store';activeHost.dataset.piDrop='pay';deckHost.dataset.piDrop='pass';let shellPhase=null;
 try{tokenEngine=ctx.tokens?.mount?.(root,{definitions:Object.keys(res).map(k=>({type:k,kind:'resource',label:{wood:'목재',fish:'생선',stone:'석재'}[k],size:23,material:'wood',artKey:'pi-resource-'+k,fallback:{shape:'circle',color:{wood:'#966b3f',fish:'#327c9d',stone:'#777d83'}[k],glyph:res[k]}})),resolveAnchor:l=>resourceAnchors[l.zoneId],resolveArt:id=>id.startsWith('pi-resource-')?artAt('resource',Object.keys(res).indexOf(id.slice(12))):null,onDiagnostic:code=>console.warn('Palm Island tokens',code)})||null}catch(e){console.warn('Palm Island tokens',e)}
 function syncResources(v){
 const totals=Object.fromEntries(Object.keys(res).map(k=>[k,v.stored.reduce((a,c)=>a+(c.active.resources[k]||0),0)]));
 if(!tokenEngine){for(const k of Object.keys(res))if(!resourceAnchors[k].childNodes.length)resourceAnchors[k].append(symbol('resource',k));}
 else if(!tokenTotals||Object.keys(res).some(k=>tokenTotals[k]!==totals[k])){
 const events=[];if(tokenTotals)for(const k of Object.keys(res)){const diff=totals[k]-tokenTotals[k];if(diff)events.push({id:'res-'+(tokenRevision+1)+'-'+k,kind:diff>0?'gain':'consume',type:k,quantity:Math.abs(diff),...(diff>0?{to:k}:{from:k})});}
 const snapshot={revision:++tokenRevision,zones:Object.keys(res).map(id=>({id,layout:'compact',showEmpty:true})),tokens:Object.keys(res).map(type=>({id:type,type,quantity:totals[type],visibility:'public',location:{zoneId:type},interactive:false}))};
 const result=tokenEngine.setView(snapshot,{animate:!!tokenTotals,events});if(result?.applied)tokenTotals=totals;
 }
 for(const k of Object.keys(res)){resourceValues[k].setAttribute('aria-label',resourceNames[k]+' '+totals[k]);if(motion?.bind)motion.bind(resourceValues[k],'pi-resource-'+k,totals[k],{tier:'text',semanticRole:'resource-count'});else resourceValues[k].textContent=String(totals[k]);}
 }
 function show(title,body){dialog.replaceChildren(el('h3','',title),body,btn('닫기',()=>dialog.close()));if(!dialog.open)dialog.showModal();}
 function cardFace(type,faceIndex,view={}){
 const b=el('div','pi-card'),frame=artAt('frame');if(frame){b.classList.add('pi-art-frame');b.append(artImage(frame,'pi-frame-art'));}
 b.append(el('b','pi-card-title',names[type]));
 if(type==='round'){b.append(el('div','pi-illustration',(view.round||s.round)+' / 8'),el('div','pi-small','라운드 종료'));return b;}
 const f=defs[type][faceIndex],bottom=el('div','pi-card-bottom');b.append(illustration(type,faceIndex),bottom);
 bottom.append(el('div','pi-small','발전 '+(faceIndex+1)+' · ★ '+f.vp+(view.stored?' · 저장':'') ));
 for(const a of actionKeys){const row=el('div','pi-action-line'+(f[a]===null?' pi-unavailable':''));row.setAttribute('aria-label',labels[a]+' '+costs(f[a])+(a==='store'&&f.store!==null?' → '+bundle(f.resources):''));row.append(symbol('action',a),el('span','',labels[a]),costView(f[a]));if(a==='store'&&f.store!==null)row.lastChild.append(el('span','','→'),bundleView(f.resources));bottom.append(row);}
 return b;
 }
 function storedFace(type,faceIndex){const face=defs[type][faceIndex],n=el('div','pi-stored-face'),t=el('div','pi-stored-text');t.append(el('small','',names[type]),bundleView(face.resources));n.append(illustration(type,faceIndex),t);return n;}
 const cardDefinitions=[],factories={};
 for(const type of [...order,'round'])for(let f=0;f<(type==='round'?1:4);f++){
 const id=type+'-'+f;cardDefinitions.push({id,label:names[type]+(type==='round'?'':' · 발전 면 '+(f+1)),aspect:{width:5,height:7},renderer:'custom',material:'glare'});
 factories[id]=(_,view)=>cardFace(type,f,view.data||{});if(type!=='round'){const sid=id+'-stored';cardDefinitions.push({id:sid,label:names[type]+' · 저장 '+bundle(defs[type][f].resources),aspect:{width:7,height:5},renderer:'custom',material:'glare'});factories[sid]=()=>storedFace(type,f);}
 }
 let revision=0,lastStateKey=null;
 const kit=createCardKit({root,definitions:cardDefinitions,backs:[{id:'common',label:'섬',aspect:{width:5,height:7},color:'#345c4c',art:{group:'back',slot:1}}],resolveArt,factories,fx:ctx.fx,numbers:ctx.numbers,numberMotion:motion,fxOwner:'card',
 onIntent(intent){if(intent.type!=='activate')return;if(intent.zoneId==='overview'){const id=intent.cardIds[0].slice(9);const c=s.deck.find(x=>x.id===id);if(c&&c.type!=='round')inspect(c);return;}if(intent.zoneId==='preview'){kit.inspect('preview',intent.cardIds[0]);return;}if(intent.zoneId.startsWith('stored-')){if(!action)return;const id=intent.cardIds[0].slice(7);if(paid.has(id))paid.delete(id);else paid.add(id);release=null;draw();return;}if(intent.zoneId!=='active')return;const id=intent.cardIds[0],v=E.project(s,defs),c=v.top.slice(0,2).find(x=>x.id===id);if(!c||c.type==='round'||c.stored)return;selected=id;action=null;paid.clear();release=null;draw();},
 onError(e){console.error('Palm Island card SDK',e)}});
 kit.mountZone(activeHost,{id:'active',heightLimit:()=>Math.max(72,activeHost.clientHeight)});
 kit.mountZone(deckHost,{id:'deck'});kit.mountZone(nextHost,{id:'preview',heightLimit:()=>Math.max(0,nextHost.clientHeight)});kit.mountZone(overviewHost,{id:'overview'});storedHosts.forEach((host,i)=>kit.mountZone(host,{id:'stored-'+i,heightLimit:()=>Math.max(0,host.clientHeight-2)}));
 function syncCards(v){
 const playing=v.phase==='play',key=JSON.stringify([v.phase,v.turn,v.round,v.over,v.top.map(c=>[c.id,c.face,c.stored]),v.stored.map(c=>[c.id,c.face])]);
 if(key!==lastStateKey){
 const view=(c,id,selectable)=>({id,face:'front',definitionId:c.type+'-'+(c.face??0),selectable,data:{stored:!!c.stored,round:v.round}});
 const cards=playing?v.top.slice(0,2).map(c=>view(c,c.id,c.type!=='round'&&!c.stored)):[];
 const preview=playing&&v.top[2]?[view(v.top[2],'next-'+v.top[2].id,true)]:[];
 const overview=v.phase==='setup'?v.setup.filter(c=>c.type!=='round'):v.over?v.final:[];
 const events=pendingCardEvents;pendingCardEvents=[];
 if(kit.setView({revision:++revision,events,fullSync:renderedPhase!==v.phase,zones:[{id:'active',role:'tableau',layout:'row',order:'locked',selection:'single',inspect:'front',cards,minCardPx:44,preferredCardPx:420,gap:7,padding:2,lift:4},{id:'preview',role:'tableau',layout:'row',order:'locked',selection:'single',inspect:'front',cards:preview,minCardPx:20,preferredCardPx:110,gap:0,padding:0,lift:0},{id:'overview',role:'collection',layout:'grid',columns:3,order:'locked',selection:'single',inspect:'public-list',cards:overview.map(c=>view(c,'overview-'+c.id,true)),minCardPx:44,preferredCardPx:220,gap:6,padding:3,lift:0},{id:'deck',role:'deck',layout:'stack',count:playing?Math.max(0,17-v.top.length):0,backKey:'common'},...storedHosts.map((_,i)=>{const c=playing?v.stored[i]:null;return{id:'stored-'+i,role:'reserved',layout:'row',selection:'single',order:'locked',inspect:'front',minCardPx:20,preferredCardPx:150,gap:0,padding:0,lift:0,cards:c?[{id:'stored-'+c.id,face:'front',definitionId:c.type+'-'+c.face+'-stored',selectable:true}]:[]}})]})){lastStateKey=key;renderedPhase=v.phase;}
 }
 kit.setSelection('active',selected?[selected]:[]);storedHosts.forEach((host,i)=>{const c=playing?v.stored[i]:null;host.dataset.empty=String(!c);if(c){host.dataset.stored=c.id;kit.setSelection('stored-'+i,paid.has(c.id)?['stored-'+c.id]:[]);}else{delete host.dataset.stored;kit.setSelection('stored-'+i,[]);}});kit.refreshLayout();
 }
 function setAction(id,a){const moves=E.legalMoves(s,defs).filter(m=>m.id===id&&m.action===a);if(!moves.length)return false;selected=id;action=a;paid.clear();release=null;const free=moves.find(m=>!m.pay.length&&!m.release);if(free&&moves.length===1)apply(free);else draw();return true;}
 function togglePayment(id){if(!action||!E.project(s,defs).stored.some(c=>c.id===id))return false;if(paid.has(id))paid.delete(id);else paid.add(id);release=null;draw();return true;}
 function dragAllowed(d,t){if(!t||s.over||s.phase!=='play')return false;if(d.kind==='pay')return t.id==='pay'&&!!action&&E.project(s,defs).stored.some(c=>c.id===d.id);return E.legalMoves(s,defs).some(m=>m.id===d.id&&m.action===t.id);}
 function markDrop(id,cls,on){for(const n of root.querySelectorAll('[data-pi-drop]'))if(n.dataset.piDrop===id)n.classList.toggle(cls,on);}
 drag=BoardDrag.mount(root,{selector:'.pi-card-host button.ba-card-hand-item,.pi-stored-slot button.ba-card-hand-item',enabled:()=>!disposed&&!s.over&&s.phase==='play'&&!dialog.open&&!root.querySelector('dialog[open]'),revision:()=>revision,keyboard:false,threshold:10,touchLift:0,source:n=>{const id=n.querySelector('[data-card-id]')?.dataset.cardId;if(!id)return null;if(id.startsWith('stored-'))return action?{id:id.slice(7),kind:'pay',label:'저장 자원'}:null;return E.legalMoves(s,defs).some(m=>m.id===id)?{id,kind:'action',label:n.getAttribute('aria-label')||'카드'}:null;},target:p=>{const n=BoardDrag.hitDOM(root,p,'[data-pi-drop]');return n?{id:n.dataset.piDrop}:null;},targets:d=>(d.kind==='pay'?['pay']:['store','rotate','flip','pass']).map(id=>({id})),validate:dragAllowed,ghost:(_d,n)=>{const x=BoardDrag.visualClone(n.querySelector('.ba-card')||n);Object.assign(x.style,{position:'relative',left:'0',top:'0',width:'100%',height:'100%',transform:'none',margin:'0'});return x;},highlightTargets:(_d,ts)=>{for(const n of root.querySelectorAll('[data-pi-drop]'))n.classList.remove('pi-drop-legal');for(const t of ts)if(t.ok)markDrop(t.target.id,'pi-drop-legal',true);},preview:(_d,t,v)=>{for(const n of root.querySelectorAll('[data-pi-drop]'))n.classList.remove('pi-drop-hover');if(t&&v.ok)markDrop(t.id,'pi-drop-hover',true);},commit:(d,t)=>{if(!dragAllowed(d,t))return false;if(d.kind==='pay')return togglePayment(d.id);if(t.id==='pass'){apply(E.legalMoves(s,defs).find(m=>m.action==='pass'&&m.id===d.id));return true;}return setAction(d.id,t.id);},onError:e=>console.warn('Palm Island drag',e)});
 function inspect(c){if(!c||c.type==='round')return;const wrap=el('div','pi-list');for(let i=0;i<4;i++){const n=el('div','pi-evolution-card');n.dataset.current=String(i===c.face);n.append(cardFace(c.type,i));wrap.append(n);}show(names[c.type]+' · 발전 정보',wrap);}
 function apply(m){
 if(disposed||s.over||!m)return;
 const old=m.id?kit.getAnchor('active',m.id):null,from=old&&fx?.rect?.(old),prev=s.deck.find(x=>x.id===m.id),oldRound=s.round,oldScore=E.score(s,defs),before=E.project(s,defs);
 const special=['store','rotate','flip'].includes(m.action),flight=special&&prev&&from&&fx?.on?cardFace(prev.type,prev.face,{stored:prev.stored}):null;
 if(m.action==='pass')pendingCardEvents.push({id:'pass-'+(s.turn+1),type:'discard',fromZone:'active',toZone:'deck',cardIds:[m.id]});
 for(const id of [...(m.pay||[]),...(m.release?[m.release]:[])]){const i=before.stored.findIndex(c=>c.id===id);if(i>=0)pendingCardEvents.push({id:'pay-'+(s.turn+1)+'-'+id,type:'transfer',fromZone:'stored-'+i,toZone:'deck',cardIds:['stored-'+id]});}
 rules.applyMove(s,m);ctx.autosave?.(JSON.parse(JSON.stringify(s)));selected=null;action=null;paid.clear();release=null;draw();
 if(m.action!=='begin'){
 const storedTarget=kit.getAnchor('stored-'+E.project(s,defs).stored.findIndex(c=>c.id===m.id),'stored-'+m.id),target=m.action==='store'&&storedTarget?storedTarget:deckHost;
 const event='pi:'+s.turn+':'+m.action;
 const after=E.project(s,defs);
 for(const k of Object.keys(res)){const total=v=>v.stored.reduce((a,c)=>a+(c.active.resources[k]||0),0),diff=total(after)-total(before);if(diff&&resourceAnchors[k]?.isConnected)void fx?.play?.('cardAction',{el:resourceAnchors[k],kind:diff>0?'absorb':'consume',sound:false,eventId:event+':'+k,power:1});}
 if(special)void fx?.play?.('cardAction',{el:target,kind:m.action==='store'?'absorb':'grow',sound:false,eventId:event+':card',power:1});
 const to=fx?.rect?.(target);
 if(flight&&to&&fx?.fly){
 const scale=Math.max(.15,Math.min(.75,to.w/from.w,to.h/from.h));
 Promise.resolve(fx.fly({from,to,node:flight,size:{w:from.w,h:from.h},dur:320,spin:m.action==='store'?90:m.action==='rotate'?180:0,flip:m.action==='flip',scale,hide:false,land:false,trail:false})).catch(()=>{});
 }
 if(special)fx?.sfx?.(m.action==='store'?'card.play':'card.flip');
 const delta=E.score(s,defs)-oldScore,scoreAnchor=board.querySelector('.pi-score');if(delta&&scoreAnchor){motion?.popup?.(scoreAnchor,delta,{kind:'score',art:true,size:28,prefix:'★ '});void fx?.play?.('cardAction',{el:scoreAnchor,kind:delta>0?'scoreChain':'penalty',eventId:event+':score',power:1});}
 if(s.over)fx?.play?.('score',{el:scoreAnchor||board});
 else if(s.round!==oldRound)fx?.play?.('roundEnd',{text:'라운드 '+oldRound+' 종료',sub:'다음 라운드 '+s.round+' / 8'});
 }
 }
 function draw(){
 if(disposed)return;const v=E.project(s,defs);board.dataset.phase=v.phase;
 if(shellPhase!==v.phase){
 shellPhase=v.phase;
 if(v.phase==='play'){board.replaceChildren(hud,main,storage,footer);main.replaceChildren(activeHost,next);}
 else{const overview=el('div','pi-main'),title=el('b','',v.over?v.score+'점 · '+(v.score>=40?'탁월':v.score>=30?'우수':v.score>=20?'준수':'개선 필요'):'시작 전 덱 순서 · 카드를 눌러 발전 정보 확인');overview.append(title,overviewHost);board.replaceChildren(hud,overview,btn(v.over?'결과 기록':'게임 시작',()=>{if(s.over){if(sent)return;sent=true;ctx.clearAutosave?.();ctx.finish(rules.result(s));}else apply({action:'begin'});},false,'on'));}
 }
 const bind=(node,key,value,o,fallback)=>{if(motion?.bind)motion.bind(node,key,value,o);else node.textContent=fallback;};
 bind(roundLabel,'pi-round',v.round,{prefix:'라운드 ',suffix:' / 8',tier:'text',semanticRole:'round',animate:false},'라운드 '+v.round+' / 8');
 bind(scoreLabel,'pi-score',v.score,{prefix:'★ ',suffix:'점',tier:'text',semanticRole:'score-total'},'★ '+v.score+'점');
 bind(remainingLabel,'pi-remaining',v.remaining,{prefix:'남은 ',suffix:'장',tier:'text',semanticRole:'deck-count'},'남은 '+v.remaining+'장');
 if(v.phase!=='play'){syncCards(v);return;}
 if(!v.top.slice(0,2).some(c=>c.id===selected&&!c.stored&&c.type!=='round')){selected=v.top[0].id;action=null;paid.clear();release=null;}
 const upcoming=v.top[2];nextLabel.textContent=upcoming?'다음 카드':'다음 없음';
 storageCount.textContent='저장 카드 '+v.stored.length+' / 4';storageHint.textContent=action?'지불할 카드 선택':'카드 단위 지불';syncResources(v);
 const choices=v.moves.filter(m=>m.id===selected);dock.replaceChildren();
 const actionButton=(a,label,fn,disabled=false)=>{const button=btn('',fn,disabled,action===a?'on':'');button.setAttribute('aria-label',label);button.dataset.piDrop=a;button.append(symbol('action',a),el('span','',label));dock.append(button);};
 for(const a of actionKeys)actionButton(a,labels[a]+(a==='store'?' 90°':a==='rotate'?' 180°':' ⇄'),()=>{action=a;paid.clear();release=null;draw();},!choices.some(m=>m.action===a));
 actionButton('pass','맨 앞 카드 패스',()=>apply(v.moves.find(m=>m.action==='pass')));
 const selectedCard=v.top.find(c=>c.id===selected&&c.active);detailArt.replaceChildren();detailContent.replaceChildren();detailControls.replaceChildren();
 if(selectedCard){const url=art[order.indexOf(selectedCard.type)*4+selectedCard.face];if(url)detailArt.append(artImage(url));else detailArt.textContent=glyph[selectedCard.type];const title=el('div','pi-detail-title');title.append(el('span','',names[selectedCard.type]),el('small','','발전 '+(selectedCard.face+1)+' · ★ '+selectedCard.active.vp));detailContent.append(title);
 if(action){
 const candidates=choices.filter(m=>m.action===action),same=candidates.filter(m=>m.pay.length===paid.size&&m.pay.every(id=>paid.has(id))),matching=same.filter(m=>!m.release||m.release===release);
 const nf=action==='rotate'?[1,0,3,2][selectedCard.face]:action==='flip'?[3,2,1,0][selectedCard.face]:selectedCard.face,after=defs[selectedCard.type][nf];
 const status=el('div','pi-detail-status');status.append(el('span','',labels[action]+' 비용 '),costView(selectedCard.active[action]));if(action==='store')status.append(el('span','',' → '),bundleView(selectedCard.active.resources));else status.append(el('span','',' → 발전 '+(nf+1)+' · ★ '+after.vp));
 detailContent.append(status,el('div','pi-note',same.length?(same.some(m=>m.release)&&!release?'해제할 저장 카드 선택':'지불 가능'):'저장 카드 탭 또는 끌어서 지불'));
 if(same.some(m=>m.release)){const rr=el('div','pi-pay');for(const id of [...new Set(same.map(m=>m.release).filter(Boolean))]){const sc=v.stored.find(c=>c.id===id);rr.append(btn(names[sc.type]+' '+bundle(sc.active.resources),()=>{release=id;dialog.close();draw();},false,release===id?'on':''));}detailControls.append(btn(release?'해제: '+names[v.stored.find(c=>c.id===release)?.type]:'해제 카드 선택',()=>show('해제할 저장 카드',rr)));}
 else detailControls.append(btn('취소',()=>{action=null;paid.clear();release=null;draw();}));
 detailControls.append(btn('행동 확정',()=>{if(matching.length)apply(matching[0]);},!matching.length,'on'));
 }else{const list=el('div','pi-detail-costs');for(const a of actionKeys){const line=el('span');line.append(symbol('action',a),el('span','',labels[a]),costView(selectedCard.active[a]));if(a==='store'&&selectedCard.active.store!==null)line.append(el('span','','→'),bundleView(selectedCard.active.resources));list.append(line);}detailContent.append(list);detailControls.append(btn('선택 카드 발전 정보',()=>inspect(selectedCard)),btn('카드 확대',()=>kit.inspect('active',selected)));}
 }else{detailContent.append(el('div','pi-detail-title','카드 선택'));detailControls.append(btn('발전 정보',()=>{},true),btn('카드 확대',()=>{},true));}
 syncCards(v);
 }

 draw();return{destroy(){disposed=true;drag?.destroy();tokenEngine?.destroy();kit.dispose();dialog.close?.();root.remove();style.remove();sheets.forEach(l=>l.remove());}};
}
export default {meta,...rules,mount};
export {defs as definitions,DATA_STATUS};
