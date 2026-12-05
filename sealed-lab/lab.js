import {createCardRenderer} from '../src/card-renderer.js';
import {createCardArtPool} from '../src/card-adapters.js';
import {BoardDrag} from '../src/board-drag.js';
import {makeFx} from '../src/fx.js';
import {makeBgm} from '../src/bgm.js';
import {createFrameGate} from '../core/render-budget.js';
import {SETUPS,initial as oldInitial,key as oldKey,restore as oldRestore} from '../games/sealed-puzzle/workbench-state.js';
import {W,H,initialFrom,restoreLab,move,transform,rect,dimensions,canJoin,key} from '../games/sealed-puzzle/transforms.js';
import {createPhysicalFace} from '../games/sealed-puzzle/physical-renderer.js';
import {readArt,readSetting} from '../games/sealed-puzzle/art.js';
const $=id=>document.getElementById(id),root=$('lab'),table=$('table'),shell=$('table-shell'),dialog=$('detail');
const fx=makeFx({game:'sealed'}),bgm=makeBgm({storage:{get:readSetting},games:[{id:'sealed'}]},'sealed');
const label=c=>c.base.toUpperCase()+(c.part===null?'':c.part===0?' 왼쪽':' 오른쪽');
const modeName={paper:'종이',transparent:'투명',mask:'구멍'};
const note={rotate:'90도 회전',flip:'앞뒷면 전환',mode:'재질 전환','fold-v':'세로 접기 / 펼치기','fold-h':'가로 접기 / 펼치기',split:'두 조각으로 분할',join:'두 조각 복원',lower:'아래로 보내기'};
let state,selected=null,history=[],revision=0,renderer,pool,drag,detailHandle,epoch=0,dead=false,assets=new Map(),pieces=new Map(),pendingSize=0;
function status(s){$('status').textContent=s;}
function fresh(setup,theme){return initialFrom(oldInitial(setup,theme));}
function save(){try{localStorage.setItem(key(state.setup,state.theme),JSON.stringify(state));}catch{status('저장 불가 · 현재 작업대는 계속 사용할 수 있어요.');}}
function load(setup,theme){try{const a=restoreLab(JSON.parse(localStorage.getItem(key(setup,theme))),setup,theme,SETUPS[setup].cards);if(a)return a;const b=oldRestore(JSON.parse(localStorage.getItem(oldKey(setup,theme))),setup,theme);if(b)return initialFrom(b);}catch{}return fresh(setup,theme);}
const get=id=>state.cards.find(c=>c.id===id);
const shape=c=>{const [, ,w,h]=rect(c);return w===150?'vertical':h===210?'horizontal':'full';};
function handle(c,id=c.id){return renderer.render({id,definitionId:c.base+'-'+shape(c),face:'front',rotation:c.rotation,data:{base:c.base,part:c.part,fold:c.fold,mode:c.mode,face:c.face}});}
function closeDetail(){detailHandle?.dispose();detailHandle=null;$('detail-card').replaceChildren();}
function removeCards(){for(const p of pieces.values()){p.handle.dispose();p.el.remove();}pieces.clear();}
function rebuildRenderer(){removeCards();closeDetail();renderer?.dispose();pool?.dispose();pool=createCardArtPool({resolveArt:ref=>assets.get(ref.group),baseURI:document.baseURI});
 const definitions=SETUPS[state.setup].cards.flatMap(base=>[['full',300,420],['vertical',150,420],['horizontal',300,210]].map(([s,width,height])=>({id:base+'-'+s,label:'실험 카드 '+base.toUpperCase(),aspect:{width,height},renderer:'custom'})));
 renderer=createCardRenderer({definitions,factories:Object.fromEntries(definitions.map(d=>[d.id,(_d,v,doc)=>createPhysicalFace(doc,v.data,state.theme,r=>pool.acquire(r))])),onError:e=>status('카드 렌더링 오류: '+e.message)});
}
const signature=c=>JSON.stringify([c.rotation,c.face,c.mode,c.fold,c.part]);
function render(){
 const wanted=new Set(state.cards.map(c=>c.id));
 for(const [id,p] of pieces)if(!wanted.has(id)){p.handle.dispose();p.el.remove();pieces.delete(id);}
 for(const c of state.cards){
  let p=pieces.get(c.id),sig=signature(c);
  if(!p){const el=document.createElement('button');el.className='piece';el.type='button';el.dataset.drag=c.id;el.setAttribute('aria-label',label(c));table.append(el);p={el,handle:null,sig:null};pieces.set(c.id,p);}
  if(p.sig!==sig){p.handle?.dispose();p.handle=handle(c);p.el.replaceChildren(p.handle.element);p.sig=sig;}
  const [w]=dimensions(c);p.el.style.width=w/W*100+'%';p.el.style.left=c.x/W*100+'%';p.el.style.top=c.y/H*100+'%';p.el.style.zIndex=state.cards.indexOf(c)+1;p.el.setAttribute('aria-pressed',String(selected===c.id));
 }
 const ids=state.cards.map(c=>c.id).sort();if($('inventory').dataset.ids!==ids.join(',')){const active=document.activeElement?.dataset.pick;$('inventory').replaceChildren(...ids.map(id=>{const b=document.createElement('button');b.type='button';b.textContent=label(get(id));b.dataset.pick=id;return b;}));$('inventory').dataset.ids=ids.join(',');if(active)[...$('inventory').children].find(b=>b.dataset.pick===active)?.focus();}
 for(const b of $('inventory').children)b.setAttribute('aria-pressed',String(b.dataset.pick===selected));
 const c=get(selected);for(const id of ['inspect','left','right','up','down'])$(id).disabled=!c;
 $('undo').disabled=!history.length;
 for(const b of root.querySelectorAll('[data-op]')){const op=b.dataset.op;b.disabled=!c||((op==='flip'||op==='mode'||op==='split')&&(c.part!==null||c.fold!=='none'))||((op==='fold-v'||op==='fold-h')&&(c.part!==null||c.mode!=='paper'||c.fold!=='none'&&c.fold!==(op==='fold-v'?'vertical':'horizontal')))||(op==='join'&&(!c||!canJoin(state,c.id)))||(op==='lower'&&state.cards[0]?.id===selected);if(op==='mode'&&c)b.textContent=modeName[c.mode]+' ↻';}
 if(dialog.open&&c){const sig=c.id+signature(c);if($('detail-card').dataset.sig!==sig||!detailHandle){closeDetail();detailHandle=handle(c,'inspect-'+c.id);$('detail-card').dataset.sig=sig;$('detail-card').append(detailHandle.element);}}
 if(dialog.open&&!c)dialog.close();
}
function select(id){if(!get(id))return;selected=id;render();status(label(get(id))+' 선택 · 이동 또는 변형');}
function change(next,nextId=selected){if(next===state)return false;history.push({state,selected});if(history.length>80)history.shift();state=next;selected=get(nextId)?nextId:null;revision++;save();render();return true;}
function sound(id){try{fx.sfx(id);}catch{}}
function animate(id){const el=pieces.get(id)?.el;if(!el||!fx.on||matchMedia('(prefers-reduced-motion: reduce)').matches)return;try{Promise.resolve(fx.anim(el,[{filter:'brightness(1.15)'},{filter:'brightness(1)'}],{duration:160})).catch(()=>{});}catch{}}
function commit(id,x,y){if(!get(id))return false;selected=id;const changed=change(move(state,id,x,y),id);if(changed)sound('card.slide');else render();return true;}
function act(op){const c=get(selected);if(!c)return;drag.cancel();const next=transform(state,c.id,op);const id=op==='split'?c.base+'.0':op==='join'?c.base:c.id;if(change(next,id)){sound(['rotate','flip','fold-v','fold-h'].includes(op)?'card.flip':'card.slide');animate(id);status(note[op]);}else status(op==='join'?'조각의 방향과 절단면을 맞춰 주세요.':'현재 상태에서는 할 수 없어요.');}
function target(p){const r=table.getBoundingClientRect(),w=table.clientWidth,h=table.clientHeight,x=p.x-r.left-table.clientLeft,y=p.y-r.top-table.clientTop;if(!w||!h||x<0||y<0||x>w||y>h)return null;return {x:x/w*W,y:y/h*H};}
drag=BoardDrag.mount(table,{selector:'[data-drag]',anchor:'center',touchLift:0,source:el=>({id:el.dataset.drag,label:el.getAttribute('aria-label')}),target,validate:(d,t)=>!!get(d.id)&&!!t,commit:(d,t)=>commit(d.id,t.x,t.y),revision:()=>revision,targets:()=>Array.from({length:12},(_,i)=>({x:180+(i%3)*320,y:240+Math.floor(i/3)*240})),key:t=>Math.round(t.x)+':'+Math.round(t.y),ghost:(d,el)=>el.querySelector('.ba-card').cloneNode(true),tap:d=>select(d.id),onError:e=>status('조작 오류: '+e.message)});
table.addEventListener('click',e=>{const el=e.target.closest('[data-drag]');if(el){select(el.dataset.drag);return;}if(selected&&e.target===table){const p=target({x:e.clientX,y:e.clientY});if(p)commit(selected,p.x,p.y);}});
$('inventory').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b)select(b.dataset.pick);});
root.addEventListener('click',e=>{const b=e.target.closest('[data-op]');if(b&&!b.disabled)act(b.dataset.op);});
for(const [id,dx,dy] of [['left',-20,0],['right',20,0],['up',0,-20],['down',0,20]])$(id).onclick=()=>{const c=get(selected);if(c)commit(c.id,c.x+dx,c.y+dy);};
$('undo').onclick=()=>{drag.cancel();if(history.length){const h=history.pop();state=h.state;selected=get(h.selected)?h.selected:null;revision++;save();render();status('한 단계 되돌림');}};
$('reset').onclick=()=>{drag.cancel();state=fresh(state.setup,state.theme);history=[];selected=null;revision++;save();render();status('초기 배치로 돌아왔어요.');};
$('inspect').onclick=()=>{if(!get(selected))return;drag.cancel();dialog.showModal();render();};
$('close-detail').onclick=()=>dialog.close();dialog.addEventListener('close',closeDetail);
let music=false;$('music').onclick=async()=>{if(music){music=false;bgm.stop({fade:200});$('music').textContent='BGM';return;}music=true;const ok=await bgm.play('main',{fade:250});if(!music)return;if(!ok){music=false;status('등록된 BGM 없음');}else status('공용 BGM 설정을 따릅니다.');$('music').textContent=music?'BGM 끄기':'BGM';};
async function rebuild(){const ticket=++epoch;drag.cancel();if(dialog.open)dialog.close();state=load($('setup').value,$('theme').value);root.dataset.theme=state.theme;history=[];selected=null;revision++;assets=new Map();rebuildRenderer();render();table.style.backgroundImage='';$('asset-status').textContent='코드 카드 · 아트 확인 중';
 const found=$('art').checked?await readArt(state.theme):new Map();if(dead||ticket!==epoch)return;
 if(drag.active||dialog.open){$('asset-status').textContent='코드 카드 · 조작 중 아트 적용 생략';return;}
 assets=found;rebuildRenderer();render();const bg=assets.get('bg');if(bg)table.style.backgroundImage='linear-gradient(#0002,#0003),url("'+bg+'")';
 $('asset-status').textContent=assets.size?'기존 아트 '+assets.size+'그룹 확인':'코드 카드 · 아트 불필요';status('정답 없는 변형 시험 · 투명/구멍 카드를 겹쳐 보세요.');
}
for(const id of ['setup','theme','art'])$(id).onchange=rebuild;
const gate=createFrameGate(60);function schedule(){if(pendingSize)return;pendingSize=requestAnimationFrame(t=>{pendingSize=0;if(gate(t))table.style.setProperty('--table-height',shell.clientHeight+'px');else schedule();});}const ro=new ResizeObserver(schedule);ro.observe(shell);
function dispose(){if(dead)return;dead=true;epoch++;ro.disconnect();if(pendingSize)cancelAnimationFrame(pendingSize);drag.destroy();closeDetail();removeCards();renderer?.dispose();pool?.dispose();fx.dispose();bgm.destroy();}
window.addEventListener('pagehide',e=>{if(!e.persisted)dispose();});
rebuild();
