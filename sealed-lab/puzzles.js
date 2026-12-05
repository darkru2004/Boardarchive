import {createCardRenderer} from '../src/card-renderer.js';
import {createCardArtPool} from '../src/card-adapters.js';
import {BoardDrag} from '../src/board-drag.js';
import {makeFx} from '../src/fx.js';
import {createFrameGate} from '../core/render-budget.js';
import {W,H,rect,dimensions,move,canJoin} from '../games/sealed-puzzle/transforms.js';
import {CATALOG,getPuzzle,baseIds,initialPuzzle,restorePuzzle,act,check} from '../games/sealed-puzzle/puzzles.js';
import {puzzleFace} from '../games/sealed-puzzle/puzzle-art.js';
import {readArt} from '../games/sealed-puzzle/art.js';
const $=id=>document.getElementById(id),root=$('lab'),table=$('table'),shell=$('table-shell'),dialog=$('detail');
const fx=makeFx({game:'sealed'}),labels={rotate:'회전',flip:'뒤집기','fold-v':'세로 접기','fold-h':'가로 접기',join:'복원',split:'분할',lower:'아래로'};
let p,s,selected=null,history=[],hints=0,wrong=0,solved=false,revision=0,epoch=0,dead=false,renderer,pool,detailHandle,drag,pieces=new Map(),raf=0;
const key=id=>'ba.sealed-puzzle-lab.prototype.v1:'+id;
function load(id){try{return JSON.parse(localStorage.getItem(key(id)))}catch{return null}}
function save(){try{localStorage.setItem(key(p.id),JSON.stringify({state:s,hints,wrong,solved,answer:solved?$('answer').value.trim():''}));}catch{}}
const get=id=>s.cards.find(c=>c.id===id);
const label=c=>c.base.toUpperCase()+(c.part===null?'':c.part===0?' 왼쪽':' 오른쪽');
function message(t){$('status').textContent=t;}
function progress(){$('progress').textContent=CATALOG.filter(q=>{const r=load(q.id),v=restorePuzzle(q,r?.state);return r?.solved===true&&v&&check(q,v,r.answer??'').ok;}).length+' / '+CATALOG.length+' 해결';}
const sig=c=>JSON.stringify([c.base,c.part,c.fold,c.rotation,c.face,c.mode]);
const shape=c=>{const [,,w,h]=rect(c);return w===150?'v':h===210?'h':'f';};
function handle(c,id=c.id){return renderer.render({id,definitionId:c.base+'-'+shape(c),face:'front',rotation:c.rotation,data:{base:c.base,part:c.part,fold:c.fold,mode:c.mode,face:c.face}});}
function clearDetail(){detailHandle?.dispose();detailHandle=null;$('detail-card').replaceChildren();}
function clearCards(){for(const v of pieces.values()){v.handle?.dispose();v.el.remove();}pieces.clear();}
function configure(assets){clearCards();clearDetail();renderer?.dispose();pool?.dispose();pool=createCardArtPool({baseURI:document.baseURI,resolveArt:r=>assets.get(r.group)});
 const defs=baseIds(p).flatMap(base=>[['f',300,420],['v',150,420],['h',300,210]].map(([type,width,height])=>({id:base+'-'+type,label:'카드 '+base.toUpperCase(),aspect:{width,height},renderer:'custom'})));
 renderer=createCardRenderer({definitions:defs,factories:Object.fromEntries(defs.map(d=>[d.id,(_d,v,doc)=>puzzleFace(doc,p,v.data,r=>pool.acquire(r))])),onError:e=>message('표시 오류: '+e.message)});
}
function can(c,op){if(!c||solved)return false;if(op==='join')return canJoin(s,c.id);if(op==='split')return c.part===null&&c.fold==='none';if(op==='flip')return c.part===null&&c.fold==='none';if(op.startsWith('fold'))return c.mode==='paper'&&c.part===null&&(c.fold==='none'||c.fold===(op==='fold-v'?'vertical':'horizontal'));return true;}
function renderTools(){for(const el of [ $('tools'),$('detail-tools')]){if(el.dataset.puzzle!==p.id){el.replaceChildren(...p.ops.map(op=>{const b=document.createElement('button');b.type='button';b.dataset.op=op;b.textContent=labels[op];return b;}));el.dataset.puzzle=p.id;}for(const b of el.children)b.disabled=!can(get(selected),b.dataset.op);}}
function render(){
 const ids=new Set(s.cards.map(c=>c.id));for(const [id,v] of pieces)if(!ids.has(id)){v.handle.dispose();v.el.remove();pieces.delete(id);}
 for(const [i,c] of s.cards.entries()){let v=pieces.get(c.id);if(!v){const el=document.createElement('button');el.type='button';el.className='piece';el.dataset.drag=c.id;el.setAttribute('aria-label',label(c));table.append(el);v={el};pieces.set(c.id,v);}const z=sig(c);if(v.sig!==z){v.handle?.dispose();v.handle=handle(c);v.el.replaceChildren(v.handle.element);v.sig=z;}v.el.dataset.filter=String(p.id==='p10'&&c.base==='b');v.el.style.width=dimensions(c)[0]/W*100+'%';v.el.style.left=c.x/W*100+'%';v.el.style.top=c.y/H*100+'%';v.el.style.zIndex=i+1;v.el.setAttribute('aria-pressed',String(c.id===selected));}
 const list=[...ids].sort().join(',');if($('inventory').dataset.ids!==list){$('inventory').replaceChildren(...[...ids].sort().map(id=>{const b=document.createElement('button');b.type='button';b.dataset.pick=id;b.textContent=label(get(id));return b;}));$('inventory').dataset.ids=list;}
 for(const b of $('inventory').children)b.setAttribute('aria-pressed',String(b.dataset.pick===selected));
 for(const id of ['left','right','up','down'])$(id).disabled=!selected||solved;$('inspect').disabled=!selected;$('undo').disabled=!history.length||solved;$('hint').disabled=hints>=p.hint.length||solved;$('verify').disabled=solved;$('answer').disabled=solved;
 root.dataset.solved=String(solved);renderTools();
 if(dialog.open){const c=get(selected);if(!c){dialog.close();return;}const z=c.id+sig(c);if(!detailHandle||$('detail-card').dataset.sig!==z){clearDetail();detailHandle=handle(c,'zoom-'+c.id);$('detail-card').dataset.sig=z;$('detail-card').style.setProperty('--detail-ratio',String(detailHandle.aspect));$('detail-card').append(detailHandle.element);}}
}
function select(id){if(!get(id))return;selected=id;render();}
function change(next,id=selected){if(solved||next===s)return false;history.push({s,selected});if(history.length>100)history.shift();s=next;selected=get(id)?id:null;revision++;save();render();return true;}
function sound(id){try{fx.sfx(id);}catch{}}
function commit(id,x,y){if(solved||!get(id))return false;selected=id;const next=move(s,id,Math.round(x/10)*10,Math.round(y/10)*10);if(change(next,id))sound('card.slide');else render();return true;}
function manipulate(op){const c=get(selected);if(!can(c,op))return;drag.cancel();const next=act(p,s,c.id,op),id=op==='join'?c.base:op==='split'?c.base+'.0':c.id;if(change(next,id))sound(op==='rotate'||op==='flip'||op.startsWith('fold')?'card.flip':'card.slide');}
function target(pt){const r=table.getBoundingClientRect(),w=table.clientWidth,h=table.clientHeight,x=pt.x-r.left,y=pt.y-r.top;if(!w||!h||x<0||y<0||x>w||y>h)return null;return {x:x/w*W,y:y/h*H};}
drag=BoardDrag.mount(table,{selector:'[data-drag]',enabled:()=>!solved,anchor:'center',touchLift:0,source:el=>({id:el.dataset.drag,label:el.getAttribute('aria-label')}),target,validate:(d,t)=>!!get(d.id)&&!!t,commit:(d,t)=>commit(d.id,t.x,t.y),revision:()=>revision,targets:()=>Array.from({length:12},(_,i)=>({x:180+(i%3)*320,y:240+Math.floor(i/3)*240})),key:t=>Math.round(t.x)+':'+Math.round(t.y),ghost:(d,el)=>el.querySelector('.ba-card').cloneNode(true),tap:d=>select(d.id)});
table.addEventListener('click',e=>{const el=e.target.closest('[data-drag]');if(el){select(el.dataset.drag);return;}if(selected&&e.target===table){const pt=target({x:e.clientX,y:e.clientY});if(pt)commit(selected,pt.x,pt.y);}});
$('inventory').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b)select(b.dataset.pick);});
root.addEventListener('click',e=>{const b=e.target.closest('[data-op]');if(b&&!b.disabled)manipulate(b.dataset.op);});
for(const [id,dx,dy] of [['left',-10,0],['right',10,0],['up',0,-10],['down',0,10]])$(id).onclick=()=>{const c=get(selected);if(c)commit(c.id,c.x+dx,c.y+dy);};
$('undo').onclick=()=>{drag.cancel();if(history.length&&!solved){const old=history.pop();s=old.s;selected=old.selected;revision++;save();render();message('한 단계 되돌림');}};
$('hint').onclick=()=>{if(hints<p.hint.length&&!solved){message(p.hint[hints++]);save();render();}};
$('inspect').onclick=()=>{if(!selected)return;drag.cancel();dialog.showModal();render();};$('close-detail').onclick=()=>dialog.close();dialog.addEventListener('close',clearDetail);
$('answer-form').addEventListener('submit',e=>{e.preventDefault();if(solved)return;const result=check(p,s,$('answer').value);if(result.ok){solved=true;message('해결! · 힌트 '+hints+'회 · 재시도 '+wrong+'회');sound('reveal');}else{wrong++;message('아직 맞지 않아. 카드에서 보이는 정보와 조작 상태를 다시 확인해.');}save();render();progress();});
async function start(id,reset=false){
 const ticket=++epoch;drag.cancel();if(dialog.open)dialog.close();p=getPuzzle(id)||CATALOG[0];const old=reset?null:load(p.id);s=restorePuzzle(p,old?.state)||initialPuzzle(p);
 hints=Number.isInteger(old?.hints)?Math.min(p.hint.length,Math.max(0,old.hints)):0;wrong=Number.isInteger(old?.wrong)?Math.max(0,old.wrong):0;
 solved=old?.solved===true&&check(p,s,old.answer??'').ok; // accepted completion is also persisted below with the verified input.
 if(old?.solved===true&&typeof old.answer==='string')solved=check(p,s,old.answer).ok;
 selected=null;history=[];revision++;root.dataset.theme=p.theme;$('goal').textContent=p.goal;$('answer-label').hidden=!p.answer;$('answer').value=solved?old.answer||'':'';$('answer').maxLength=p.answerLength??(p.id==='p07'?1:3);$('answer').placeholder=p.id==='p07'?'인장':'숫자';$('puzzle').value=p.id;
 configure(new Map());render();message(solved?'해결한 퍼즐 · 재시작 가능':'카드를 선택하고 작업대에서 직접 움직여 보세요.');$('asset-status').textContent='코드 카드';
 if(reset)save();progress();
 const assets=await readArt(p.theme);if(dead||ticket!==epoch||drag.active||dialog.open)return;configure(assets);render();$('asset-status').textContent=assets.size?'기존 아트 재활용':'코드 카드 · 아트 불필요';
}
$('puzzle').replaceChildren(...CATALOG.map((q,i)=>{const o=document.createElement('option');o.value=q.id;o.textContent=String(i+1).padStart(2,'0')+' '+q.title;return o;}));
$('puzzle').onchange=()=>start($('puzzle').value);$('reset').onclick=()=>start(p.id,true);
const gate=createFrameGate(60);function schedule(){if(raf)return;raf=requestAnimationFrame(t=>{raf=0;if(gate(t))table.style.setProperty('--table-height',shell.clientHeight+'px');else schedule();});}const ro=new ResizeObserver(schedule);ro.observe(shell);
window.addEventListener('pagehide',e=>{if(e.persisted)return;dead=true;epoch++;ro.disconnect();if(raf)cancelAnimationFrame(raf);drag.destroy();clearDetail();clearCards();renderer?.dispose();pool?.dispose();fx.dispose();});

const feedback=$('feedback'),ratingKey=id=>'ba.sealed-puzzle-lab.feedback.v1:'+id;
const readRating=id=>{try{return JSON.parse(localStorage.getItem(ratingKey(id)))||null;}catch{return null;}};
$('feedback-open').onclick=()=>{drag.cancel();const r=readRating(p.id);$('feedback-name').textContent=p.title+' · '+(solved?'해결':'미해결');for(const id of ['fun','identity','usability'])$(id).value=r?.[id]??'';$('feedback-note').value=r?.note??'';feedback.showModal();};
$('feedback-cancel').onclick=()=>feedback.close();
$('feedback-form').onsubmit=e=>{e.preventDefault();const scores=Object.fromEntries(['fun','identity','usability'].map(id=>[id,Number($(id).value)]));if(!Object.values(scores).every(n=>Number.isInteger(n)&&n>=1&&n<=5))return;
 const data={id:p.id,title:p.title,...scores,note:$('feedback-note').value.trim(),solved,hints,wrong};
 try{localStorage.setItem(ratingKey(p.id),JSON.stringify(data));feedback.close();message('평가 저장 완료');}catch{message('평가 저장 실패');}};
$('feedback-export').onclick=()=>{const data=CATALOG.map(q=>readRating(q.id)).filter(Boolean);const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,ratings:data},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='sealed-puzzle-lab-feedback.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};

start(CATALOG[0].id);
