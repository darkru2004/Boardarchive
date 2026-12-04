// Labyrinth prototype. Original SVG/CSS, no copyrighted art.
// Rule basis: Ravensburger 2017 base rules; loose tile mix provisional.
import BoardSlide from '../core/board-slide.js';
const HOME=[{x:0,y:0},{x:6,y:6},{x:6,y:0},{x:0,y:6}];
const FIXED=[[6,14,14,12],[7,7,14,13],[7,11,13,13],[3,11,11,9]];
const colors=['#ef6464','#5faaff','#f4cd65','#78d9a1'];
const same=(a,b)=>a.x===b.x&&a.y===b.y;
const clone=s=>JSON.parse(JSON.stringify(s));
const key=BoardSlide.key;
const entries=()=>['left','right','top','bottom'].flatMap(side=>[1,3,5].map(index=>({side,index})));
const target=(s,p)=>p.goals[0]??null;
function setup({players,options={},rng}){
 const n=players.length;if(n<2||n>4)throw Error('2–4 players required');
 let id=0,g=0;
 const board=Array.from({length:7},(_,y)=>Array.from({length:7},(_,x)=>x%2||y%2?null:{id:id++,mask:FIXED[y/2][x/2],fixed:true,treasure:(x===0||x===6)&&(y===0||y===6)?null:++g}));
 const loose=[];
 // BGG component listing: 13 plain straight, 9 plain corners, 12 object tiles.
 for(const [mask,count,has] of [[5,13,false],[3,9,false],[3,6,true],[7,6,true]])for(let i=0;i<count;i++)loose.push({id:id++,mask:BoardSlide.rotateMask(mask,rng.int(4)),fixed:false,treasure:has?++g:null});
 const shuffled=rng.shuffle(loose);
 for(let y=0;y<7;y++)for(let x=0;x<7;x++)if(!board[y][x])board[y][x]=shuffled.pop();
 const deck=rng.shuffle(Array.from({length:24},(_,i)=>i+1)), size=24/n;
 return {v:1,board,spare:shuffled.pop(),pieces:players.map((p,i)=>({id:i,...HOME[i],goals:deck.slice(i*size,(i+1)*size),found:[]})),seat:rng.int(n),phase:'slide',ban:null,winner:null,turn:0,junior:!!options.junior};
}
function slides(s){return entries().filter(e=>key(e)!==s.ban).flatMap(entry=>{const seen=new Set();return [0,1,2,3].flatMap(rotation=>{const mask=BoardSlide.rotateMask(s.spare.mask,rotation);if(seen.has(mask))return [];seen.add(mask);return [{type:'slide',...entry,rotation}];});});}
function plan(s,m){return BoardSlide.plan({board:s.board,spare:{...s.spare,mask:BoardSlide.rotateMask(s.spare.mask,m.rotation)},entry:{side:m.side,index:m.index},pieces:s.pieces,piecePolicy:'wrap'});}
function moves(s){if(s.winner!==null)return [];if(s.phase==='slide')return slides(s);return BoardSlide.reachable(s.board,s.pieces[s.seat]).map(p=>({type:'walk',...p}));}
function match(a,b){return a.type===b.type&&(a.type==='slide'?a.side===b.side&&a.index===b.index&&a.rotation===b.rotation:a.x===b.x&&a.y===b.y);}
function apply(s,m){
 if(!m||!moves(s).some(x=>match(x,m)))throw Error('Illegal move');
 if(m.type==='slide'){const p=plan(s,m);Object.assign(s,{board:p.board,spare:p.spare,pieces:p.pieces,ban:key(p.reverse),phase:'walk'});return s;}
 const p=s.pieces[s.seat];p.x=m.x;p.y=m.y;
 const t=s.board[m.y][m.x].treasure;
 const i=s.junior?p.goals.indexOf(t):t===target(s,p)&&t!==null?0:-1;
 if(i>=0)p.found.push(...p.goals.splice(i,1));
 if(!p.goals.length&&same(p,HOME[p.id]))s.winner=s.seat;
 else{s.seat=(s.seat+1)%s.pieces.length;s.phase='slide';s.turn++;}
 return s;
}
function positions(s,p){if(!p.goals.length)return [HOME[p.id]];const wants=s.junior?p.goals:[p.goals[0]];const out=[];s.board.forEach((r,y)=>r.forEach((t,x)=>{if(wants.includes(t.treasure))out.push({x,y});}));return out;}
function value(s,p,to){const goals=positions(s,p);const d=goals.length?Math.min(...goals.map(g=>Math.abs(g.x-to.x)+Math.abs(g.y-to.y))):8;return d===0?100: -d*5+(3-Math.abs(3-to.x)+3-Math.abs(3-to.y))*.15;}
function choose(s,traits={},rng){
 const legal=moves(s);if(!legal.length)return {move:null,reason:'종료'};
 const skill=traits.skill??5;let best=-Infinity,pick=legal[0];
 for(const m of legal){let score;
 if(m.type==='slide'){const q=plan(s,m),p=q.pieces[s.seat],v={...s,board:q.board,spare:q.spare,pieces:q.pieces};const reached=BoardSlide.reachable(q.board,p);score=Math.max(...reached.map(to=>value(v,p,to)))+reached.length*.06;}
 else score=value(s,s.pieces[s.seat],m);
 score+=rng.int(100)/100*Math.max(0,8-skill)*2;
 if(score>best){best=score;pick=m;}
 }return {move:pick,reason:'목표까지 연결되는 통로를 탐색'};
}
function result(s){const order=s.pieces.slice().sort((a,b)=>Number(b.id===s.winner)-Number(a.id===s.winner)||b.found.length-a.found.length);return {ranking:order.map((p,i)=>({seat:p.id,rank:i+1,score:p.found.length})),summary:s.winner===null?'진행 중':'보물을 찾고 출발점으로 귀환'};}
function tileSVG(t){return '<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="5" fill="'+(t.fixed?'#39484a':'#52605e')+'"/><g stroke="#eee1b5" stroke-width="31" stroke-linecap="round">'+[[50,0],[100,50],[50,100],[0,50]].map(([x,y],i)=>t.mask&(1<<i)?'<path d="M50 50 L'+x+' '+y+'"/>':'').join('')+'</g><circle cx="50" cy="50" r="15" fill="#eee1b5"/>'+(t.treasure?'<circle cx="50" cy="50" r="18" fill="#b87628"/><text x="50" y="57" text-anchor="middle" fill="white" font-size="20" font-weight="bold">'+t.treasure+'</text>':'')+'</svg>';}
function mount(container,ctx){
 let s=ctx.resumeState?.board?clone(ctx.resumeState):setup({players:ctx.players,options:ctx.options,rng:ctx.rng}),rot=0,dead=false,timer,finished=false,moving=false,animation=null,raf=0;
 const root=document.createElement('section');root.className='g-labyrinth';container.append(root);
 const css=document.createElement('style');css.textContent="\n.g-labyrinth{--lb-ink:#f8eaca;--lb-accent:#e7c46a;--lb-surface:#243d3e;--lb-line:#536664;box-sizing:border-box;font-family:var(--fk,system-ui);color:var(--lb-ink);background:#182d30;border-radius:10px;padding:6px;width:100%;height:var(--lb-height,calc(100dvh - 64px));min-height:0;min-width:0;margin:0 auto;overflow:hidden;position:relative;isolation:isolate;touch-action:manipulation}\n.g-labyrinth *{box-sizing:border-box}\n.g-labyrinth .lb-panel{display:grid;grid-template-rows:66px 26px minmax(0,1fr) 100px 46px;gap:5px;height:100%;min-height:0;max-width:100%;width:100%;margin:0 auto;overflow:hidden}\n.g-labyrinth .lb-opponents{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;min-height:0;position:relative}\n.g-labyrinth .lb-opponents[data-count=\"1\"]{grid-template-columns:minmax(0,1fr)}\n.g-labyrinth .lb-opponents[data-count=\"2\"]{grid-template-columns:repeat(2,minmax(0,1fr))}\n.g-labyrinth .lb-player{display:grid;grid-template-columns:32px minmax(0,1fr);align-items:center;gap:5px;padding:4px;background:var(--lb-surface);border:1px solid var(--lb-line);border-radius:7px;min-width:0;min-height:0;overflow:hidden}\n.g-labyrinth .lb-player.lb-active{border-color:var(--lb-accent);box-shadow:inset 0 0 0 1px var(--lb-accent)}\n.g-labyrinth .lb-avatar{width:32px;height:32px;border:2px solid var(--lb-seat);border-radius:50%;overflow:hidden;display:grid;place-items:center;flex-shrink:0;font-weight:bold;color:var(--lb-seat);line-height:1}\n.g-labyrinth .lb-avatar>*{max-width:100%;max-height:100%;margin:0}\n.g-labyrinth .lb-player-copy{display:grid;gap:3px;min-width:0;font-size:11px;line-height:1.2}\n.g-labyrinth .lb-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.g-labyrinth .lb-player-copy strong{font:600 12px var(--fd,system-ui);color:var(--lb-accent)}\n.g-labyrinth .lb-status{display:flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap;overflow:hidden;font-size:12px;line-height:1.2}\n.g-labyrinth .lb-stage{min-width:0;min-height:0;display:grid;place-items:center;position:relative;overflow:hidden}\n.g-labyrinth .lb-board{--lb-gutter:25px;--lb-gap:1px;display:grid;grid-template-columns:var(--lb-gutter) repeat(7,minmax(0,1fr)) var(--lb-gutter);grid-template-rows:var(--lb-gutter) repeat(7,minmax(0,1fr)) var(--lb-gutter);gap:var(--lb-gap);width:var(--lb-board-size,100%);height:var(--lb-board-size,100%);max-width:100%;max-height:100%;margin:auto;position:relative;flex:none;overflow:hidden}\n.g-labyrinth button{font:inherit;color:inherit;background:#34494a;border:1px solid #7b8b83;border-radius:5px;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}\n.g-labyrinth button:disabled{cursor:default}\n.g-labyrinth .lb-cell{position:relative;min-width:0;min-height:0;padding:0;line-height:0;border:0;border-radius:3px;overflow:hidden;opacity:1;background:#52605e}\n.g-labyrinth .lb-cell svg{display:block;width:100%;height:100%}\n.g-labyrinth .lb-cell.lb-reach{outline:2px solid #8cec9c;outline-offset:-2px;z-index:1}\n.g-labyrinth .lb-cell.lb-goal{box-shadow:inset 0 0 0 2px #ffcb65}\n.g-labyrinth .lb-cell.lb-goal:after{content:\"\";position:absolute;inset:1px;border:2px solid #ffcb65;border-radius:3px;pointer-events:none}\n.g-labyrinth .lb-pawn{position:absolute;width:26%;height:26%;border:1px solid white;border-radius:50%;top:2%;box-shadow:0 1px 4px #000;pointer-events:none}\n.g-labyrinth .lb-home{position:absolute;bottom:1%;right:2%;width:24%;height:24%;border:1px solid #fff;border-radius:2px;background:var(--lb-seat);display:grid;place-items:center;color:#182d30;font-size:clamp(7px,2.2vw,13px);line-height:1;pointer-events:none}\n.g-labyrinth .lb-arrow{padding:0;min-width:0;min-height:0;font-size:clamp(12px,4vw,19px);line-height:1;font-weight:bold;background:#334c48;color:var(--lb-accent);border-color:#6c7c70;position:relative;z-index:3}\n.g-labyrinth .lb-arrow:disabled{opacity:.22}\n.g-labyrinth .lb-arrow.lb-ban{opacity:.6;color:#ff9494;border-style:dashed}\n.g-labyrinth .lb-dock{display:grid;grid-template-columns:1fr 1fr;gap:6px;min-height:0}\n.g-labyrinth .lb-dock-card{min-width:0;min-height:0;border:1px solid var(--lb-line);border-radius:8px;background:var(--lb-surface);padding:5px;display:grid;grid-template-rows:15px minmax(0,1fr);gap:3px}\n.g-labyrinth .lb-dock-label{color:#d2d9c7;text-align:center;font-size:11px;line-height:15px;white-space:nowrap}\n.g-labyrinth .lb-goal-body{display:flex;align-items:center;justify-content:center;gap:6px;min-width:0;overflow:hidden}\n.g-labyrinth .lb-goal-token{width:40px;height:40px;flex:0 0 auto;display:grid;place-items:center;border-radius:50%;background:#b87628;color:white;border:2px solid #f0cd85;font:700 21px var(--fd,system-ui)}\n.g-labyrinth .lb-goal-text{min-width:0;font-size:12px;line-height:1.3;overflow-wrap:anywhere}\n.g-labyrinth .lb-goal-many{display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:3px;max-height:100%;overflow:hidden}\n.g-labyrinth .lb-goal-many span{display:grid;place-items:center;width:21px;height:21px;border-radius:50%;background:#b87628;font-size:11px;font-weight:bold}\n.g-labyrinth .lb-spare-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(44px,1fr);align-items:center;justify-items:center;gap:4px;min-height:0}\n.g-labyrinth .lb-spare{width:100%;height:100%;max-width:58px;max-height:58px;min-height:0;display:grid;place-items:center}\n.g-labyrinth .lb-spare svg{display:block;width:100%;height:100%;max-height:58px}\n.g-labyrinth .lb-rotate{min-height:44px;min-width:44px;max-width:100%;padding:0 4px;display:flex;align-items:center;justify-content:center;gap:2px;font-size:12px;font-weight:bold;white-space:nowrap}\n.g-labyrinth .lb-rotate:disabled{opacity:.4}\n.g-labyrinth .lb-self{display:grid;grid-template-columns:32px minmax(0,1fr) auto;align-items:center;gap:6px;min-width:0;padding:4px 6px;background:var(--lb-surface);border:1px solid var(--lb-line);border-radius:7px}\n.g-labyrinth .lb-self.lb-active{border-color:var(--lb-accent)}\n.g-labyrinth .lb-self-copy{min-width:0;display:grid;gap:3px;font-size:11px;line-height:1}\n.g-labyrinth .lb-progress{display:flex;gap:3px;align-items:center;min-width:0}\n.g-labyrinth .lb-progress i{display:block;flex:1 1 0;max-width:15px;height:7px;border-radius:2px;background:#52605e}\n.g-labyrinth .lb-progress i.lb-found{background:var(--lb-accent)}\n.g-labyrinth .lb-self strong{font:700 17px var(--fd,system-ui);color:var(--lb-accent);white-space:nowrap}\n.g-labyrinth .lb-speech-layer{position:absolute;inset:0;pointer-events:none;z-index:5}\n.g-labyrinth .lb-speech-layer:empty{display:none}\n.g-labyrinth .lb-speech-layer>*{position:absolute;top:70px;left:8px;right:8px;max-width:300px;margin:auto;padding:6px 9px;border-radius:8px;background:#f8eaca;color:#182d30;font-size:12px}\n.g-labyrinth[data-compact=\"1\"] .lb-panel{grid-template-rows:48px 22px minmax(0,1fr) 82px 38px;gap:3px}\n.g-labyrinth[data-compact=\"1\"] .lb-avatar{width:27px;height:27px}\n.g-labyrinth[data-compact=\"1\"] .lb-dock-card{padding:3px;gap:1px}\n.g-labyrinth[data-compact=\"1\"] .lb-spare{max-width:48px;max-height:48px}\n.g-labyrinth[data-compact=\"1\"] .lb-self{padding:2px 5px}\n.g-labyrinth[data-wide=\"1\"] .lb-panel{max-width:min(100%,980px);grid-template-columns:minmax(0,1fr) minmax(200px,28%);grid-template-rows:66px 26px minmax(0,1fr) 46px}\n.g-labyrinth[data-wide=\"1\"] .lb-opponents,.g-labyrinth[data-wide=\"1\"] .lb-status{grid-column:1/-1}\n.g-labyrinth[data-wide=\"1\"] .lb-stage{grid-column:1;grid-row:3/5}\n.g-labyrinth[data-wide=\"1\"] .lb-dock{grid-column:2;grid-row:3;grid-template-columns:1fr;grid-template-rows:100px 100px;align-content:center}\n.g-labyrinth[data-wide=\"1\"] .lb-self{grid-column:2;grid-row:4}\n\n.g-labyrinth .lb-board{overflow:visible}\n.g-labyrinth .lb-arrow:not(:disabled):after{content:\"\";position:absolute;inset:0;pointer-events:auto}\n.g-labyrinth .lb-arrow[data-side=\"top\"]:not(:disabled):after{bottom:calc(-1 * max(0px,44px - var(--lb-gutter)))}\n.g-labyrinth .lb-arrow[data-side=\"bottom\"]:not(:disabled):after{top:calc(-1 * max(0px,44px - var(--lb-gutter)))}\n.g-labyrinth .lb-arrow[data-side=\"left\"]:not(:disabled):after{right:calc(-1 * max(0px,44px - var(--lb-gutter)))}\n.g-labyrinth .lb-arrow[data-side=\"right\"]:not(:disabled):after{left:calc(-1 * max(0px,44px - var(--lb-gutter)))}\n";root.append(css);
 const panel=document.createElement('div');panel.className='lb-panel';root.append(panel);
 const speech=document.createElement('div');speech.className='lb-speech-layer';speech.setAttribute('aria-live','polite');root.append(speech);
 const human=()=>!!ctx.players[s.seat]?.human;
 const local=()=>ctx.players[s.seat]?.human?s.seat:Math.max(0,ctx.players.findIndex(p=>p.human));
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const name=i=>ctx.players[i]?.name|| (ctx.players[i]?.human?'나':(i+1)+'번 AI');
 const ko={top:'위',bottom:'아래',left:'왼쪽',right:'오른쪽'};
 function fitBoard(){
  const stage=panel.querySelector('.lb-stage'),board=panel.querySelector('.lb-board');
  if(!stage||!board)return;
  const size=Math.floor(Math.min(stage.clientWidth,stage.clientHeight));
  board.style.setProperty('--lb-board-size',Math.max(0,size)+'px');
  board.style.setProperty('--lb-gutter',Math.max(18,Math.min(30,Math.round(size*.075)))+'px');
 }
 function layout(){
  if(dead)return;
  const rect=root.getBoundingClientRect(),v=window.visualViewport;
  const viewportBottom=v? v.offsetTop+v.height:window.innerHeight;
  let bottom=0;
  for(let p=root.parentElement;p&&p!==document.documentElement;p=p.parentElement){
   const cs=getComputedStyle(p);bottom+=parseFloat(cs.paddingBottom)||0;
   bottom+=parseFloat(cs.borderBottomWidth)||0;
  }
  const height=Math.max(0,Math.floor(viewportBottom-Math.max(0,rect.top)-bottom-2));
  root.style.setProperty('--lb-height',height+'px');
  root.dataset.compact=height<570?'1':'0';
  root.dataset.wide=root.clientWidth>=760&&root.clientWidth>height*1.13?'1':'0';
  fitBoard();
 }
 function requestLayout(){if(dead||raf)return;raf=window.requestAnimationFrame(()=>{raf=0;layout();});}
 function avatar(i){return '<span class="lb-avatar" data-avatar="'+i+'" style="--lb-seat:'+colors[i]+'">'+(i+1)+'</span>';}
 function player(q){return '<div class="lb-player '+(s.seat===q.id?'lb-active':'')+'">'+avatar(q.id)+'<div class="lb-player-copy"><span class="lb-name">'+esc(name(q.id))+'</span><strong>'+q.found.length+' / '+(24/s.pieces.length)+'</strong></div></div>';}
 function goalView(p){
  if(!p.goals.length)return '<span class="lb-goal-token">⌂</span><span class="lb-goal-text">출발점으로<br>돌아가기</span>';
  if(s.junior)return '<div class="lb-goal-many">'+p.goals.map(g=>'<span>'+g+'</span>').join('')+'</div>';
  return '<span class="lb-goal-token">'+p.goals[0]+'</span><span class="lb-goal-text">보물 '+p.goals[0]+'번<br>남은 '+p.goals.length+'개</span>';
 }
 function render(){
  const me=local(),p=s.pieces[me],legal=moves(s),can=human()&&s.winner===null,total=24/s.pieces.length;
  const message=s.winner!==null?'게임 종료':!can?esc(name(s.seat))+' · '+(s.phase==='slide'?'미로 밀기':'말 이동'):s.phase==='slide'?'타일을 돌리고 화살표를 누르세요':'초록색 칸으로 이동하세요';
  let html='<div class="lb-opponents" data-count="'+(s.pieces.length-1)+'">'+s.pieces.filter(q=>q.id!==me).map(player).join('')+'</div><div class="lb-status" aria-live="polite"><strong>턴 '+(s.turn+1)+'</strong><span>· '+message+'</span></div><div class="lb-stage"><div class="lb-board" aria-label="7×7 미로">';
  for(let y=-1;y<=7;y++)for(let x=-1;x<=7;x++){
   if(x>=0&&x<7&&y>=0&&y<7){
    const t=s.board[y][x],reach=can&&s.phase==='walk'&&legal.some(m=>m.x===x&&m.y===y);
    const goal=!!t.treasure&&(s.junior?p.goals.includes(t.treasure):p.goals[0]===t.treasure)||!p.goals.length&&same({x,y},HOME[me]);
    const home=HOME.findIndex((h,i)=>i<s.pieces.length&&same(h,{x,y}));
    html+='<button class="lb-cell '+(reach?'lb-reach ':'')+(goal?'lb-goal':'')+'" data-x="'+x+'" data-y="'+y+'" aria-label="'+(x+1)+'열 '+(y+1)+'행 '+(t.treasure?'보물 '+t.treasure:'')+'" '+(!reach?'disabled':'')+'>'+tileSVG(t)+(home>=0?'<span class="lb-home" style="--lb-seat:'+colors[home]+'">⌂</span>':'')+s.pieces.filter(q=>q.x===x&&q.y===y).map(q=>'<span class="lb-pawn" style="left:'+(q.id*24)+'%;background:'+colors[q.id]+'"></span>').join('')+'</button>';continue;
   }
   const side=y===-1?'top':y===7?'bottom':x===-1?'left':'right',index=side==='top'||side==='bottom'?x:y;
   if(![1,3,5].includes(index)){html+='<span></span>';continue;}
   const banned=key({side,index})===s.ban,ok=can&&s.phase==='slide'&&!banned;
   html+='<button class="lb-arrow '+(banned?'lb-ban':'')+'" data-side="'+side+'" data-index="'+index+'" aria-label="'+ko[side]+' '+(index+1)+'번 삽입'+(banned?' 금지':'')+'" '+(!ok?'disabled':'')+'>'+(banned?'×':{top:'▼',bottom:'▲',left:'▶',right:'◀'}[side])+'</button>';
  }
  html+='</div></div><div class="lb-dock"><div class="lb-dock-card"><div class="lb-dock-label">내 목표 보물</div><div class="lb-goal-body">'+goalView(p)+'</div></div><div class="lb-dock-card"><div class="lb-dock-label">삽입 타일</div><div class="lb-spare-body"><div class="lb-spare">'+tileSVG({...s.spare,mask:BoardSlide.rotateMask(s.spare.mask,rot)})+'</div><button class="lb-rotate" data-rotate="1" '+(!can||s.phase!=='slide'?'disabled':'')+'>↻ 회전</button></div></div></div><div class="lb-self '+(s.seat===me?'lb-active':'')+'">'+avatar(me)+'<div class="lb-self-copy"><span class="lb-name">'+esc(name(me))+' · 보물 수집</span><div class="lb-progress">'+Array.from({length:total},(_,i)=>'<i class="'+(i<p.found.length?'lb-found':'')+'"></i>').join('')+'</div></div><strong>'+p.found.length+'/'+total+'</strong></div>';
  panel.innerHTML=html;
  if(typeof ctx.avatar==='function')for(const slot of panel.querySelectorAll('[data-avatar]')){const a=ctx.avatar(Number(slot.dataset.avatar),28);if(a?.nodeType)slot.replaceChildren(a);}
  layout();
 }
 function step(m){
  if(dead||finished||moving)return;
  const motion=m.type==='slide'?plan(s,m):null;
  apply(s,m);rot=0;ctx.autosave?.(s);render();
  if(!motion){schedule();return;}
  moving=true;
  const cells=motion.moves.filter(q=>q.kind!=='exit').map(q=>panel.querySelector('[data-x="'+q.to.x+'"][data-y="'+q.to.y+'"]')).filter(Boolean);
  const dx=motion.step.x,dy=motion.step.y;
  animation=BoardSlide.animate({duration:300,draw(t){for(const el of cells){el.style.zIndex='2';el.style.transform='translate('+(-dx*(1-t)*100)+'%,'+(-dy*(1-t)*100)+'%)';}},done(){for(const el of cells){el.style.transform='';el.style.zIndex='';}moving=false;if(!dead)schedule();}});
 }
 function schedule(){clearTimeout(timer);if(dead||finished)return;if(s.winner!==null){finished=true;ctx.finish?.(result(s));return;}if(!human())timer=setTimeout(()=>{if(!dead)step(choose(s,ctx.players[s.seat]?.traits,ctx.rng).move);},450);}
 function click(e){const b=e.target.closest('button');if(!b||b.disabled||!human()||finished||moving)return;if(b.dataset.rotate){rot=(rot+1)%4;render();return;}if(b.dataset.side){const mask=BoardSlide.rotateMask(s.spare.mask,rot);const m=moves(s).find(q=>q.side===b.dataset.side&&q.index===Number(b.dataset.index)&&BoardSlide.rotateMask(s.spare.mask,q.rotation)===mask);if(m)step(m);}else if(b.dataset.x!==undefined)step({type:'walk',x:Number(b.dataset.x),y:Number(b.dataset.y)});}
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(requestLayout):null;observer?.observe(container);
 window.addEventListener('resize',requestLayout);window.visualViewport?.addEventListener('resize',requestLayout);document.addEventListener('fullscreenchange',requestLayout);
 panel.addEventListener('click',click);render();requestLayout();schedule();return {destroy(){dead=true;animation?.cancel();clearTimeout(timer);if(raf)window.cancelAnimationFrame(raf);observer?.disconnect();window.removeEventListener('resize',requestLayout);window.visualViewport?.removeEventListener('resize',requestLayout);document.removeEventListener('fullscreenchange',requestLayout);panel.removeEventListener('click',click);root.remove();}};
}
export default {meta:{id:'labyrinth',name:'라비린스',version:'0.1.0',players:{min:2,max:4},minutes:30,campaign:null,autosave:true},newGame:setup,currentSeat:s=>s.seat,isOver:s=>s.winner!==null,legalMoves:moves,applyMove:apply,botChoose:choose,result,mount};
export {setup,moves,apply,choose,plan,HOME};
