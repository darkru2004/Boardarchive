import * as E from './palm-island/engine.js';
import {createCardKit} from '../src/card-kit.js';
import {definitions as defs,DATA_STATUS} from './palm-island/data.js';
export const meta={id:'palm-island',name:'팜 아일랜드',version:'0.1.0',players:{min:1,max:1},minutes:15,autosave:{schema:1}};
const names={canoe:'카누 제작소',logger:'벌목장',quarry:'채석장',market:'시장',trade:'교역소',tool:'도구 제작소',housing:'주택',temple:'사원',round:'라운드'};
const glyph={canoe:'🛶',logger:'🌳',quarry:'⛰️',market:'🏪',trade:'⛵',tool:'🛠️',housing:'🏠',temple:'🏛️'};
const res={wood:'🪵',fish:'🐟',stone:'🪨'}, labels={store:'저장',rotate:'회전',flip:'뒤집기',pass:'패스'};
const bundle=b=>Object.keys(res).filter(k=>b[k]).map(k=>res[k]+' '+b[k]).join(' · ')||'무료';
const costs=a=>a===null?'불가':a.map(bundle).join(' / ');
const rules={newGame:({rng})=>({...E.newState(defs,()=>rng.next()),v:1}),currentSeat:()=>0,isOver:s=>s.over,legalMoves:s=>E.legalMoves(s,defs),applyMove(s,m){Object.assign(s,E.applyMove(s,m,defs));},botChoose:(s,traits,rng)=>({move:rng.pick(E.legalMoves(s,defs)),reason:'solo-test'}),result(s){const score=E.score(s,defs);return{ranking:[{seat:0,rank:1,score}],summary:score+'점',detail:{score,round:s.round,turn:s.turn,buildings:s.deck.filter(c=>c.type!=='round').map(c=>({name:names[c.type],face:c.face,vp:defs[c.type][c.face].vp}))}};}};
const CSS=`
.g-palm-island{box-sizing:border-box;display:block;height:100%;min-height:0;width:100%;max-width:100%;margin:auto;padding:8px;color:#f7eed6;background:linear-gradient(150deg,#233f36,#142b2c);font-family:var(--fk,system-ui);position:relative}
.g-palm-island *{box-sizing:border-box}.g-palm-island button{font:inherit;cursor:pointer;min-height:44px;color:inherit;background:#3b5546;border:1px solid #87947c;border-radius:9px;padding:5px;touch-action:manipulation}.g-palm-island button:disabled{opacity:.38;cursor:default}.g-palm-island button.on{outline:2px solid #f4c969;outline-offset:-2px}.g-palm-island .pi-hud,.g-palm-island .pi-next{display:flex;align-items:center;justify-content:space-between;gap:5px;font-weight:700}.g-palm-island .pi-main{min-height:0;display:grid;grid-template-rows:minmax(0,1fr) auto;gap:5px}.g-palm-island .pi-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;min-height:0;max-width:950px;width:100%;margin:auto}.g-palm-island .pi-card{background:#eadcb8;color:#302d20;display:flex;flex-direction:column;align-items:stretch;justify-content:space-between;overflow:hidden;min-height:0;border:2px solid #a39064;padding:6px;border-radius:12px;gap:3px;text-align:center}.g-palm-island .pi-card b{font-size:clamp(13px,3.6vw,21px)}.g-palm-island .pi-illustration{display:grid;place-items:center;flex:1;min-height:0;font-size:clamp(24px,9vw,88px);overflow:hidden;background:#aabca0;border-radius:7px}.g-palm-island .pi-illustration img{width:100%;height:100%;object-fit:contain;min-height:0}.g-palm-island .pi-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}.g-palm-island .pi-action-line{font-size:clamp(10px,2.9vw,15px);line-height:1.22}.g-palm-island .pi-res{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}.g-palm-island .pi-res button{font-size:clamp(10px,2.8vw,14px);min-width:0;overflow-wrap:anywhere}.g-palm-island .pi-note{font-size:12px;min-height:1.4em}.g-palm-island .pi-dock{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.g-palm-island .pi-dialog{max-height:90%;width:min(95%,600px);overflow:auto;background:#233e35;color:#fff4da;border:1px solid #b9a57c;border-radius:12px;padding:14px}.g-palm-island .pi-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.g-palm-island .pi-option{display:block;width:100%;margin:4px 0}.g-palm-island .pi-preview{font-size:12px}.g-palm-island .pi-small{font-size:11px;opacity:.85}.g-palm-island .pi-pay{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.g-palm-island .pi-footer{display:grid;gap:5px}.g-palm-island .pi-res .empty{border:1px dashed #758779;border-radius:8px;display:grid;place-items:center;font-size:12px;opacity:.6}
.g-palm-island .pi-board{height:100%;min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;gap:7px}
.g-palm-island .pi-main{grid-template-rows:minmax(0,1fr) auto}
.g-palm-island .pi-card-host{width:100%;height:100%;min-height:0;min-width:0;align-self:stretch;display:grid;align-items:center}
.g-palm-island .pi-card-host .ba-card-zone-header,.g-palm-island .pi-deck-host .ba-card-zone-header{display:none}
.g-palm-island button.ba-card-hand-item{padding:0;border:0;min-height:0;background:none;border-radius:0}
.g-palm-island .ba-card-hand-item .pi-card,.g-palm-island .ba-card-inspector-card .pi-card{width:100%;height:100%;padding:5%;font-size:8cqw}
.g-palm-island .ba-card .pi-card b{font-size:10cqw}.g-palm-island .ba-card .pi-small{font-size:7.8cqw}.g-palm-island .ba-card .pi-action-line{font-size:8.6cqw;line-height:1.18}.g-palm-island .ba-card .pi-illustration{font-size:29cqw}
.g-palm-island .pi-next{min-height:56px}.g-palm-island .pi-next>button{flex:1;min-width:0;font-size:12px;text-align:left}
.g-palm-island .pi-deck-host{width:56px;flex:none}.g-palm-island .pi-deck-host .ba-card-zone-decor{padding:0 6px 4px}.g-palm-island .pi-deck-host .ba-card-zone-decor>.ba-card{width:36px}.g-palm-island .pi-deck-host .ba-card-fallback{font-size:10px}
.g-palm-island .pi-card-host .ba-card-hand-selected>.ba-card{filter:drop-shadow(0 0 2px #ffc75c) drop-shadow(0 0 2px #ffc75c)}
.g-palm-island .pi-action-confirm{min-height:44px}
.g-palm-island .pi-choices{display:grid;grid-template-columns:1fr 1fr;gap:4px}
.g-palm-island .pi-next-face{display:block;font-size:11px;line-height:1.25}
@media(min-width:760px){.g-palm-island{max-width:1200px;padding:12px;gap:10px}.g-palm-island .pi-actions,.g-palm-island .pi-dock{grid-template-columns:repeat(4,minmax(0,1fr))}.g-palm-island .pi-res button{font-size:16px}}
/* Palm Island owns its viewport: the archive host has no definite height. */
.g-palm-island{height:calc(100vh - 10px - env(safe-area-inset-bottom,0px));height:calc(100dvh - 10px - env(safe-area-inset-bottom,0px));min-height:0;max-width:1200px;padding:clamp(6px,1.5vw,12px);overflow:hidden}
.g-palm-island .pi-board{grid-template-rows:auto minmax(0,1fr) auto auto;gap:clamp(5px,1.1dvh,10px)}
.g-palm-island .pi-hud{padding-right:42px;min-height:30px;font-size:clamp(12px,3.5vw,20px);white-space:nowrap}
.g-palm-island .pi-main{display:grid;grid-template-rows:minmax(0,1fr) auto;min-height:0;gap:6px}
.g-palm-island .pi-card-host{height:100%;min-height:0;display:grid;align-items:center;overflow:hidden}
.g-palm-island .pi-card-host .ba-card-hand{overflow:hidden}
.g-palm-island .pi-card-host .ba-card-zone{min-height:0}
.g-palm-island .pi-next{min-height:48px;gap:8px}
.g-palm-island .pi-next>button{min-height:48px;padding:5px 8px;font-size:clamp(12px,3.2vw,17px);line-height:1.2}
.g-palm-island .pi-next-face{font-size:clamp(11px,2.8vw,15px);line-height:1.25}
.g-palm-island .pi-deck-host{width:clamp(48px,13vw,78px)}
.g-palm-island .pi-deck-host .ba-card-zone-decor>.ba-card{width:clamp(32px,9vw,56px)}
.g-palm-island .pi-deck-host .ba-card-zone-decor{padding:0 3px 7px}
.g-palm-island .pi-storage{min-width:0}
.g-palm-island .pi-storage-head{display:flex;justify-content:space-between;gap:6px;font-size:clamp(11px,3vw,15px);margin-bottom:4px}
.g-palm-island .pi-res{grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
.g-palm-island .pi-stored-slot{min-width:0;position:relative;aspect-ratio:7/5;display:grid;align-items:center;border:1px dashed #82978677;border-radius:8px;overflow:hidden}
.g-palm-island .pi-stored-slot:empty::after,.g-palm-island .pi-stored-slot[data-empty="true"]::after{content:"빈 슬롯";position:absolute;inset:0;display:grid;place-items:center;font-size:10px;color:#b9c3ad;pointer-events:none}
.g-palm-island .pi-stored-slot .ba-card-zone-header,.g-palm-island .pi-stored-slot .ba-card-zone-empty{display:none}
.g-palm-island .pi-stored-slot .ba-card-hand{overflow:hidden}
.g-palm-island .pi-stored-slot button.ba-card-hand-item{min-height:0}
.g-palm-island .pi-stored-slot .ba-card-hand-selected>.ba-card{filter:drop-shadow(0 0 2px #ffdc73);margin-top:0}
.g-palm-island .pi-stored-face{height:100%;width:100%;display:grid;grid-template-columns:36% minmax(0,1fr);align-items:center;gap:3%;padding:5%;background:#eadcb8;color:#302d20;border:1px solid #a39064;border-radius:7%;overflow:hidden;text-align:center}
.g-palm-island .pi-stored-face .pi-illustration{height:100%;font-size:27cqw}
.g-palm-island .pi-stored-face .pi-stored-text{display:grid;gap:3px;min-width:0;align-content:center;font-size:12cqw;line-height:1.12;font-weight:700}
.g-palm-island .pi-stored-face .pi-stored-text small{font-size:10cqw;overflow-wrap:anywhere}
.g-palm-island .pi-footer{gap:4px}
.g-palm-island .pi-dock{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.g-palm-island .pi-dock>button,.g-palm-island .pi-action-confirm,.g-palm-island .pi-footer>button{min-height:44px;font-size:clamp(13px,3.6vw,17px);padding:5px}
.g-palm-island .pi-note{min-height:0;line-height:1.2;font-size:clamp(11px,3vw,14px)}
@media(min-width:760px){.g-palm-island .pi-dock{grid-template-columns:repeat(4,minmax(0,1fr))}.g-palm-island .pi-res{max-width:580px;margin:auto}.g-palm-island .pi-hud{padding-right:42px}.g-palm-island .pi-storage-head{max-width:580px;margin:0 auto 4px}}
@media(max-height:600px) and (orientation:landscape){.g-palm-island .pi-board{grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto}.g-palm-island .pi-hud{grid-column:1/-1}.g-palm-island .pi-main{grid-column:1;grid-row:2/4}.g-palm-island .pi-storage{grid-column:2;grid-row:2;align-self:start}.g-palm-island .pi-footer{grid-column:2;grid-row:3}.g-palm-island .pi-dock{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
function mount(container,ctx){
 const doc=container.ownerDocument, root=doc.createElement('section');root.className='g-palm-island';const style=doc.createElement('style');style.textContent=CSS;const sheets=['card-kit.css','card-hand.css','card-zones.css','card-adapters.css'].map(name=>{const l=doc.createElement('link');l.rel='stylesheet';l.href=new URL('../src/'+name,import.meta.url).href;return l});container.append(...sheets,style,root);
 let s=ctx.resumeState?.v===1&&Array.isArray(ctx.resumeState.deck)?ctx.resumeState:rules.newGame({rng:ctx.rng}), selected=null, action=null, paid=new Set(), release=null, disposed=false, sent=false;
 const fx=ctx.fx?.scope?.(root);
 const art=ctx.artAt?.('building')||[], order=Object.keys(E.COUNTS);
 const el=(tag,cls,text)=>{let n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
 const btn=(text,fn,disabled=false,cls='')=>{let b=el('button',cls,text);b.type='button';b.disabled=disabled;b.onclick=fn;return b};
 const dialog=el('dialog','pi-dialog'), board=el('div','pi-board'),activeHost=el('div','pi-card-host'),deckHost=el('div','pi-deck-host');const storedRow=el('div','pi-res'),storedHosts=Array.from({length:4},()=>el('div','pi-stored-slot'));storedRow.append(...storedHosts);root.append(dialog,board,activeHost,deckHost,storedRow);
 function show(title,body){dialog.replaceChildren(el('h3','',title),body,btn('닫기',()=>dialog.close()));if(!dialog.open)dialog.showModal();}
 function cardFace(type,faceIndex,view={}){
 const b=el('div','pi-card');b.append(el('b','',names[type]));
 if(type==='round'){b.append(el('div','pi-illustration',(view.round||s.round)+' / 8'));return b}
 const f=defs[type][faceIndex],ill=el('div','pi-illustration'),url=art[order.indexOf(type)*4+faceIndex];
 if(url){let img=el('img');img.src=url;img.alt=names[type];ill.append(img)}else ill.textContent=glyph[type];
 b.append(ill,el('div','pi-small','발전 면 '+(faceIndex+1)+' · ★ '+f.vp+(view.stored?' · 저장 중':'')));
 for(const a of ['store','rotate','flip'])b.append(el('div','pi-action-line',labels[a]+' '+costs(f[a])+(a==='store'&&f.store!==null?' → '+bundle(f.resources):'')));
 return b;
 }
 function storedFace(type,faceIndex){
 const face=defs[type][faceIndex],n=el('div','pi-stored-face'),ill=el('div','pi-illustration'),url=art[order.indexOf(type)*4+faceIndex];
 if(url){const img=el('img');img.src=url;img.alt='';ill.append(img)}else ill.textContent=glyph[type];
 const t=el('div','pi-stored-text');t.append(el('small','',names[type]),el('span','',bundle(face.resources)));n.append(ill,t);return n;
 }
 const cardDefinitions=[],factories={};
 for(const type of [...order,'round'])for(let f=0;f<(type==='round'?1:4);f++){
 const id=type+'-'+f;cardDefinitions.push({id,label:names[type]+(type==='round'?'':' · 발전 면 '+(f+1)),aspect:{width:5,height:7},renderer:'custom'});
 factories[id]=(_,view)=>cardFace(type,f,view.data||{});if(type!=='round'){const sid=id+'-stored';cardDefinitions.push({id:sid,label:names[type]+' · 저장 '+bundle(defs[type][f].resources),aspect:{width:7,height:5},renderer:'custom'});factories[sid]=()=>storedFace(type,f);}
 }
 let revision=0,lastStateKey=null;
 const kit=createCardKit({root,definitions:cardDefinitions,backs:[{id:'common',label:'섬',aspect:{width:5,height:7},color:'#345c4c'}],factories,fx:ctx.fx,fxOwner:'game',
 onIntent(intent){if(intent.type!=='activate')return;if(intent.zoneId.startsWith('stored-')){if(!action)return;const id=intent.cardIds[0].slice(7);if(paid.has(id))paid.delete(id);else paid.add(id);release=null;draw();return;}if(intent.zoneId!=='active')return;const id=intent.cardIds[0],v=E.project(s,defs),c=v.top.slice(0,2).find(x=>x.id===id);if(!c||c.type==='round'||c.stored)return;selected=id;action=null;paid.clear();release=null;draw();},
 onError(e){console.error('Palm Island card SDK',e)}});
 kit.mountZone(activeHost,{id:'active',heightLimit:()=>Math.max(72,activeHost.clientHeight)});
 kit.mountZone(deckHost,{id:'deck'});storedHosts.forEach((host,i)=>kit.mountZone(host,{id:'stored-'+i,heightLimit:()=>Math.max(0,host.clientHeight-2)}));
 function syncCards(v){
 const key=JSON.stringify([v.phase,v.turn,v.round,v.over,v.top.map(c=>[c.id,c.face,c.stored]),v.stored.map(c=>[c.id,c.face])]);
 if(key!==lastStateKey){
 const cards=v.phase==='play'?v.top.slice(0,2).map(c=>({id:c.id,face:'front',definitionId:c.type+'-'+(c.face??0),selectable:c.type!=='round'&&!c.stored,data:{stored:!!c.stored,round:v.round}})):[];
 if(kit.setView({revision:++revision,zones:[{id:'active',role:'tableau',layout:'row',order:'locked',selection:'single',inspect:'front',cards,minCardPx:44,preferredCardPx:420,gap:7,padding:2,lift:4},{id:'deck',role:'deck',layout:'stack',count:v.phase==='play'?Math.max(0,17-v.top.length):0,backKey:'common'},...storedHosts.map((_,i)=>{const c=v.stored[i];return{id:'stored-'+i,role:'reserved',layout:'row',selection:'single',order:'locked',minCardPx:20,preferredCardPx:150,gap:0,padding:0,lift:0,cards:c?[{id:'stored-'+c.id,face:'front',definitionId:c.type+'-'+c.face+'-stored',selectable:true}]:[]}})]}))lastStateKey=key;
 }
 kit.setSelection('active',selected?[selected]:[]);storedHosts.forEach((host,i)=>{const c=v.stored[i];host.dataset.empty=String(!c);if(c){host.dataset.stored=c.id;kit.setSelection('stored-'+i,paid.has(c.id)?['stored-'+c.id]:[]);}else{delete host.dataset.stored;kit.setSelection('stored-'+i,[]);}});kit.refreshLayout();
 }
 function inspect(c){const wrap=el('div','pi-list');for(let i=0;i<4;i++){const n=el('div','pi-card');n.append(el('b','',names[c.type]+' '+(i+1)),el('div','','★ '+defs[c.type][i].vp),el('small','','저장 '+costs(defs[c.type][i].store)),el('small','','자원 '+bundle(defs[c.type][i].resources)),el('small','','회전 '+costs(defs[c.type][i].rotate)),el('small','','뒤집기 '+costs(defs[c.type][i].flip)));wrap.append(n)}show('건물 발전 정보',wrap)}
 function apply(m){
 if(disposed||s.over||!m)return;
 const old=m.id?kit.getAnchor('active',m.id):null,from=old&&fx?.rect?.(old),prev=s.deck.find(x=>x.id===m.id),oldRound=s.round;
 const flight=prev&&from&&fx?.on?cardFace(prev.type,prev.face,{stored:prev.stored}):null;
 rules.applyMove(s,m);ctx.autosave?.(JSON.parse(JSON.stringify(s)));selected=null;action=null;paid.clear();release=null;draw();
 if(m.action!=='begin'){
 const storedTarget=board.querySelector('[data-stored="'+m.id+'"]'),target=m.action==='store'&&storedTarget?storedTarget:deckHost;
 const to=fx?.rect?.(target);
 if(flight&&to&&fx?.fly){
 const scale=Math.max(.15,Math.min(.75,to.w/from.w,to.h/from.h));
 Promise.resolve(fx.fly({from,to,node:flight,size:{w:from.w,h:from.h},dur:320,spin:m.action==='store'?90:m.action==='rotate'?180:0,flip:m.action==='flip',scale,hide:false,land:false,trail:false})).catch(()=>{});
 }
 if(s.over)fx?.play?.('score',{to:board,amount:E.score(s,defs)});
 else fx?.sfx?.(m.action==='flip'||m.action==='rotate'?'card.flip':m.action==='store'?'card.play':'card.slide');
 if(s.round!==oldRound&&!s.over&&fx?.on)fx?.anim?.(board.querySelector('.pi-hud'),[{opacity:.55},{opacity:1}],{duration:300});
 }
 }
 function draw(){
 if(disposed)return;const v=E.project(s,defs);board.replaceChildren();const hud=el('div','pi-hud');hud.append(el('span','','라운드 '+v.round+' / 8'),el('span','','★ '+v.score+'점'),el('span','','남은 '+v.remaining+'장'));board.append(hud);
 if(s.phase==='setup'){activeHost.remove();deckHost.remove();storedRow.remove();const main=el('div','pi-main');main.style.gridTemplateRows='auto minmax(0,1fr)';main.append(el('div','','시작 전 덱 순서를 확인할 수 있어. 시작하면 앞 3장만 확인 가능.'));const list=el('div','pi-list');list.style.cssText='overflow:auto;min-height:0';for(const c of v.setup)list.append(btn(names[c.type],()=>c.type!=='round'&&inspect(c),c.type==='round'));main.append(list);board.append(main,btn('게임 시작',()=>apply({action:'begin'})));return}
 if(v.over){activeHost.remove();deckHost.remove();storedRow.remove();kit.cancel();const main=el('div','pi-main');const detail=el('div','pi-list');detail.style.cssText='overflow:auto;min-height:0';for(const c of v.final){detail.append(el('div','pi-card',names[c.type]+' · '+c.active.vp+'점'))}main.append(detail,el('b','',v.score+'점 · '+(v.score>=40?'탁월':v.score>=30?'우수':v.score>=20?'준수':v.score>=10?'개선 필요':'')));board.append(main,btn('결과 기록',()=>{if(sent)return;sent=true;ctx.clearAutosave?.();ctx.finish(rules.result(s))}));return}
 if(!v.top.slice(0,2).some(c=>c.id===selected&&!c.stored&&c.type!=='round'))selected=v.top[0].id;
 const main=el('div','pi-main');main.append(activeHost);
 const next=el('div','pi-next'),upcoming=v.top[2];const preview=btn('다음: '+(names[upcoming?.type]||'없음'),()=>{if(upcoming?.active)inspect(upcoming)},!upcoming?.active);if(upcoming?.active)preview.append(el('span','pi-next-face','★ '+upcoming.active.vp+' · 저장 '+costs(upcoming.active.store)+' · 회전 '+costs(upcoming.active.rotate)+' · 뒤집기 '+costs(upcoming.active.flip)));next.append(preview,deckHost);main.append(next);board.append(main);
 const storage=el('div','pi-storage'),head=el('div','pi-storage-head');head.append(el('b','','저장 카드 '+v.stored.length+' / 4'),el('span','',action?'지불할 카드 선택':'카드별 자원 묶음'));storage.append(head,storedRow);board.append(storage);
 const footer=el('div','pi-footer'),dock=el('div','pi-dock'),choices=v.moves.filter(m=>m.id===selected);
 for(const a of ['store','rotate','flip'])dock.append(btn(labels[a]+(a==='store'?' 90°':a==='rotate'?' 180°':' ⇄'),()=>{action=a;paid.clear();release=null;draw()},!choices.some(m=>m.action===a),action===a?'on':''));
 dock.append(btn('맨 앞 카드 패스',()=>apply(v.moves.find(m=>m.action==='pass'))));footer.append(dock);const info=btn('선택 카드 발전 정보',()=>{let c=v.top.find(c=>c.id===selected);if(c)inspect(c)});info.className='pi-action-confirm';
 if(action){const candidates=choices.filter(m=>m.action===action), same=candidates.filter(m=>m.pay.length===paid.size&&m.pay.every(id=>paid.has(id))), matching=same.filter(m=>!m.release||m.release===release);
 const c=v.top.find(c=>c.id===selected);const nf=action==='rotate'?[1,0,3,2][c.face]:action==='flip'?[3,2,1,0][c.face]:c.face;const after=defs[c.type][nf];footer.append(el('div','pi-note',labels[action]+' 비용: '+costs(c.active[action])+' · '+(same.length?'지불 가능':'저장 카드 선택')+(action!=='store'?' → 발전 면 '+(nf+1)+' · ★ '+after.vp:'')));
 if(same.some(m=>m.release)){const rr=el('div','pi-pay');for(const id of [...new Set(same.map(m=>m.release).filter(Boolean))]){const sc=v.stored.find(c=>c.id===id);rr.append(btn('해제: '+names[sc.type]+' '+bundle(sc.active.resources),()=>{release=id;dialog.close();draw()},false,release===id?'on':''))}footer.append(btn(release?'해제 카드: '+names[v.stored.find(c=>c.id===release)?.type]:'저장 한 장 해제 선택',()=>show('해제할 저장 카드',rr)));}
 footer.append(btn('행동 확정',()=>{if(matching.length)apply(matching[0])},!matching.length,'on'));
 }else footer.append(info);
 board.append(footer);syncCards(v);
 }
 draw();return{destroy(){disposed=true;kit.dispose();dialog.close?.();root.remove();style.remove();sheets.forEach(l=>l.remove());}};
}
export default {meta,...rules,mount};
export {defs as definitions,DATA_STATUS};
