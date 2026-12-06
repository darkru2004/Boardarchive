import rules,{animals,abilities,bounds,layouts} from './food-chain-island-rules.js';
import {BoardSpace} from '../core/board-space.js';
import {BoardDrag} from '../src/board-drag.js';
import {indexedArt} from '../core/art-slot.js';
const icons=['🌿','🐜','🕷️','🐁','🦎','🐀','🦇','🐍','🦝','🦊','🐈','🐺','🐅','🐊','🦁','🐻‍❄️'];
const short=['능력 없음','한 마리 이동 1~3칸','두 마리 각각 1칸 이동','한 마리 이동 1~2칸','단독 카드 제거','한 마리 이동 2칸','자신 이동 자유','두 더미 교환','다음: 차이 1이면 제거','다음: 대각선 포식','다음: 한 마리 건너 포식','자신 이동 1칸','다음: 2칸 포식','다음: 먹잇감 이동','다음: 차이 1만 포식','다음: 북극곰 포식 금지'];
const top=a=>a.at(-1),key=(x,y)=>x+','+y,xy=k=>k.split(',').map(Number);
export const meta=rules.meta;
const css=`
.g-food-chain-island{--ink:#f4f1db;--paper:#e7dfbd;box-sizing:border-box;position:relative;width:100%;height:100%;min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;gap:4px;padding:4px;color:var(--ink);background:radial-gradient(ellipse at 50% 42%,#527764,#183e37 72%);font-family:var(--fk,sans-serif);container-type:inline-size}
.g-food-chain-island *{box-sizing:border-box}
.g-food-chain-island button{font:inherit;color:inherit;cursor:pointer}
.g-food-chain-island button:disabled{cursor:default;opacity:.4}
.g-food-chain-island .fci-hud{display:flex;align-items:center;justify-content:space-between;gap:5px;min-height:44px;padding:2px 45px 2px 5px;font-size:12px}
.g-food-chain-island .fci-hud strong{font:800 24px var(--fd,sans-serif);color:#ffe5a4}
.g-food-chain-island .fci-hud small{font-size:11px;color:#cce1c8}
.g-food-chain-island .fci-board{min-width:0;min-height:0;overflow:hidden;overscroll-behavior:contain;position:relative;border-radius:8px;background:#142e262d;touch-action:none}
.g-food-chain-island .fci-grid{display:grid;grid-template-columns:repeat(var(--cols),var(--cw));gap:var(--gap);width:max-content;position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none}
.g-food-chain-island .fci-cell{position:relative;display:flex;flex-direction:column;align-items:stretch;justify-content:space-between;width:var(--cw);height:calc(var(--cw)*1.4);min-width:0;min-height:0;padding:0;isolation:isolate;border:1px dashed #b2d0b14a;border-radius:6px;background:#12392c30;touch-action:pan-x pan-y;text-align:left}
.g-food-chain-island .fci-cell.occupied{pointer-events:auto;background:linear-gradient(145deg,#e9e2bf,#c9d3ab);border:1px solid #9a9e78;color:#20372d;box-shadow:0 2px 3px #0005;touch-action:none}
.g-food-chain-island .fci-cell.occupied[data-stack="true"]{box-shadow:0 2px #7c936c,0 4px #465c41,0 6px 4px #10241e88}
.g-food-chain-island .fci-cell.source{border-color:#d3e9a7}
.g-food-chain-island .fci-cell.selected{outline:3px solid #ffd271;outline-offset:-3px;z-index:2}
.g-food-chain-island .fci-cell.legal{outline:3px solid #7dffa8;outline-offset:-3px;z-index:2}
.g-food-chain-island .fci-cell.legal:not(.occupied){pointer-events:auto;background:#83dca455;display:grid;place-items:center}
.g-food-chain-island .fci-cell.legal:not(.occupied)::after{content:'＋';font-size:23px;color:#e8ffdc}
.g-food-chain-island .fci-cell.hover{outline:3px solid #fff7b9;outline-offset:-3px;z-index:3}
.g-food-chain-island .fci-pan{position:absolute;inset:0;touch-action:none}
.g-food-chain-island .fci-mini{position:absolute;right:5px;top:5px;width:92px;height:76px;background:#16372aeb;border:1px solid #a9c6a0;border-radius:5px;z-index:5;touch-action:none;cursor:pointer}
.g-food-chain-island .fci-camera-tools{position:absolute;right:5px;bottom:5px;z-index:5;display:flex;gap:3px}
.g-food-chain-island .fci-camera-tools button{min-height:44px;min-width:44px;background:#16372aeb;border:1px solid #a9c6a0;border-radius:6px;font-weight:700}
.g-food-chain-island .fci-board [hidden]{display:none}
.g-food-chain-island .fci-head{display:flex;align-items:baseline;justify-content:space-between;gap:2px;padding:3px 4px 0;z-index:2}
.g-food-chain-island .fci-num{font:900 clamp(14px,calc(var(--cw)*.24),32px) var(--fd,sans-serif);line-height:1}
.g-food-chain-island .fci-stack{font-size:clamp(9px,calc(var(--cw)*.15),16px);font-weight:800;border-radius:5px;background:#284b39;color:white;padding:1px 3px}
.g-food-chain-island .fci-icon{min-height:0;flex:1;display:grid;place-items:center;overflow:hidden;font-size:calc(var(--cw)*.43)}
.g-food-chain-island .fci-icon img{width:100%;height:100%;min-height:0;object-fit:contain}
.g-food-chain-island .fci-frame{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
.g-food-chain-island .fci-name{font-size:clamp(9px,calc(var(--cw)*.16),20px);font-weight:800;text-align:center;line-height:1.1;padding:1px;overflow-wrap:anywhere}
.g-food-chain-island .fci-ability{font-size:clamp(9px,calc(var(--cw)*.135),17px);line-height:1.12;font-weight:700;text-align:center;background:#ffffff65;border-top:1px solid #657b5c55;min-height:2.3em;display:grid;place-items:center;padding:2px;overflow-wrap:anywhere;border-radius:0 0 5px 5px}
.g-food-chain-island .fci-status{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px;min-height:61px;padding:5px 7px;background:#102c24c9;border:1px solid #648b70;border-radius:8px}
.g-food-chain-island .fci-status b{font-size:14px;display:block;color:#ffdf9c}
.g-food-chain-island .fci-status p{font-size:12px;margin:2px 0;line-height:1.3}
.g-food-chain-island .fci-action,.g-food-chain-island .fci-menu,.g-food-chain-island .fci-sheet button{min-height:44px;min-width:44px;padding:6px;border:1px solid #b9c9a5;border-radius:7px;background:#355545;font-size:12px;font-weight:700;color:#fff}
.g-food-chain-island .fci-actions{display:flex;gap:3px;align-items:center}
.g-food-chain-island .fci-actions [hidden]{display:none}
.g-food-chain-island .fci-sea{display:grid;grid-template-columns:1fr 1fr 44px;align-items:stretch;gap:4px;min-height:64px}
.g-food-chain-island .fci-seacard{min-height:64px;min-width:0;padding:3px 5px;display:grid;grid-template-columns:32px minmax(0,1fr);align-items:center;gap:4px;border:1px solid #92b8bc;border-radius:7px;background:linear-gradient(145deg,#b4dde0,#5c9ea8);color:#123238;text-align:left}
.g-food-chain-island .fci-seacard i{font-size:23px;font-style:normal;text-align:center}
.g-food-chain-island .fci-seacard img{width:32px;height:42px;object-fit:contain}
.g-food-chain-island .fci-seacard b{display:block;font-size:13px}
.g-food-chain-island .fci-seacard small{display:block;font-size:10px;line-height:1.15}
.g-food-chain-island .fci-seacard[aria-pressed="true"]{outline:3px solid #ffe096;outline-offset:-3px}
.g-food-chain-island .fci-dialog{position:absolute;inset:0;z-index:20;display:grid;place-items:center;padding:10px;background:#061b15bc}
.g-food-chain-island .fci-dialog[hidden]{display:none}
.g-food-chain-island .fci-sheet{color:#263c31;background:#eae1c0;padding:12px;border-radius:12px;width:min(100%,430px);max-height:92%;overflow:auto;box-shadow:0 6px 28px #0007}
.g-food-chain-island .fci-sheet h2{margin:0 0 8px;font-size:20px}
.g-food-chain-island .fci-sheet p{margin:6px 0;line-height:1.4;font-size:14px}
.g-food-chain-island .fci-sheet button{width:100%;margin:3px 0}
.g-food-chain-island .fci-sheet select{width:100%;margin:4px 0;padding:10px;font:inherit}
.g-food-chain-island .fci-big{font-size:66px;text-align:center}
.g-food-chain-island .fci-sheet img{display:block;max-height:180px;max-width:100%;margin:auto}
@container(min-width:780px){.g-food-chain-island .fci-hud{font-size:16px}.g-food-chain-island .fci-status p{font-size:16px}.g-food-chain-island .fci-status b{font-size:18px}.g-food-chain-island .fci-seacard{grid-template-columns:46px minmax(0,1fr);min-height:75px}.g-food-chain-island .fci-seacard small{font-size:13px}.g-food-chain-island .fci-seacard b{font-size:16px}}
`;
export function mount(container,ctx){
 const doc=container.ownerDocument,root=doc.createElement('section');root.className='g-food-chain-island';container.append(root);
 root.innerHTML='<style>'+css+'</style><div class="fci-hud"><span>남은 더미 <strong data-left></strong> / 16</span><span data-rank></span><small data-turn></small></div><div class="fci-board"><div class="fci-pan"></div><div class="fci-grid"></div><svg class="fci-mini bs-mini" role="button" tabindex="0" aria-label="미니맵" hidden></svg><div class="fci-camera-tools"><button data-action="mapzoom" aria-label="게임판 확대">＋</button><button data-action="mapfit" aria-label="전체 게임판 보기">▣</button><button data-action="mapexpand" aria-label="이동 공간 확장" hidden>↗</button></div></div><div class="fci-status" role="status"><div><b data-phase></b><p data-note></p></div><div class="fci-actions"><button class="fci-action" data-action="inspect">능력</button><button class="fci-action" data-action="skip" hidden>넘기기</button><button class="fci-action" data-action="end" hidden>정산</button></div></div><div class="fci-sea"><button class="fci-seacard" data-action="whale"><i>🐋</i><span><b>고래</b><small>한 마리 자유 이동</small></span></button><button class="fci-seacard" data-action="shark"><i>🦈</i><span><b>상어</b><small>인접한 하위 숫자 포식</small></span></button><button class="fci-menu" data-action="menu" aria-label="게임 메뉴">⋯</button></div><div class="fci-dialog" hidden><div class="fci-sheet" role="dialog" aria-modal="true"></div></div>';
 const q=x=>root.querySelector(x),grid=q('.fci-grid'),board=q('.fci-board'),modal=q('.fci-dialog'),sheet=q('.fci-sheet');
 const fx=ctx.fx?.scope?.(root),art=indexedArt(ctx,'animal',18),frames=indexedArt(ctx,'frame',1);
 for(const [i,k] of ['whale','shark'].entries())if(art[16+i]){const img=doc.createElement('img');img.src=art[16+i];img.alt='';q('[data-action="'+k+'"] i').replaceWith(img)}
 let s=ctx.resumeState?.v===1&&!ctx.resumeState.ended?ctx.resumeState:rules.newGame({players:ctx.players,rng:ctx.rng}),selected=null,seaMode=null,extra=0,history=[],dead=false,sent=false,assisted=!!s.practice,lastSaved=null,view=null,all=[],drag=null,camera=null,world=null,gestures=null,dragging=false;
 const mini=q('.fci-mini'),pan=q('.fci-pan'),CW=80,GAP=4,DX=CW+GAP,DY=CW*1.4+GAP,MIN=44;
 const ns='http://www.w3.org/2000/svg';
 const at=k=>grid.querySelector('[data-cell="'+k+'"]');
 const match=(m,a,b)=>m.a===a&&m.b===b||m.kind==='swap'&&m.b===a&&m.a===b;
 const targetMoves=()=>all.filter(m=>seaMode==='shark'?m.kind==='shark':seaMode==='whale'?false:['eat','move','swap','discard'].includes(m.kind));
 function candidate(a,b){if(seaMode==='whale'&&typeof b==='string'&&s.board[a]&&!s.board[b]&&a!==b)return {kind:'whaleMove',a,b};const m=targetMoves().find(m=>match(m,a,b));if(m)return m;const p=s.pending[0];if(!seaMode&&p?.any&&typeof b==='string'&&s.board[a]&&!s.board[b]&&(p.only===undefined||top(s.board[a])===p.only))return {kind:'move',a,b};return null}
 function limits(){
  const orig=layouts[s.layout||0]?.rows||layouts[0].rows,pts=Object.keys(s.board).map(xy);pts.push([0,0],[Math.max(...orig.map(r=>r.length))-1,orig.length-1]);
  if(s.pending[0]?.kind==='move'&&!seaMode){for(const m of targetMoves())if(m.b)pts.push(xy(m.b));} if(seaMode==='whale'){const b=bounds(s,1);pts.push([b.x,b.y],[b.x+b.width-1,b.y+b.height-1]);} if(selected){for(const m of targetMoves())if(m.a===selected&&m.b)pts.push(xy(m.b));if(seaMode==='whale'){const [x,y]=xy(selected);pts.push([x-1,y-1],[x+1,y+1]);const b=bounds(s,1);pts.push([b.x,b.y],[b.x+b.width-1,b.y+b.height-1])}}
  return {x:Math.min(...pts.map(p=>p[0]))-extra,y:Math.min(...pts.map(p=>p[1]))-extra,x1:Math.max(...pts.map(p=>p[0]))+extra,y1:Math.max(...pts.map(p=>p[1]))+extra}
 }

 function drawMini(){if(!camera||!world)return;const v=camera.visible(),snap=camera.snapshot(),initial=layouts[s.layout||0]?.rows||layouts[0].rows,expanded=view.x<0||view.y<0||view.x1>=Math.max(...initial.map(r=>r.length))||view.y1>=initial.length;mini.toggleAttribute('hidden',!(expanded||snap.zoom>1.05));mini.setAttribute('viewBox',[world.x,world.y,world.width,world.height].join(' '));mini.replaceChildren();const rect=(a)=>{const r=doc.createElementNS(ns,'rect');for(const [k,val] of Object.entries(a))r.setAttribute(k,val);mini.append(r)};for(const k of Object.keys(s.board)){const [x,y]=xy(k);rect({x:x*DX,y:y*DY,width:CW,height:CW*1.4,rx:5,fill:'#d5dfac',stroke:'#43654c','stroke-width':2})}const x=Math.max(world.x,v.x1),y=Math.max(world.y,v.y1);rect({x,y,width:Math.max(0,Math.min(world.x+world.width,v.x2)-x),height:Math.max(0,Math.min(world.y+world.height,v.y2)-y),fill:'#ffe09b','fill-opacity':.18,stroke:'#ffe09b','stroke-width':2,'vector-effect':'non-scaling-stroke'})}
 function renderCamera(){if(!camera||!world)return;const v=camera.snapshot(),p=camera.worldToScreen(world.x,world.y);grid.style.transform='translate('+p.x+'px,'+p.y+'px) scale('+v.scale+')';drawMini()}
 function size(){if(!view||!board.clientWidth||!board.clientHeight)return;const cols=view.x1-view.x+1,rows=view.y1-view.y+1,w={x:view.x*DX,y:view.y*DY,width:cols*DX-GAP,height:rows*DY-GAP};grid.style.setProperty('--cols',cols);grid.style.setProperty('--cw',CW+'px');grid.style.setProperty('--gap',GAP+'px');const changed=!world||Object.keys(w).some(k=>w[k]!==world[k]);world=w;const vw=board.clientWidth,vh=board.clientHeight;if(!camera)camera=BoardSpace.createCamera({bounds:w,viewportWidth:vw,viewportHeight:vh,maxZoom:12,padding:6});else{const snap=camera.snapshot();if(snap.viewportWidth!==vw||snap.viewportHeight!==vh)camera.resize(vw,vh);if(changed){camera.setBounds(w,{preserveScale:false});camera.reset()}}if(changed){const snap=camera.snapshot();if(snap.scale*CW<MIN){const focus=selected&&s.board[selected]?xy(selected):null;camera.focusScale(focus?focus[0]*DX+CW/2:snap.x,focus?focus[1]*DY+CW*.7:snap.y,MIN/CW)}}renderCamera()}
 function zoomMap(){if(!camera)return;const a=selected?xy(selected):null,v=camera.snapshot();if(a)camera.focus(a[0]*DX+CW/2,a[1]*DY+CW*.7,Math.max(1.5,v.zoom*1.35));else camera.zoomAt(v.zoom*1.35);renderCamera()}
 function fitMap(){camera?.reset();renderCamera()}

 function drawCard(el,n,count){el.classList.add('occupied');el.dataset.stack=String(count>1);const head=doc.createElement('span');head.className='fci-head';const num=doc.createElement('b');num.className='fci-num';num.textContent=n;head.append(num);if(count>1){const v=doc.createElement('span');v.className='fci-stack';v.textContent='×'+count;head.append(v)}el.append(head);const icon=doc.createElement('span');icon.className='fci-icon';if(art[n]){const im=doc.createElement('img');im.src=art[n];im.alt='';icon.append(im)}else icon.textContent=icons[n];el.append(icon);if(frames[0]){const im=doc.createElement('img');im.src=frames[0];im.alt='';im.className='fci-frame';el.append(im)}const name=doc.createElement('span');name.className='fci-name';name.textContent=animals[n];el.append(name);const ab=doc.createElement('span');ab.className='fci-ability';ab.textContent=short[n];el.append(ab)}
 function marks(a=selected,hover=null){for(const el of grid.children){const k=el.dataset.cell;const source=seaMode==='whale'?!!s.board[k]:targetMoves().some(m=>m.a===k||m.kind==='swap'&&m.b===k);el.classList.toggle('source',source);el.classList.toggle('selected',a===k);el.classList.toggle('legal',!!a&&!!candidate(a,k));el.classList.toggle('hover',hover===k)}}
 function status(){const p=s.pending[0],left=Object.keys(s.board).length; q('[data-left]').textContent=left;q('[data-rank]').textContent=left<=3?'승리 기준 도달':'목표 3개 이하';q('[data-turn]').textContent=s.turn+'턴';
 let phase='포식',note='포식자를 선택하고 1~3 낮은 먹잇감을 선택.';
 if(s.ended){phase=rules.result(s).summary;note=assisted?'연습판 · 기록 제외':'게임 종료'}else if(seaMode==='whale'){phase='고래 · 자유 이동';note='동물 더미를 선택한 후 빈칸을 선택. 이동할 때 카드 사용.'}else if(seaMode==='shark'){phase='상어 · 특별 포식';note='인접한 낮은 숫자의 먹잇감을 선택. 이전 턴 제약 무시.'}else if(p){phase=p.kind==='move'?'필수 능력 · 이동':p.kind==='swap'?'필수 능력 · 교환':'필수 능력 · 제거';note=p.kind==='move'?(p.any?'빈칸 아무 곳으로 이동':(p.min===p.max?p.min:p.min+'~'+p.max)+'칸 이동')+(p.remaining?' · '+p.remaining+'마리 남음':''):p.kind==='swap'?'두 더미를 차례로 선택':'단독 카드 하나 선택 후 확인'}else if(s.next.length){phase='이번 포식 조건';note=s.next.map(n=>abilities[n]).join(' / ')}else if(selected&&s.board[selected]){const n=top(s.board[selected]);phase=n+' · '+animals[n];note=abilities[n]}
 if(!s.ended&&!p&&!seaMode&&!all.some(m=>m.kind==='eat')){phase='일반 포식 불가';note=s.sea.length?'남은 바다 카드를 쓰거나 정산할 수 있어.':'정산 버튼으로 결과를 확인해.'}
 q('[data-phase]').textContent=phase;q('[data-note]').textContent=note;
 q('[data-action="mapexpand"]').hidden=!(seaMode==='whale'||p?.any);q('[data-action="inspect"]').disabled=!selected||!s.board[selected];
 q('[data-action="skip"]').hidden=!all.some(m=>m.kind==='unavailable');
 q('[data-action="end"]').hidden=!all.some(m=>m.kind==='end');
 for(const k of ['whale','shark']){const el=q('[data-action="'+k+'"]');el.disabled=s.ended||!s.sea.includes(k);el.setAttribute('aria-pressed',String(seaMode===k));el.querySelector('small').textContent=s.sea.includes(k)?(k==='whale'?'한 마리 자유 이동':'인접한 하위 숫자 포식'):'사용 완료'}
 }
 function paint({rebuild=true}={}){all=rules.legalMoves(s).map(JSON.parse);if(rebuild){view=limits();grid.replaceChildren();for(let y=view.y;y<=view.y1;y++)for(let x=view.x;x<=view.x1;x++){const k=key(x,y),a=s.board[k],el=doc.createElement('button');el.className='fci-cell';el.dataset.cell=k;el.setAttribute('aria-label',a?animals[top(a)]+' '+top(a)+' · '+abilities[top(a)]+' · '+a.length+'장':'빈칸 '+k);if(a)drawCard(el,top(a),a.length);grid.append(el)}size()}marks();status();if(!s.ended&&lastSaved!==s){lastSaved=s;ctx.autosave?.(s)}}
 function choose(a){selected=s.board[a]?a:null;paint({rebuild:false});}
 function commit(m){if(dead||s.ended)return false;let next;try{if(m.kind==='whaleMove')next=rules.applyMove(rules.applyMove(s,{kind:'whale'}),{kind:'move',a:m.a,b:m.b});else next=rules.applyMove(s,m)}catch{return false}history.push(s);const from=m.a&&at(m.a),rect=from&&fx?.rect?.(from),node=from?.cloneNode(true),dest=m.kind==='eat'&&s.next.includes(13)?m.a:m.b;s=next;selected=null;seaMode=null;extra=0;paint();const to=(dest&&at(dest))||(m.a&&at(m.a))||board;if(['eat','shark','move','whaleMove','swap','discard'].includes(m.kind))fx?.play?.(m.kind==='discard'?'discard':['move','whaleMove','swap'].includes(m.kind)?'move':'play',{from:rect,to,node,power:1});if(s.ended){fx?.play?.(rules.result(s).coop.won?'win':'lose',{el:root});if(!assisted&&!sent){sent=true;ctx.clearAutosave?.();ctx.finish?.(rules.result(s))}else if(assisted)ctx.clearAutosave?.({discard:true})}return true}
 const add=(tag,t)=>{const n=doc.createElement(tag);n.textContent=t;sheet.append(n);return n};
 function open(title){sheet.replaceChildren();add('h2',title);modal.hidden=false}
 function action(t,fn){const b=add('button',t);b.onclick=fn;return b}
 function close(){modal.hidden=true}
 function confirmDiscard(m){const n=top(s.board[m.a]);open('단독 카드 제거');add('p',n+' · '+animals[n]+'을 섬에서 제거할까?');action('제거',()=>{close();commit(m)});action('취소',close)}
 function click(k){if(s.ended)return;const m=selected&&candidate(selected,k);if(m&&commit(m))return;const d=targetMoves().find(m=>m.kind==='discard'&&m.a===k);if(d){confirmDiscard(d);return}choose(selected===k?null:k)}
 function inspect(){if(!selected||!s.board[selected])return;const a=s.board[selected],n=top(a);open(n+' · '+animals[n]);if(art[n]){const im=doc.createElement('img');im.src=art[n];sheet.append(im)}else add('div',icons[n]).className='fci-big';add('p',abilities[n]);add('p','더미 위 → 아래: '+a.slice().reverse().map(v=>v+' '+animals[v]).join(' · '));action('닫기',close)}
 function help(){open('게임 규칙');add('p','포식자는 보통 상하좌우에 있는 1~3 작은 숫자의 먹잇감을 먹어. 더미 전체를 이동하며 맨 위 카드가 현재 동물이야.');add('p','포식 후 특수 능력은 반드시 처리해. 고래와 상어는 각각 한 번 사용할 수 있어.');add('p','더 이상 포식할 수 없으면 정산. 더미 3개 이하가 승리, 1개면 최고 등급.');action('닫기',close)}
 function setup(){open('새 게임');const l=doc.createElement('select');l.setAttribute('aria-label','초기 배치');layouts.forEach((p,i)=>{const o=doc.createElement('option');o.value=i;o.textContent=p.name;l.append(o)});l.value=s.layout||0;const sea=doc.createElement('select');sea.setAttribute('aria-label','바다 카드 수');[2,1,0].forEach(n=>{const o=doc.createElement('option');o.value=n;o.textContent='바다 카드 '+n+'장';sea.append(o)});sea.value=s.seaTotal??2;sheet.append(l,sea);action('현재 판 종료 후 시작',()=>{s=rules.newGame({rng:ctx.rng,players:ctx.players,layout:+l.value,seaCount:+sea.value});history=[];selected=null;seaMode=null;extra=0;camera=null;world=null;sent=false;assisted=false;close();paint()});action('취소',close)}
 function menu(){open('게임 메뉴');action('새 게임',setup);const undo=action('되돌리기 · 연습판 전환',()=>{if(!history.length||sent)return;assisted=true;s={...history.pop(),practice:true};selected=null;seaMode=null;close();paint()});undo.disabled=!history.length||sent;action('규칙 도움말',help);action('카드 확대',()=>{zoomMap();close()});action('화면 맞춤',()=>{fitMap();close()});action('닫기',close)}
 function target(p){if(!camera||!view)return null;const r=board.getBoundingClientRect(),x=p.x-r.left,y=p.y-r.top;if(x<0||y<0||x>=r.width||y>=r.height)return null;const w=camera.screenToWorld(x,y),i=Math.floor(w.x/DX),j=Math.floor(w.y/DY);return i>=view.x&&i<=view.x1&&j>=view.y&&j<=view.y1?key(i,j):null}
 drag=BoardDrag.mount(root,{selector:'.fci-cell.occupied',revision:()=>s,source:n=>{const a=n.dataset.cell;return seaMode==='whale'||targetMoves().some(m=>m.b&&(m.a===a||m.kind==='swap'&&m.b===a))?{a,label:animals[top(s.board[a])]}:null},begin:t=>{dragging=true;selected=t.a;marks();status();return true},target,targets:t=>Array.from(grid.children).map(n=>n.dataset.cell).filter(k=>candidate(t.a,k)),validate:(t,k)=>!!candidate(t.a,k),preview:(t,k,v)=>marks(t.a,v?.ok?k:null),commit:(t,k)=>{const m=candidate(t.a,k);return !!m&&commit(m)},autoPan:(t,p,dt)=>{if(!camera)return;const r=board.getBoundingClientRect(),x=p.x-r.left,y=p.y-r.top;if(x<0||y<0||x>=r.width||y>=r.height)return;const v=BoardSpace.edgeVelocity({x,y},r.width,r.height);if(v.x||v.y){camera.pan(v.x*dt,v.y*dt);renderCamera()}},end:()=>{dragging=false;if(!dead)marks()},enabled:()=>!dead&&!s.ended&&modal.hidden,threshold:8,touchLift:0});
 root.onclick=e=>{const a=e.target.closest('[data-action]')?.dataset.action,k=e.target.closest('[data-cell]')?.dataset.cell;if(k){click(k);return}if(a==='mapzoom')zoomMap();else if(a==='mapfit')fitMap();else if(a==='mapexpand'){extra=Math.min(12,extra+1);paint()}else if(a==='menu')menu();else if(a==='inspect')inspect();else if(['whale','shark'].includes(a)){seaMode=seaMode===a?null:a;selected=null;extra=0;paint()}else if(a==='skip')commit({kind:'unavailable'});else if(a==='end')commit({kind:'end'})};
 root.oncontextmenu=e=>{const k=e.target.closest('[data-cell]')?.dataset.cell;if(k&&s.board[k]){e.preventDefault();selected=k;marks();status();inspect()}};
 // Shared camera gestures on the empty-board surface keep card dragging independent.
 function bindMap(){if(!camera||gestures)return;const proxy={snapshot:()=>camera.snapshot(),zoomAt:(...a)=>camera.zoomAt(...a),pan:(...a)=>camera.pan(...a)};gestures=BoardSpace.bindGestures(pan,proxy,{enabled:()=>!dragging&&!dead&&modal.hidden,onChange:renderCamera,onTap:p=>{const r=board.getBoundingClientRect(),k=target({x:p.x+r.left,y:p.y+r.top});if(k)click(k)}})}
 mini.addEventListener('pointerdown',e=>{if(!camera||dragging)return;const m=mini.getScreenCTM();if(!m)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());camera.focus(p.x,p.y);renderCamera()});
 mini.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fitMap()}});
 board.addEventListener('wheel',e=>{if(e.target===pan||!camera||dragging)return;e.preventDefault();const r=board.getBoundingClientRect();camera.zoomAt(camera.snapshot().zoom*Math.exp(-e.deltaY*(e.deltaMode===1?.025:.0015)),e.clientX-r.left,e.clientY-r.top);renderCamera()},{passive:false});
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>{if(!dead){size();bindMap()}}):null;observer?.observe(board);paint();bindMap();
 return {destroy(){dead=true;observer?.disconnect();gestures?.destroy();drag.destroy();root.remove()}};
}
export function applyMove(state,move){const next=rules.applyMove(state,move);Object.assign(state,next);return state}
export default {...rules,applyMove,mount};
