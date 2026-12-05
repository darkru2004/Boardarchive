import {createCardRenderer} from '../src/card-renderer.js';
import {createCardArtPool} from '../src/card-adapters.js';
import {BoardDrag} from '../src/board-drag.js';
import {createFrameGate} from '../core/render-budget.js';
import {W,H,CW,CH,SETUPS,initial,restore,move,key} from '../games/sealed-puzzle/workbench-state.js';
import {readArt} from '../games/sealed-puzzle/art.js';
const $=id=>document.getElementById(id),root=$('lab'),table=$('table'),shell=$('table-shell'),dialog=$('detail');
const sv=(tag,attrs)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
const names={a:'A · 원형',b:'B · 별',c:'C · 격자',d:'D · 방향'};
const frames={a:'frame-item',b:'frame-clue',c:'frame-device',d:'frame-event'};
let state,selected=null,history=[],revision=0,renderer,pool,drag,detailHandle,epoch=0,dead=false,assets=new Map(),pieces=new Map(),pendingSize=0;
function status(s){$('status').textContent=s;}
function save(){try{localStorage.setItem(key(state.setup,state.theme),JSON.stringify(state));}catch{status('저장 불가 · 현재 작업대는 계속 사용할 수 있어요.');}}
function load(setup,theme){try{return restore(JSON.parse(localStorage.getItem(key(setup,theme))),setup,theme)||initial(setup,theme);}catch{return initial(setup,theme);}}
function symbol(id){
 const g=sv('svg',{viewBox:'0 0 100 140','aria-hidden':'true'}),ink='#635438';
 const add=(t,a)=>g.append(sv(t,a));
 add('rect',{x:5,y:5,width:90,height:130,rx:4,fill:'none',stroke:ink,'stroke-width':1.2});
 if(id==='a'){add('circle',{cx:50,cy:65,r:28,fill:'none',stroke:ink,'stroke-width':4});add('circle',{cx:50,cy:65,r:12,fill:'#a45e45'});}
 if(id==='b')add('path',{d:'M50 29 60 54 88 54 66 73 74 100 50 84 26 100 34 73 12 54 40 54Z',fill:'#a48a46',stroke:ink,'stroke-width':2});
 if(id==='c'){for(let i=0;i<4;i++)for(let j=0;j<4;j++)add('rect',{x:20+i*15,y:35+j*15,width:14,height:14,fill:(i+j)%2?'#b2a383':'#eee1c6',stroke:ink,'stroke-width':.6});}
 if(id==='d')add('path',{d:'M50 23 82 77 58 67 58 106 42 106 42 67 18 77Z',fill:'#597c76',stroke:ink,'stroke-width':2});
 return g;
}
function factory(id){return ()=>{const node=document.createElement('div');node.className='lab-face';const lease=pool.acquire({group:frames[id],slot:1});if(lease){const im=document.createElement('img');im.alt='';im.draggable=false;im.src=lease.url;im.onerror=()=>im.remove();node.append(im);}node.append(symbol(id));const label=document.createElement('strong');label.textContent=id.toUpperCase();node.append(label);return {node,dispose:()=>lease?.release()};};}
function cleanupCards(){drag?.cancel();if(dialog.open)dialog.close();detailHandle?.dispose();detailHandle=null;for(const p of pieces.values()){p.handle.dispose();p.el.remove();}pieces.clear();renderer?.dispose();pool?.dispose();}
function drawCards(){
 cleanupCards();pool=createCardArtPool({resolveArt:ref=>assets.get(ref.group),baseURI:document.baseURI});
 const ids=SETUPS[state.setup].cards;
 renderer=createCardRenderer({definitions:ids.map(id=>({id,label:names[id],renderer:'custom',aspect:{width:5,height:7}})),factories:Object.fromEntries(ids.map(id=>[id,factory(id)])),onError:e=>status('카드 표시 오류: '+e.message)});
 for(const id of ids){const el=document.createElement('button');el.className='piece';el.type='button';el.dataset.drag=id;el.setAttribute('aria-label',names[id]);const handle=renderer.render({id,definitionId:id,face:'front'});el.append(handle.element);table.append(el);pieces.set(id,{el,handle});}
 $('inventory').replaceChildren(...ids.map(id=>{const b=document.createElement('button');b.type='button';b.textContent=names[id];b.dataset.pick=id;return b;}));paint();
}
function paint(){
 state.cards.forEach((c,i)=>{const el=pieces.get(c.id)?.el;if(!el)return;el.style.left=c.x/W*100+'%';el.style.top=c.y/H*100+'%';el.style.zIndex=i+1;el.setAttribute('aria-pressed',String(selected===c.id));});
 for(const b of $('inventory').children)b.setAttribute('aria-pressed',String(b.dataset.pick===selected));
 for(const id of ['inspect','left','right','up','down'])$(id).disabled=!selected;
 $('undo').disabled=!history.length;
}
function select(id){if(!pieces.has(id))return;selected=id;paint();status(names[id]+' 선택 · 빈 작업대를 누르거나 방향키로 이동');}
function commit(id,x,y){const next=move(state,id,x,y);if(next!==state){history.push(state);if(history.length>80)history.shift();state=next;revision++;save();}selected=id;paint();return true;}
function target(p){const r=table.getBoundingClientRect();if(!r.width||!r.height||p.x<r.left||p.x>r.right||p.y<r.top||p.y>r.bottom)return null;return {x:(p.x-r.left)/r.width*W,y:(p.y-r.top)/r.height*H};}
drag=BoardDrag.mount(table,{selector:'[data-drag]',anchor:'center',touchLift:0,source:el=>({id:el.dataset.drag,label:names[el.dataset.drag]}),target,validate:(d,t)=>pieces.has(d.id)&&!!t,commit:(d,t)=>commit(d.id,t.x,t.y),revision:()=>revision,targets:()=>Array.from({length:12},(_,i)=>({x:180+(i%3)*320,y:240+Math.floor(i/3)*240})),reveal:()=>{},key:t=>Math.round(t.x)+':'+Math.round(t.y),ghost:(d,el)=>el.querySelector('.ba-card').cloneNode(true),tap:d=>select(d.id),onError:e=>status('조작 오류: '+e.message)});
table.addEventListener('click',e=>{const el=e.target.closest('[data-drag]');if(el){select(el.dataset.drag);return;}if(selected&&e.target===table){const p=target({x:e.clientX,y:e.clientY});if(p)commit(selected,p.x,p.y);}});
$('inventory').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b)select(b.dataset.pick);});
for(const [id,dx,dy] of [['left',-40,0],['right',40,0],['up',0,-40],['down',0,40]])$(id).onclick=()=>{const c=state.cards.find(c=>c.id===selected);if(c)commit(c.id,c.x+dx,c.y+dy);};
$('undo').onclick=()=>{drag.cancel();if(history.length){state=history.pop();revision++;save();paint();}};
$('reset').onclick=()=>{drag.cancel();state=initial(state.setup,state.theme);history=[];selected=null;revision++;save();paint();status('초기 배치로 돌아왔어요.');};
$('inspect').onclick=()=>{if(!selected)return;drag.cancel();detailHandle?.dispose();detailHandle=renderer.render({id:'inspect-'+selected,definitionId:selected,face:'front'});$('detail-card').replaceChildren(detailHandle.element);dialog.showModal();};
$('close-detail').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{detailHandle?.dispose();detailHandle=null;});
async function rebuild(){const ticket=++epoch;drag.cancel();state=load($('setup').value,$('theme').value);root.dataset.theme=state.theme;history=[];selected=null;revision++;assets=new Map();drawCards();table.style.backgroundImage='';$('asset-status').textContent='코드 카드 · 아트 확인 중';
 const found=$('art').checked?await readArt(state.theme):new Map();if(dead||ticket!==epoch)return;
 // Do not interrupt an active drag. Art is decorative and can wait until next setup.
 if(drag.active){$('asset-status').textContent='코드 카드 · 조작 중 아트 적용 생략';return;}
 assets=found;drawCards();const bg=assets.get('bg');if(bg)table.style.backgroundImage='linear-gradient(#0002,#0003),url("'+bg+'")';
 $('asset-status').textContent=assets.size?'기존 아트 '+assets.size+'그룹 확인':'코드 카드 · 아트 불필요';status('정답 없는 조작 시험 · 이동, 선택, 확대, 되돌리기');
}
for(const id of ['setup','theme','art'])$(id).onchange=rebuild;
const gate=createFrameGate(60),ro=new ResizeObserver(()=>{if(pendingSize)return;pendingSize=requestAnimationFrame(t=>{pendingSize=0;if(gate(t))table.style.setProperty('--table-height',shell.clientHeight+'px');});});ro.observe(shell);
function dispose(){if(dead)return;dead=true;epoch++;ro.disconnect();if(pendingSize)cancelAnimationFrame(pendingSize);cleanupCards();drag.destroy();}
window.addEventListener('pagehide',e=>{if(!e.persisted)dispose();});
rebuild();
