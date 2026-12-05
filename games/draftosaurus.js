import core from '../core/draftosaurus-rules.js';
import ai from '../core/draftosaurus-ai.js';
import {BoardSpace} from '../core/board-space.js';
import {BoardDrag} from '../src/board-drag.js';
import {mountTokenEngine} from '../src/token-engine.js';
import {createDicePresenter} from '../src/dice-presenter.js';
export const meta={id:'draftosaurus',name:'드래프토사우루스',version:'0.1.0-dev',players:{min:2,max:5},minutes:15,autosave:{schema:1}};
export function newGame({players,rng,options={}}){return core.newGame({count:players.length,seed:Math.floor(rng.next()*4294967296),...options,count:players.length});}
export const currentSeat=s=>s.pending.findIndex(x=>!x);
export const isOver=s=>s.phase==='done';
export const legalMoves=s=>isOver(s)?[]:core.choices(s,currentSeat(s));
export function applyMove(s,m){if(!core.submit(s,currentSeat(s),m,s.turn))throw Error('illegal move');}
export function botChoose(s,traits={},rng,opts={}){const seat=opts.seat??currentSeat(s);return {move:ai.choose(core.viewFor(s,seat),seat,'normal',traits),reason:'draft-value'};}
export function result(s){const r=core.result(s);return {ranking:r.scores.map((x,seat)=>({seat,score:x.total,rank:1+r.scores.filter(y=>y.total>x.total||y.total===x.total&&y.trex<x.trex).length})),summary:'공룡원 점수 정산',detail:r};}
export const viewFor=core.viewFor;
const colors=['#bb3f37','#267da8','#b98a20','#398148','#d76b25','#bd679a','#70564b','#477986'];
const glyphs=['티','스','트','파','피','디','수','익'];
const def=core.types.map((type,i)=>({type,kind:'miniature',label:core.names[i],artKey:type,size:30,material:'wood',stack:'single',fallback:{shape:'pawn',color:colors[i],glyph:glyphs[i]}}));
const nameOf=id=>core.names[core.types.indexOf(core.sp(id))]||'공룡';
const styleText=`
.g-drafto{box-sizing:border-box;width:100%;height:var(--draft-h,calc(100dvh - 20px));min-height:0;max-width:1440px;margin:auto;display:grid;grid-template-rows:auto auto minmax(0,1fr) auto auto;gap:5px;padding:5px;background:#173e32;color:#f6eedb;border-radius:10px;overflow:hidden;font:inherit}
.g-drafto *{box-sizing:border-box}.g-drafto button,.g-drafto select{font:inherit;color:inherit;background:#355647;border:1px solid #819b7e;border-radius:7px;min-height:40px;cursor:pointer}.g-drafto button:disabled{opacity:.42;cursor:default}.g-drafto .d-players{display:grid;grid-template-columns:repeat(var(--d-n),minmax(0,1fr));gap:4px}.g-drafto .d-player{height:54px;position:relative;min-width:0;display:grid;grid-template-columns:26px minmax(0,1fr);align-items:center;gap:3px;padding:3px;text-align:left}.g-drafto .d-player[data-active=true]{border:2px solid #f5cb68}.g-drafto .d-av{width:26px;height:26px;overflow:hidden;border-radius:50%}.g-drafto .d-name{font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.g-drafto .d-score{font-weight:800;font-size:16px}.g-drafto .d-ready{font-size:10px;line-height:12px}.g-drafto .d-speech{position:absolute;top:100%;left:0;z-index:30;width:128px;background:#fff2d5;color:#243d2e;padding:5px;border-radius:6px;font-size:11px;pointer-events:none;box-shadow:0 2px 8px #0006}.g-drafto .d-info{display:flex;align-items:center;gap:5px;min-height:52px}.g-drafto .d-die{width:66px;flex:none}.g-drafto .d-die-fallback{text-align:center;font-size:15px;font-weight:bold}.g-drafto .d-status{font-size:12px;flex:1;line-height:1.4}.g-drafto .d-zoom{display:flex;gap:3px}.g-drafto .d-zoom button{width:34px;min-height:34px;padding:0;font-size:11px}.g-drafto .d-zoom button[aria-pressed=true]{background:#9a7031}
.g-drafto .d-board{position:relative;overflow:hidden;min-height:0;background:#21483b;border:1px solid #5c8266;border-radius:9px;touch-action:none}.g-drafto .d-world{position:absolute;width:360px;transform-origin:0 0;display:flex;flex-direction:column;gap:6px;padding:8px;background:#c8d7a4;color:#203b2b;border-radius:9px}.g-drafto .d-base{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 54px minmax(0,1fr);grid-template-rows:repeat(3,100px);gap:4px}.g-drafto .d-pen{position:relative;min-width:0;border:2px solid #6b7650;background:#e7ddb0;border-radius:10px;display:flex;flex-direction:column;align-items:stretch;padding:3px;overflow:hidden}.g-drafto .d-pen[data-land=wood]{background:#b0c38b}.g-drafto .d-pen[data-legal=true],.g-drafto .d-slot[data-legal=true]{outline:3px solid #f8f6a0;outline-offset:-3px;box-shadow:inset 0 0 12px #fff8}.g-drafto .d-pen[data-chosen=true],.g-drafto .d-slot[data-chosen=true]{outline:3px solid #efa52c;outline-offset:-3px}.g-drafto .d-label{min-height:24px;padding:1px;font-size:11px;color:#263724;background:#ffffff64;border:0;white-space:normal;text-align:center}.g-drafto .d-pieces{min-height:0;flex:1;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:0;pointer-events:none}.g-drafto .d-river{grid-column:2;grid-row:1/4;background:#72b1c5;border-color:#4b8a9f}.g-drafto .d-pyramid{display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(3,23px);gap:1px;justify-items:stretch}.g-drafto .d-slot{display:grid;place-items:center;min-width:0;border:1px dashed #897450;background:#fff5d3;border-radius:4px;position:relative;font-size:10px}.g-drafto .d-slot .ba-token{position:absolute;pointer-events:none}.g-drafto .d-exp{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;min-height:65px}.g-drafto .d-exp .d-pen{min-height:51px}.g-drafto .d-exp .d-label{font-size:10px}
.g-drafto .d-world .ba-token{width:23px!important;height:23px!important;min-width:0!important;min-height:0!important;overflow:visible}.g-drafto .d-world .ba-token-piece{transform:scale(.7);transform-origin:center}.g-drafto .d-hand{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:2px;min-height:48px;max-width:620px;width:100%;margin:auto}.g-drafto .d-hand-slot{display:grid;place-items:center;min-width:0;min-height:44px;border:1px dashed #607f6c;border-radius:6px}.g-drafto .d-hand .ba-token{touch-action:none;cursor:grab;margin:0;min-width:0!important;max-width:100%}.g-drafto .d-actions{display:flex;gap:4px;align-items:stretch;min-height:44px}.g-drafto .d-actions select{min-width:0;flex:1;font-size:11px}.g-drafto .d-confirm{flex:none;background:#8d6f2c!important;padding:0 13px;font-weight:bold}.g-drafto .d-reset{padding:0 8px;font-size:12px}.g-drafto .d-setup{grid-row:1/-1;display:grid;align-content:center;gap:12px;max-width:400px;width:100%;margin:auto;padding:15px}.g-drafto .d-setup label{display:flex;justify-content:space-between;align-items:center;gap:10px}.g-drafto .d-setup select{min-width:140px}.g-drafto .d-setup p{font-size:12px;line-height:1.5}
body.immersive .g-drafto .d-players{padding-right:40px}
@media (orientation:landscape) and (max-height:650px){.g-drafto{grid-template-columns:minmax(0,1fr) minmax(270px,36%);grid-template-rows:auto auto auto minmax(0,1fr)}.g-drafto .d-players{grid-column:1/3;grid-row:1}.g-drafto .d-board{grid-column:1;grid-row:2/5}.g-drafto .d-info{grid-column:2;grid-row:2}.g-drafto .d-hand{grid-column:2;grid-row:3;grid-template-columns:repeat(4,minmax(0,1fr))}.g-drafto .d-actions{grid-column:2;grid-row:4;align-self:start}}
@media(min-width:900px){.g-drafto .d-player{height:64px;grid-template-columns:38px minmax(0,1fr)}.g-drafto .d-av{width:38px;height:38px}.g-drafto .d-name{font-size:13px}.g-drafto .d-score{font-size:20px}}
`;
export function mount(container,ctx){
 const root=document.createElement('section');root.className='g-drafto';container.append(root);const style=document.createElement('style');style.textContent=styleText;root.append(style);
 const el=(tag,cls,parent,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;parent?.append(n);return n};
 const btn=(parent,txt,fn,cls='')=>{const b=el('button',cls,parent,txt);b.type='button';b.addEventListener('click',fn);return b};
 const players=ctx.players,me=players.find(p=>p.human)?.seat??0;
 let panMode=false,dead=false,s=null,timer=0,speechTimer=0,finishTimer=0,drag=null,token=null,dice=null,fx=null,ro=null,gestures=null,rev=0,selected=null,target=null,shown=me,choice=null,lastTurn=-1,finished=false,view=null,heads=[],areas=new Map(),anchors=new Map(),handSlots=[],camera=null,setup=null;
 const vv=window.visualViewport;
 const resize=()=>{const r=root.getBoundingClientRect();root.style.setProperty('--draft-h',Math.max(220,Math.floor((vv?vv.offsetTop+vv.height:window.innerHeight)-r.top-8))+'px')};
 resize();window.addEventListener('resize',resize);vv?.addEventListener('resize',resize);
 function selectField(parent,label,options){const l=el('label','',parent,label),n=el('select','',l);for(const [value,text] of options){let o=el('option','',n,text);o.value=value}return n}
 if(!ctx.resumeState){setup=el('div','d-setup',root);el('strong','',setup,'공룡원 선택');const side=selectField(setup,'보드',[['summer','여름'],['winter','겨울']]);const exp=selectField(setup,'확장',[['none','본판'],['marina','마리나 (개발판)'],['aerial','에어리얼 (개발판)'],['both','양쪽 확장 (개발판)']]);const level=selectField(setup,'AI',[['normal','보통'],['easy','쉬움'],['hard','어려움'],['expert','전문가 (휴리스틱)']]);el('p','',setup,'확장 보드의 일부 슬롯은 임시 설계이며 원작과 다를 수 있습니다.');btn(setup,'시작',()=>{const v=exp.value;s=newGame({players,rng:ctx.rng,options:{side:side.value,marina:v==='marina'||v==='both',aerial:v==='aerial'||v==='both'}});s.difficulty=level.value;setup.remove();start()});}
 else{s=JSON.parse(JSON.stringify(ctx.resumeState));start()}
 function start(){
  root.style.setProperty('--d-n',s.n);fx=ctx.fx?.scope?.(root);
  const bar=el('div','d-players',root);
  for(let i=0;i<s.n;i++){let p=players[i],h=btn(bar,'',()=>{shown=shown===i?me:i;paint()},'d-player'),av=el('span','d-av',h),avatar=ctx.avatar?.(i,30);if(avatar?.nodeType)av.append(avatar);else av.textContent=i===me?'나':'AI';let info=el('div','',h),n=el('div','d-name',info,p?.name||('플레이어 '+(i+1))),sc=el('div','d-score',info),ready=el('div','d-ready',info);heads.push({h,sc,ready})}
  const info=el('div','d-info',root),dieHost=el('div','d-die',info),fallback=el('div','d-die-fallback',dieHost),status=el('div','d-status',info);status.setAttribute('role','status');const zoom=el('div','d-zoom',info);
  const board=el('div','d-board',root),world=el('div','d-world',board);
  const createArea=(parent,key,label,land)=>{const a=el('div','d-pen',parent);a.dataset.drop=key;a.dataset.land=land||'';const l=btn(a,label,()=>stageTarget(key,null),'d-label'),body=el('div','d-pieces',a);a.addEventListener('click',e=>{if(e.target===a||e.target===body)stageTarget(key,null)});areas.set(key,a);anchors.set(key,body);return {a,body}};
  if(s.mode.aerial){const x=el('div','d-exp',world);core.aviaries[s.mode.aerialSide].forEach((row,r)=>row.forEach((e,c)=>createArea(x,'m:'+r+':'+c,'산 '+(r+1)+' · '+({egg0:'알1',egg1:'알2',free:'면제',neighbor:'이웃',3:'3점',7:'7점'}[e]||'종 보너스'))))}
  const base=el('div','d-base',world);core.pens(s).forEach(([key,label,land,side],i)=>{
   const {a,body}=createArea(base,key,label,land);a.style.gridColumn=side==='left'?'1':'3';a.style.gridRow=String(Math.floor(i/2)+1);
   if(key==='pyramid'){body.className='d-pyramid';for(let j=0;j<6;j++){const z=btn(body,String(j<3?2:j<5?4:7),()=>stageTarget(key,j),'d-slot');z.dataset.drop=key;z.dataset.slot=String(j);z.style.minHeight='0';z.style.gridRow=j<3?'3':j<5?'2':'1';const c=j<3?j*2+1:j<5?(j-3)*2+2:3;z.style.gridColumn=c+'/span 2';anchors.set(key+':'+j,z)}}
  });
  createArea(base,'river','강','').a.classList.add('d-river');
  if(s.mode.marina){const m=el('div','d-exp',world);for(let i of [1,2,3,4,5,6]){if(i===2&&s.mode.marinaSide==='straight')continue;const a=createArea(m,'marine:'+i,'수로 '+core.marinaPoints[i]+'점','');a.a.removeAttribute('data-drop')}}
  const hand=el('div','d-hand',root);for(let i=0;i<8;i++){let h=el('div','d-hand-slot',hand);handSlots.push(h);anchors.set('hand:'+i,h)}
  const actions=el('div','d-actions',root),variants=el('select','',actions);variants.setAttribute('aria-label','배치 세부 선택');variants.addEventListener('change',()=>{choice=Number(variants.value);confirm.disabled=!available()[choice]});
  const reset=btn(actions,'취소',()=>{selected=null;target=null;choice=null;selection()},'d-reset'),confirm=btn(actions,'확정',()=>commit(),'d-confirm');
  const wHeight=()=>Math.max(1,world.offsetHeight);camera=BoardSpace.createCamera({width:360,height:wHeight(),viewportWidth:Math.max(1,board.clientWidth),viewportHeight:Math.max(1,board.clientHeight),padding:3,maxZoom:2.5});
  const position=()=>{const o=camera.worldToScreen(0,0),k=camera.snapshot().scale;world.style.transform='translate('+o.x+'px,'+o.y+'px) scale('+k+')'};
  const updateCamera=()=>{camera.setBounds({x:0,y:0,width:360,height:wHeight()},{preserveScale:false});camera.resize(Math.max(1,board.clientWidth),Math.max(1,board.clientHeight));camera.reset();position()};
  ro=new ResizeObserver(updateCamera);ro.observe(board);updateCamera();btn(zoom,'+',()=>{camera.zoomAt(camera.snapshot().zoom*1.25);position()});btn(zoom,'−',()=>{camera.zoomAt(camera.snapshot().zoom/1.25);position()});btn(zoom,'전체',()=>{camera.reset();position()});
  // Gesture capture is limited to the background, avoiding competition with pen buttons.
  const pan=btn(zoom,'이동',()=>{panMode=!panMode;pan.setAttribute('aria-pressed',String(panMode));pan.textContent=panMode?'배치':'이동';selection()});gestures=BoardSpace.bindGestures(board,camera,{enabled:()=>panMode&&!drag?.dragging,onChange:position});
  const mountToken=ctx.tokens?.mount||((n,o)=>mountTokenEngine(n,o));
  token=mountToken(root,{definitions:def,resolveAnchor:l=>anchors.get(l.anchorId)||root,adapters:{fx,numbers:ctx.numberMotion,input:{ownsPointer:true}},onIntent:e=>{if(e.kind==='activate')selectPiece(e.tokenId)}});
  dice=createDicePresenter({ctx,fx,height:'38px',name:'배치 주사위'});
  function interactive(){return !dead&&!panMode&&shown===me&&s.phase!=='done'&&!s.pending[me]}
  function selectPiece(id){if(!interactive()||!view?.choices.some(a=>a.id===id))return;selected=id;target=null;choice=null;selection()}
  function stageTarget(area,slot){if(!interactive()||!selected||!view.choices.some(a=>a.id===selected&&a.area===area&&(a.slot??null)===(slot??null)))return false;target={area,slot};choice=null;selection();return true}
  function available(){return !target||!selected?[]:view.choices.filter(a=>a.id===selected&&a.area===target.area&&(a.slot??null)===(target.slot??null))}
  function label(a){const parts=[];if(a.discard)parts.push('폐기 '+nameOf(a.discard));if(a.hatch)parts.push('부화 → '+(core.pens(s).find(x=>x[0]===a.hatch.area)?.[1]||'강')+(a.hatch.slot!=null?' '+(a.hatch.slot+1):''));if(a.moves?.length)parts.push('수장룡 '+a.moves.map(m=>m.id.split(':')[1]+'→'+core.marinaPoints[m.to]+'점').join(', '));else if(s.mode.marina)parts.push('수로 이동 없음');return parts.join(' · ')||'선택한 구역에 배치'}
  function selection(){token.setSelection(selected?[selected]:[]);for(const [k,a] of areas){a.dataset.legal=String(!!selected&&view.choices.some(x=>x.id===selected&&x.area===k));a.dataset.chosen=String(target?.area===k)}for(const z of world.querySelectorAll('[data-slot]')){z.dataset.legal=String(!!selected&&view.choices.some(a=>a.id===selected&&a.area===z.dataset.drop&&a.slot===Number(z.dataset.slot)));z.dataset.chosen=String(target?.area===z.dataset.drop&&target?.slot===Number(z.dataset.slot))}
   const opts=available();variants.replaceChildren();let placeholder=el('option','',variants,opts.length>1?'세부 행동 선택':opts.length?'배치 준비 완료':'공룡과 우리 선택');placeholder.value='';placeholder.disabled=true;
   opts.forEach((a,i)=>{let o=el('option','',variants,label(a));o.value=String(i)});if(opts.length===1)choice=0;variants.value=choice==null?'':String(choice);variants.disabled=opts.length<=1;confirm.disabled=!interactive()||choice==null||!opts[choice];reset.disabled=!selected&&!target;
  }
  drag=BoardDrag.mount(hand,{selector:'[data-token-id]',enabled:interactive,revision:()=>s.turn,anchor:'center',touchLift:0,source:n=>({id:n.dataset.tokenId,label:n.getAttribute('aria-label')}),tap:t=>selectPiece(t.id),begin:t=>{selectPiece(t.id);return selected===t.id},target:p=>{const node=document.elementFromPoint(p.x,p.y)?.closest('[data-drop]');if(!node||!board.contains(node))return null;return {area:node.dataset.drop,slot:node.dataset.slot===undefined?null:Number(node.dataset.slot)}},validate:(t,a)=>!!a&&view.choices.some(x=>x.id===t.id&&x.area===a.area&&(x.slot??null)===(a.slot??null)),commit:(t,a)=>stageTarget(a.area,a.slot),end:()=>{}});
  function tokenRow(id,anchor,interactive=false){return {id,type:core.sp(id),quantity:1,location:{boardId:'park',anchorId:anchor},visibility:'public',states:[],interactive}}
  function render(){
   view=core.viewFor(s,me);
   if(shown!==me){selected=null;target=null;choice=null}
   if(s.turn!==lastTurn){selected=null;target=null;choice=null;drag.refresh()}
   const changed=lastTurn>=0&&s.turn!==lastTurn;lastTurn=s.turn;
   for(let i=0;i<s.n;i++){const h=heads[i];h.h.dataset.active=String(shown===i);if(ctx.numberMotion?.bind)ctx.numberMotion.bind(h.sc,'draft-score-'+i,view.scores[i].total,{tier:i===me?'hero':'standard',popup:false,size:16});else h.sc.textContent=String(view.scores[i].total);h.ready.textContent=view.ready[i]?'확정':i===view.roller?'주사위':'선택 중'}
   const p=view.parks[shown],rows=[];if(s.mode.aerial){for(const [k,node] of areas){if(!k.startsWith('m:'))continue;const [,r,c]=k.split(':'),ef=core.aviaries[s.mode.aerialSide][r][c];if(ef==='egg0'||ef==='egg1'){const egg=p.eggs[Number(ef.slice(-1))];node.querySelector('.d-label').textContent='산 '+(Number(r)+1)+' · '+(egg==='hidden'?'알':egg?'알 '+nameOf(egg):'부화 완료')}}}
   for(const [key,ids] of Object.entries(p.areas))ids.forEach((id,i)=>{if(id&&!(shown===me&&s.phase==='quarantine'&&key==='quarantine'&&!s.pending[me]))rows.push(tokenRow(id,key==='pyramid'?key+':'+i:key))});
   for(const [key,id] of Object.entries(p.mountains))rows.push(tokenRow(id,key));
   for(const [id,pos] of Object.entries(p.marine))rows.push(tokenRow(id,pos===0?'river':'marine:'+pos));
   const ids=s.phase==='quarantine'?(s.pending[me]?[]:(p.areas.quarantine||[])):view.hand;
   if(shown===me)ids.forEach((id,i)=>{if(id)rows.push(tokenRow(id,'hand:'+i,interactive()))});
   token.setView({revision:++rev,zones:[],tokens:rows},{animate:false});
   const fi=core.faces.indexOf(s.die);fallback.textContent=core.faceNames[fi];dice.attach(fallback,[{id:'placement',type:'d6',labels:['숲','초원','좌','우','빈','T×'],faceIndex:fi,result:['숲','초원','좌','우','빈','T×'][fi],style:'number',color:'#f0e4c7',ink:'#234033'}],{key:'draft-'+s.turn,animate:changed&&s.phase==='draft',label:core.faceNames[fi]});
   status.textContent=s.phase==='done'?'최종 정산':s.phase==='quarantine'?'격리 공룡을 이동하세요':'라운드 '+(s.round+1)+' · '+(s.step+1)+'번째 배치 · '+(shown!==me?'상대 공룡원':s.pending[me]?'다른 플레이어 선택 대기':me===s.roller?'이번 턴 주사위 제한 없음':core.faceNames[fi]+' 제한');
   if(changed){try{fx?.sfx?.('chip')}catch{}const event=view.events.find(e=>e.seat!==me);if(event){const p=players[event.seat];let line=ctx.say?.(event.seat,'good');if(!line)line=p?.name?'공룡 배치 완료!':'';if(line){clearTimeout(speechTimer);heads.forEach(h=>h.h.querySelector('.d-speech')?.remove());el('div','d-speech',heads[event.seat].h,line);speechTimer=setTimeout(()=>heads.forEach(h=>h.h.querySelector('.d-speech')?.remove()),2200)}}}
   selection();
  }
  function commit(){const a=available()[choice];if(!a||!interactive())return;if(core.submit(s,me,a,s.turn)){selected=null;target=null;choice=null;paint();save();schedule()}}
  function save(){if(!isOver(s))ctx.autosave?.(JSON.parse(JSON.stringify(s)))}
  function schedule(){clearTimeout(timer);if(dead)return;if(isOver(s)){if(!finished){finished=true;finishTimer=setTimeout(()=>{if(!dead)ctx.finish?.(result(s))},ctx.delay?.(850)??850)}return}const turn=s.turn;timer=setTimeout(()=>{if(dead||s.turn!==turn)return;for(let i=0;i<s.n;i++){if(i===me&&players[i]?.human||s.pending[i])continue;const v=core.viewFor(s,i),a=ai.choose(v,i,s.difficulty||'normal',players[i]?.traits||{});if(a)core.submit(s,i,a,turn);if(s.turn!==turn)break}paint();save();if(s.turn!==turn)schedule()},ctx.delay?.(420)??420)}
  paint=render;paint();save();schedule();
 }
 function paint(){}
 return {destroy(){dead=true;clearTimeout(timer);clearTimeout(speechTimer);clearTimeout(finishTimer);window.removeEventListener('resize',resize);vv?.removeEventListener('resize',resize);ro?.disconnect();gestures?.destroy();drag?.destroy();token?.destroy();dice?.destroy();fx?.cancel?.();root.remove()}};
}
export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,mount,viewFor};
