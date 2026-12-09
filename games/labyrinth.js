import {BoardDrag} from '../src/board-drag.js';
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
 const deck=rng.shuffle(Array.from({length:24},(_,i)=>i+1)), size=options.quick?Math.min(Math.floor(24/n),[3,5,7].includes(Number(options.count))?Number(options.count):3):24/n;
 return {v:1,board,spare:shuffled.pop(),pieces:players.map((p,i)=>({id:i,...HOME[i],goals:deck.slice(i*size,(i+1)*size),found:[]})),seat:rng.int(n),phase:'slide',ban:null,winner:null,turn:0,junior:!options.quick&&!!options.junior,quick:!!options.quick,returnHome:!options.quick||!!options.returnHome};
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
 if(!p.goals.length&&(s.returnHome===false||same(p,HOME[p.id])))s.winner=s.seat;
 else{s.seat=(s.seat+1)%s.pieces.length;s.phase='slide';s.turn++;}
 return s;
}
function positions(s,p){if(!p.goals.length)return [HOME[p.id]];const wants=s.junior?p.goals:[p.goals[0]];const out=[];s.board.forEach((r,y)=>r.forEach((t,x)=>{if(wants.includes(t.treasure))out.push({x,y});}));return out;}
function value(s,p,to){const goals=positions(s,p);const d=goals.length?Math.min(...goals.map(g=>Math.abs(g.x-to.x)+Math.abs(g.y-to.y))):8;return d===0?100: -d*5+(3-Math.abs(3-to.x)+3-Math.abs(3-to.y))*.15;}
function referenceChoose(s,traits={},rng){
 const legal=moves(s);if(!legal.length)return {move:null,reason:'종료'};
 const skill=traits.skill??5;let best=-Infinity,pick=legal[0];
 for(const m of legal){let score;
 if(m.type==='slide'){const q=plan(s,m),p=q.pieces[s.seat],v={...s,board:q.board,spare:q.spare,pieces:q.pieces};const reached=BoardSlide.reachable(q.board,p);score=Math.max(...reached.map(to=>value(v,p,to)))+reached.length*.06;}
 else score=value(s,s.pieces[s.seat],m);
 score+=rng.int(100)/100*Math.max(0,8-skill)*2;
 if(score>best){best=score;pick=m;}
 }return {move:pick,reason:'목표까지 연결되는 통로를 탐색'};
}

 // Game-specific bounded human-like search. Never call referenceChoose during play.
 const HUMAN_AI=[
  [1,1,2,60],[2,1,3,50],[2,1,4,40],[3,1,5,32],[3,2,6,25],
  [4,2,8,18],[4,2,10,12],[5,2,12,8],[6,2,15,5],[6,3,18,3]
 ];
 function aiProfile(traits={}){
  const raw=traits.skill??5;if(raw>1)traits={...traits,skill:raw<=3?2:raw<=6?6:raw<=8?8:10};
  const sk=Number(traits.skill),skill=Math.max(1,Math.min(10,Number.isFinite(sk)?Math.round(sk):5));
  const [directions,rotations,depth,error]=HUMAN_AI[skill-1];
  const stat=(k)=>Number.isFinite(Number(traits[k]))?Math.max(0,Math.min(10,Number(traits[k]))):5;
  const patience=stat('patience'),risk=stat('risk'),aggression=stat('aggression');
  return {skill,directions,rotations,depth,error,patience,risk,aggression,
   // Trait variation changes perception and stopping, never raises the hard skill budget.
   mistake:Math.max(error*.65,Math.min(85,error+(risk-5)*1.2+(5-patience)*.9)),
   early:Math.max(5,Math.min(85,62-skill*4+(5-patience)*4))};
 }
 function perceive(board,start,depth){
  const q=[{x:start.x,y:start.y,d:0}],seen=new Set([start.x+','+start.y]),dirs=[[0,-1],[1,0],[0,1],[-1,0]];
  for(let i=0;i<q.length;i++){
   const {x,y,d}=q[i];if(d>=depth)continue;
   for(let j=0;j<4;j++){const nx=x+dirs[j][0],ny=y+dirs[j][1],k=nx+','+ny;
    if(nx<0||nx>=7||ny<0||ny>=7||seen.has(k)||!(board[y][x].mask&(1<<j))||!(board[ny][nx].mask&(1<<((j+2)%4))))continue;
    seen.add(k);q.push({x:nx,y:ny,d:d+1});
   }
  }return q;
 }
 function observedValue(goals,p,prof){
  const d=goals.length?Math.min(...goals.map(g=>Math.abs(g.x-p.x)+Math.abs(g.y-p.y))):8;
  // Long routes require attention even if their endpoint is attractive.
  return d===0?60-p.d*.12:-d*5-p.d*(.1+(10-prof.patience)*.035);
 }
 function candidateGroups(s,prof,rng){
  const p=s.pieces[s.seat],goals=positions(s,p),groups=[];
  for(const m of slides(s)){
   let g=groups.find(g=>g.side===m.side&&g.index===m.index);
   if(!g){g={side:m.side,index:m.index,ms:[]};groups.push(g)}g.ms.push(m);
  }
  const distance=g=>{const row=g.side==='left'||g.side==='right',coord=o=>row?o.y:o.x;
   return Math.min(Math.abs(coord(p)-g.index),...goals.map(o=>Math.abs(coord(o)-g.index)))};
  const ranked=groups.map(g=>({g,priority:rng.int(100)+(prof.skill+2)*3/(1+distance(g))})).sort((a,b)=>b.priority-a.priority);
  return ranked.slice(0,prof.directions).flatMap(({g})=>rng.shuffle(g.ms).slice(0,prof.rotations));
 }
 function choose(s,traits={},rng){
  if(s.winner!==null)return {move:null,reason:'종료'};
  if(traits.random){const legal=moves(s);return {move:legal[rng.int(legal.length)],reason:'random'};}
  const prof=aiProfile(traits),p=s.pieces[s.seat];
  if(s.phase==='walk'){
   const visible=perceive(s.board,p,prof.depth),goals=positions(s,p);
   const err=rng.int(100)<prof.mistake;
   const ranked=visible.map(q=>({q,score:observedValue(goals,q,prof)+(rng.int(100)/100)*(err?18:2)})).sort((a,b)=>b.score-a.score);
   const pool=err?ranked.slice(0,Math.min(ranked.length,Math.max(2,Math.ceil(ranked.length*.65)))):ranked.slice(0,1);
   const pick=pool[rng.int(pool.length)].q;
   return {move:{type:'walk',x:pick.x,y:pick.y},reason:err?'눈앞의 길을 따라 이동':'보이는 통로에서 목표 탐색',search:{examined:visible.length,depth:prof.depth,mistake:err}};
  }
  const candidates=candidateGroups(s,prof,rng),err=rng.int(100)<prof.mistake,ranked=[];
  const currentGoals=positions(s,p),initial=observedValue(currentGoals,{...p,d:0},prof);
  for(const m of candidates){
   const q=plan(s,m),after=q.pieces[s.seat],goals=positions({...s,board:q.board},after);
   const seen=perceive(q.board,after,prof.depth);
   const best=Math.max(...seen.map(v=>observedValue(goals,v,prof)));
   // Only visible opponent positions/mobility, never their private goal cards.
   let obstruction=0;
   if(prof.aggression>=7&&prof.skill>=6){for(const rival of q.pieces){if(rival.id!==p.id){obstruction+=Math.min(3,Math.abs(rival.x-s.pieces[rival.id].x)+Math.abs(rival.y-s.pieces[rival.id].y))*.12}}}
   const score=best+Math.min(seen.length,12)*.045+obstruction+(rng.int(100)/100)*(err?16:2);
   ranked.push({m,score});
   if(best>=initial+4&&rng.int(100)<prof.early)break;
  }
  ranked.sort((a,b)=>b.score-a.score);
  const pool=err?ranked.slice(0,Math.min(ranked.length,Math.max(2,Math.ceil(ranked.length*.65)))):ranked.slice(0,1);
  const pick=pool[rng.int(pool.length)].m;
  return {move:pick,reason:err?'먼저 눈에 띈 길을 선택':'제한된 후보에서 길을 찾음',search:{examined:ranked.length,budget:prof.directions*prof.rotations,depth:prof.depth,mistake:err}};
 }
// Opponent goal identities never leave the authoritative host; lengths remain public.
function viewFor(s,seat){const v=clone(s);v.pieces=v.pieces.map(p=>p.id===seat?p:{...p,goals:p.goals.map(()=>null),found:p.found.map(()=>null)});return v;}
function remoteMoveOK(s,seat,m){return !!s&&s.winner===null&&s.seat===seat&&!!m&&moves(s).some(x=>match(x,m));}
function result(s){const order=s.pieces.slice().sort((a,b)=>Number(b.id===s.winner)-Number(a.id===s.winner)||b.found.length-a.found.length);return {ranking:order.map((p,i)=>({seat:p.id,rank:i+1,score:p.found.length})),summary:s.winner===null?'진행 중':s.returnHome===false?'목표 보물 획득 완료':'보물을 찾고 출발점으로 귀환'};}
function tileSVG(t){return '<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="5" fill="'+(t.fixed?'#39484a':'#52605e')+'"/><g stroke="#eee1b5" stroke-width="31" stroke-linecap="round">'+[[50,0],[100,50],[50,100],[0,50]].map(([x,y],i)=>t.mask&(1<<i)?'<path d="M50 50 L'+x+' '+y+'"/>':'').join('')+'</g><circle cx="50" cy="50" r="15" fill="#eee1b5"/>'+(t.treasure?'<circle cx="50" cy="50" r="18" fill="#b87628"/><text x="50" y="57" text-anchor="middle" fill="white" font-size="20" font-weight="bold">'+t.treasure+'</text>':'')+'</svg>';}

function mount(container,ctx){
 const self=this,net=ctx.net,host=net?.role==='host',guest=net?.role==='guest',offs=[];
 const remote=seat=>host&&net.isRemote(seat);let waiting=false,lost=!!net?.lost,started=guest||!!ctx.resumeState?.board,lastRev=guest?net.rev:-1;
 let s=guest?clone(net.view):ctx.resumeState?.board?clone(ctx.resumeState):setup({players:ctx.players,options:ctx.options,rng:ctx.rng}),rot=0,dead=false,timer,finished=false,moving=false,animation=null,raf=0,mode='auto';
 const root=document.createElement('section');root.className='g-labyrinth';container.append(root);
 const css=document.createElement('style');css.textContent="\n.g-labyrinth{--lb-ink:#f8eaca;--lb-accent:#e7c46a;--lb-surface:#172e32ed;--lb-line:#907650;box-sizing:border-box;font-family:var(--fk,system-ui);color:var(--lb-ink);background:linear-gradient(#1123269c,#112326bd),var(--lb-art-bg-portrait,none) center/cover,#182d30;border-radius:6px;padding:5px;width:100%;height:var(--lb-height,calc(100dvh - 64px));min-height:0;min-width:0;overflow:hidden;position:relative;isolation:isolate;touch-action:manipulation}\n.g-labyrinth *{box-sizing:border-box}\n.g-labyrinth .lb-panel{display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:52px 24px minmax(0,1fr) 88px 40px var(--lb-journal-h,42px) 40px;gap:4px;height:100%;min-height:0;max-width:100%;width:100%;overflow:hidden}\n.g-labyrinth .lb-opponents{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;min-height:0;position:relative}\n.g-labyrinth .lb-opponents[data-count=\"1\"]{grid-template-columns:minmax(0,1fr)}\n.g-labyrinth .lb-opponents[data-count=\"2\"]{grid-template-columns:repeat(2,minmax(0,1fr))}\n.g-labyrinth .lb-player,.g-labyrinth .lb-self{display:flex;align-items:center;gap:5px;padding:4px;background:var(--lb-surface);border:1px solid var(--lb-line);border-radius:7px;min-width:0;min-height:0;overflow:hidden}\n.g-labyrinth .lb-active{border-color:var(--lb-accent);box-shadow:inset 0 0 0 1px var(--lb-accent)}\n.g-labyrinth .lb-avatar{width:30px;height:30px;border:2px solid var(--lb-seat);border-radius:50%;overflow:hidden;display:grid;place-items:center;flex:0 0 30px;font-weight:bold;color:var(--lb-seat);line-height:1}\n.g-labyrinth .lb-avatar>*{max-width:100%;max-height:100%;margin:0}\n.g-labyrinth .lb-player-copy{display:grid;gap:2px;min-width:0;flex:1;font-size:11px;line-height:1.2}\n.g-labyrinth .lb-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.g-labyrinth .lb-player-copy strong{font:600 12px var(--fd,system-ui);color:var(--lb-accent)}\n.g-labyrinth .lb-card-back{flex:0 0 15px;height:22px;background:var(--lb-art-card-back,none) center/contain no-repeat}\n.g-labyrinth .lb-status{display:flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap;overflow:hidden;font-size:12px;line-height:1.2;background:#193332d9;color:var(--lb-accent);border-radius:4px}\n.g-labyrinth .lb-stage{min-width:0;min-height:0;display:grid;place-items:center;position:relative;overflow:hidden;background:#12232255;border-radius:5px}\n.g-labyrinth .lb-board{--lb-gutter:25px;--lb-gap:1px;display:grid;grid-template-columns:var(--lb-gutter) repeat(7,minmax(0,1fr)) var(--lb-gutter);grid-template-rows:var(--lb-gutter) repeat(7,minmax(0,1fr)) var(--lb-gutter);gap:var(--lb-gap);width:var(--lb-board-size,100%);height:var(--lb-board-size,100%);max-width:100%;max-height:100%;margin:auto;position:relative;isolation:isolate}\n.g-labyrinth .lb-board:before{content:\"\";position:absolute;inset:0;background:var(--lb-art-board-frame,none) center/100% 100% no-repeat;pointer-events:none;z-index:-1}\n.g-labyrinth button{font:inherit;color:inherit;background:#34494a;border:1px solid #7b8b83;border-radius:5px;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}\n.g-labyrinth button:disabled{cursor:default}\n.g-labyrinth .lb-cell{position:relative;min-width:0;min-height:0;padding:0;line-height:0;border:0;border-radius:1px;overflow:hidden;opacity:1;background:#52605e}\n.g-labyrinth .lb-cell svg,.g-labyrinth .lb-tile{display:block;width:100%;height:100%}\n.g-labyrinth .lb-tile{position:relative;overflow:hidden}\n.g-labyrinth .lb-tile-art{position:absolute;inset:0;background:var(--lb-img,none) center/100% 100% no-repeat;transform:rotate(var(--lb-angle,0deg));pointer-events:none}\n.g-labyrinth .lb-treasure{position:absolute;left:23%;top:23%;width:54%;height:54%;display:grid;place-items:center;background:var(--lb-img,none) center/contain no-repeat;filter:drop-shadow(0 1px 2px #211508c9);pointer-events:none}\n.g-labyrinth .lb-treasure.lb-fallback{border:1px solid #f2d59a;border-radius:50%;background:#b87628;color:white;font:bold clamp(8px,2.4vw,20px) var(--fd,system-ui);line-height:1}\n.g-labyrinth .lb-cell.lb-reach{z-index:1;isolation:isolate}\n.g-labyrinth .lb-cell>.lb-reach-mark{display:block;position:absolute;inset:0;z-index:1;pointer-events:none;background:rgba(61,240,110,.23);box-shadow:inset 0 0 0 3px #57ff83,inset 0 0 0 5px rgba(15,70,31,.75);border-radius:2px}\n.g-labyrinth .lb-cell.lb-goal>.lb-reach-mark{box-shadow:inset 0 0 0 5px #57ff83,inset 0 0 0 7px rgba(15,70,31,.75)}\n.g-labyrinth .lb-cell.lb-goal:after{content:\"\";position:absolute;inset:1px;border:2px solid #ffcb65;border-radius:2px;pointer-events:none;z-index:2}\n.g-labyrinth .lb-cell.lb-preview{box-shadow:inset 0 0 0 2px #f4ce7b;filter:brightness(1.15)}\n.g-labyrinth .lb-pawn{position:absolute;width:42%;height:42%;border:1px solid white;border-radius:50%;box-shadow:0 1px 4px #000;pointer-events:none;z-index:3}\n.g-labyrinth .lb-pawn.lb-art{border:0;border-radius:0;box-shadow:none;background:var(--lb-img,none) center/contain no-repeat;filter:drop-shadow(0 1px 1px #000)}\n.g-labyrinth .lb-home{position:absolute;bottom:1%;right:2%;width:27%;height:27%;border:1px solid var(--lb-seat);border-radius:50%;background:var(--lb-img,none) center/contain no-repeat,var(--lb-seat);display:grid;place-items:center;color:#182d30;font-size:clamp(7px,2.2vw,13px);line-height:1;pointer-events:none;z-index:2}\n.g-labyrinth .lb-arrow{padding:0;min-width:0;min-height:0;font-size:clamp(12px,4vw,19px);line-height:1;font-weight:bold;background:#334c48;color:var(--lb-accent);border-color:#6c7c70;position:relative;z-index:4}\n.g-labyrinth .lb-arrow:disabled{opacity:.22}\n.g-labyrinth .lb-arrow.lb-ban{opacity:.6;color:#ff9494;border-style:dashed}\n.g-labyrinth .lb-arrow .lb-arrow-art{position:absolute;inset:1px;background:var(--lb-img,none) center/contain no-repeat;transform:rotate(var(--lb-angle,0deg));pointer-events:none}\n.g-labyrinth .lb-arrow:not(:disabled):after{content:\"\";position:absolute;inset:0;pointer-events:auto}\n.g-labyrinth .lb-arrow[data-side=\"top\"]:not(:disabled):after{bottom:calc(-1 * max(0px,44px - var(--lb-gutter)))}\n.g-labyrinth .lb-arrow[data-side=\"bottom\"]:not(:disabled):after{top:calc(-1 * max(0px,44px - var(--lb-gutter)))}\n.g-labyrinth .lb-arrow[data-side=\"left\"]:not(:disabled):after{right:calc(-1 * max(0px,44px - var(--lb-gutter)))}\n.g-labyrinth .lb-arrow[data-side=\"right\"]:not(:disabled):after{left:calc(-1 * max(0px,44px - var(--lb-gutter)))}\n.g-labyrinth .lb-dock{display:grid;grid-template-columns:1fr 1fr;gap:5px;min-height:0}\n.g-labyrinth .lb-dock-card{min-width:0;min-height:0;border:1px solid var(--lb-line);border-radius:7px;background:var(--lb-surface);padding:3px;display:grid;grid-template-rows:15px minmax(0,1fr);gap:2px}\n.g-labyrinth .lb-dock-label{color:#d2d9c7;text-align:center;font-size:11px;line-height:15px;white-space:nowrap}\n.g-labyrinth .lb-goal-body,.g-labyrinth .lb-spare-body{display:flex;align-items:center;justify-content:center;gap:5px;min-width:0;min-height:0;overflow:hidden}\n.g-labyrinth .lb-goal-token{width:40px;height:40px;flex:0 0 auto;display:grid;place-items:center;border-radius:50%;background:#b87628;color:white;border:2px solid #f0cd85;font:700 21px var(--fd,system-ui)}\n.g-labyrinth .lb-goal-token.lb-art{width:42px;height:59px;border:0;border-radius:0;background:var(--lb-art-card-frame,none) center/100% 100% no-repeat,#c2ab78;position:relative}\n.g-labyrinth .lb-goal-token.lb-art span{width:73%;height:64%;background:var(--lb-img,none) center/contain no-repeat;align-self:start;margin-top:19%}\n.g-labyrinth .lb-goal-text{min-width:0;font-size:11px;line-height:1.25;overflow-wrap:anywhere}\n.g-labyrinth .lb-goal-many{display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:3px;max-height:100%;overflow:hidden}\n.g-labyrinth .lb-goal-many span{display:grid;place-items:center;width:21px;height:21px;border-radius:50%;background:var(--lb-img,none) center/contain no-repeat,#b87628;font-size:11px;font-weight:bold}\n.g-labyrinth .lb-spare{width:57px;height:57px;max-height:100%;max-width:45%;padding:3px;display:grid;place-items:center;background:var(--lb-art-spare-slot,none) center/100% 100% no-repeat}\n.g-labyrinth .lb-spare .lb-tile{aspect-ratio:1}\n.g-labyrinth .lb-rotate{min-height:44px;min-width:44px;max-width:100%;padding:0 4px;display:flex;align-items:center;justify-content:center;gap:2px;font-size:11px;font-weight:bold;white-space:nowrap}\n.g-labyrinth .lb-rotate:disabled{opacity:.4}\n.g-labyrinth .lb-rotate-art{width:22px;height:22px;display:block;background:var(--lb-art-symbol-rotate,none) center/contain no-repeat}\n.g-labyrinth .lb-self-copy{min-width:0;flex:1;display:grid;gap:3px;font-size:11px;line-height:1}\n.g-labyrinth .lb-progress{display:flex;gap:3px;align-items:center;min-width:0}\n.g-labyrinth .lb-progress i{display:block;flex:1 1 0;max-width:16px;height:7px;border-radius:2px;background:#52605e}\n.g-labyrinth .lb-progress i.lb-found{background:var(--lb-accent)}\n.g-labyrinth .lb-self strong{font:700 17px var(--fd,system-ui);color:var(--lb-accent);white-space:nowrap}\n.g-labyrinth .lb-journal{overflow:hidden;min-height:0;border:1px solid var(--lb-line);background:var(--lb-surface);border-radius:7px;padding:4px 7px;display:flex;flex-direction:column;gap:2px;font-size:11px;line-height:14px}\n.g-labyrinth .lb-journal b{color:var(--lb-accent);display:flex;justify-content:space-between}\n.g-labyrinth .lb-journal .lb-hint{color:#b7c9c0}\n.g-labyrinth .lb-journal .lb-log{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-shrink:0}\n.g-labyrinth .lb-tools{display:flex;align-items:stretch;gap:4px;min-height:0}\n.g-labyrinth .lb-tools button{min-width:0;flex:1;font-size:11px;padding:0 3px}\n.g-labyrinth .lb-fx-layer{position:absolute;inset:0;pointer-events:none;z-index:7;overflow:hidden}\n.g-labyrinth .lb-motion-token{position:absolute;transform:translate(-50%,-50%);border-radius:50%;background:var(--lb-img,none) center/contain no-repeat,var(--lb-seat);border:1px solid white}\n.g-labyrinth .lb-motion-token.lb-art{background:var(--lb-img,none) center/contain no-repeat;border:0;border-radius:0;filter:drop-shadow(0 1px 2px #000)}\n.g-labyrinth .lb-exit{position:absolute;pointer-events:none;z-index:1}\n.g-labyrinth .lb-path{position:absolute;inset:0;width:100%;height:100%;overflow:visible}\n.g-labyrinth .lb-toast{position:absolute;top:12%;left:50%;transform:translateX(-50%);width:max-content;max-width:95%;padding:6px 10px;background:#183630ed;border:1px solid #e7c46a;border-radius:8px;color:#f9df9b;text-align:center;font-size:13px;font-weight:bold}\n.g-labyrinth .lb-toast img{width:30px;height:30px;object-fit:contain;vertical-align:middle;margin-right:5px}\n.g-labyrinth[data-compact=\"1\"] .lb-panel{grid-template-rows:46px 22px minmax(0,1fr) 78px 36px var(--lb-journal-h,36px) 36px;gap:3px}\n.g-labyrinth[data-compact=\"1\"] .lb-avatar{width:26px;height:26px;flex-basis:26px}\n.g-labyrinth[data-compact=\"1\"] .lb-spare{width:46px;height:46px}\n.g-labyrinth[data-compact=\"1\"] .lb-goal-token.lb-art{height:48px;width:35px}\n.g-labyrinth[data-wide=\"1\"]{background:linear-gradient(#1123269c,#112326bd),var(--lb-art-bg-landscape,none) center/cover,#182d30}\n.g-labyrinth[data-wide=\"1\"] .lb-panel{grid-template-columns:minmax(0,var(--lb-boardcol,58%)) minmax(0,1fr);grid-template-rows:46px 23px 85px 39px minmax(0,1fr) 40px;gap:4px}\n.g-labyrinth[data-wide=\"1\"] .lb-stage{grid-column:1;grid-row:1/-1}\n.g-labyrinth[data-wide=\"1\"] .lb-opponents{grid-area:1/2}\n.g-labyrinth[data-wide=\"1\"] .lb-status{grid-area:2/2}\n.g-labyrinth[data-wide=\"1\"] .lb-dock{grid-area:3/2}\n.g-labyrinth[data-wide=\"1\"] .lb-self{grid-area:4/2}\n.g-labyrinth[data-wide=\"1\"] .lb-journal{grid-area:5/2}\n.g-labyrinth[data-wide=\"1\"] .lb-tools{grid-area:6/2}\n.g-labyrinth[data-wide=\"1\"] .lb-player{gap:3px;padding:3px}\n.g-labyrinth[data-wide=\"1\"] .lb-avatar{width:25px;height:25px;flex-basis:25px}\n@media (max-height:350px) and (orientation:landscape){.g-labyrinth[data-wide=\"1\"] .lb-panel{grid-template-rows:39px 20px 72px 32px minmax(0,1fr) 32px;gap:3px}}\n\n.g-labyrinth .lb-pawn,.g-labyrinth .lb-motion-token{box-sizing:border-box;border:2px solid var(--lb-seat);border-radius:50%;background:#17252b;box-shadow:0 0 0 1px #fff,0 1px 4px #000;overflow:visible;isolation:isolate;z-index:5}\n.g-labyrinth .lb-pawn.lb-art,.g-labyrinth .lb-motion-token.lb-art{border:2px solid var(--lb-seat);border-radius:50%;background:#17252b;box-shadow:0 0 0 1px #fff,0 1px 4px #000;filter:none}\n.g-labyrinth .lb-pawn-figure{position:absolute;inset:0;border-radius:50%;background:var(--lb-img,none) center/contain no-repeat;pointer-events:none}\n.g-labyrinth .lb-pawn-number,.g-labyrinth .lb-seat-key{display:grid;place-items:center;background:var(--lb-seat);color:#142026;border:1px solid #fff;border-radius:50%;font:900 10px/1 system-ui,sans-serif;flex-shrink:0}\n.g-labyrinth .lb-pawn-number{position:absolute;right:-2px;bottom:-2px;min-width:12px;height:12px;padding:0 2px;box-shadow:0 1px 2px #000;z-index:2}\n.g-labyrinth .lb-pawn.lb-small .lb-pawn-number{min-width:10px;height:10px;font-size:8px}\n.g-labyrinth .lb-pawn.lb-small{border-width:1.5px}\n.g-labyrinth .lb-pawn.lb-me,.g-labyrinth .lb-motion-token.lb-me{box-shadow:0 0 0 1px #fff,0 0 4px 2px var(--lb-seat),0 1px 4px #000}\n.g-labyrinth .lb-pawn:not(.lb-art) .lb-pawn-number,.g-labyrinth .lb-motion-token:not(.lb-art) .lb-pawn-number{inset:0;height:auto;border:0;font-size:clamp(9px,2.5vw,18px);box-shadow:none}\n.g-labyrinth .lb-cell.lb-occupied .lb-treasure{left:57%;top:2%;width:41%;height:41%;z-index:2;filter:drop-shadow(0 0 2px #000)}\n.g-labyrinth .lb-cell.lb-crowded .lb-treasure{left:34%;top:34%;width:32%;height:32%;z-index:6;background-color:#162428c9;border-radius:5px;outline:1px solid #e7c46a}\n.g-labyrinth .lb-seat-key{width:15px;height:15px;font-size:10px;margin-right:1px}\n.g-labyrinth .lb-name{display:flex;align-items:center;gap:2px}\n.g-labyrinth .lb-name-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.g-labyrinth .lb-cell.lb-occupied .lb-home{width:23%;height:23%;bottom:1%;right:1%}\n";css.textContent+="\n.g-labyrinth .lb-player{position:relative}.g-labyrinth .lb-speech{position:absolute;left:2px;right:2px;top:100%;z-index:25;max-height:3.2em;overflow:hidden;pointer-events:none;background:#f8edce;color:#30281c;border-radius:5px;padding:3px 5px;font-size:11px;line-height:1.35;box-shadow:0 2px 6px #0005}\n";root.append(css);
 const panel=document.createElement('div');panel.className='lb-panel';root.append(panel);
 const speechLines=new Map();
 function paintSpeech(seat,text){if(dead)return;const target=panel.querySelector('[data-lb-speech-seat="'+seat+'"]');if(!target)return;target.querySelector('.lb-speech')?.remove();if(text){const b=document.createElement('span');b.className='lb-speech';b.dataset.uiRole='bubble-speech';b.textContent=text;target.append(b);}}
 const speechDisplay=ctx.dialogue?.createDisplay?.({onChange:(seat,line)=>{if(line)speechLines.set(seat,line);else speechLines.delete(seat);paintSpeech(seat,line);},readMs:ctx.readMs});
 function speak(seat,key,eventId){if(guest||seat===local()||ctx.players[seat]?.human||ctx.players[seat]?.remote||remote(seat))return;const line=ctx.dialogue?.say?ctx.dialogue.say(seat,key,{eventId,fallback:key}):ctx.say?.(seat,key);if(typeof line==='string'&&line){speechDisplay?.show(seat,line);if(host)net.note('say',{seat,t:line});}}
 if(guest)offs.push(net.on('note',(type,d)=>{if(type==='say'&&Number.isInteger(d?.seat)&&ctx.players[d.seat]&&!ctx.players[d.seat].human&&!ctx.players[d.seat].remote&&typeof d.t==='string')speechDisplay?.show(d.seat,d.t.slice(0,80));}));
 
 const layer=document.createElement('div');layer.className='lb-fx-layer';layer.setAttribute('aria-live','polite');root.append(layer);
 const fx=ctx.fx?.scope?.(root)??ctx.fx;const fxTimers=new Set();
 const later=(fn,ms)=>{const id=setTimeout(()=>{fxTimers.delete(id);if(!dead)fn()},ms);fxTimers.add(id);return id};
 const scene=(id,opts={})=>{try{return Promise.resolve(fx?.play?.(id,opts)).catch(()=>false)}catch{return Promise.resolve(false)}};
 const sfx=id=>{try{fx?.sfx?.(id)}catch{}};
 const treasureNames=['황금 왕관','황금 열쇠','보물 상자','에메랄드','마법서','황금 반지','은빛 검','황금 성배','마법 지팡이','수정 구슬','보물 지도','마법 램프','작은 용','박쥐','유령','거미','부엉이','도마뱀','풍뎅이','마법 버섯','해골','보석 목걸이','마법 물약','고대 두루마리'];
 const tid=n=>'treasure-'+String(n).padStart(2,'0');
 const pawnIds=['pawn-red','pawn-blue','pawn-yellow','pawn-green'];
 const ids=['tile-straight','tile-corner','tile-junction',...treasureNames.map((_,i)=>tid(i+1)),...pawnIds,'home-marker','symbol-insert','symbol-rotate','symbol-blocked','symbol-complete','card-frame','card-back','board-frame','spare-slot','bg-portrait','bg-landscape'];
 const art={};for(const id of ids){try{const a=(ctx.artAt?.(id)??ctx.art?.(id)??[])[0];if(typeof a==='string'&&/^data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+$/i.test(a)){art[id]=a;root.style.setProperty('--lb-art-'+id,'url("'+a+'")')}}catch{}}
 const avar=id=>'--lb-img:var(--lb-art-'+id+')';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const human=()=>!waiting&&!lost&&!moving&&!!ctx.players[s.seat]?.human;
 const local=()=>guest?net.seat:ctx.players[s.seat]?.human?s.seat:Math.max(0,ctx.players.findIndex(p=>p.human));
 const name=i=>ctx.players[i]?.name||(ctx.players[i]?.human?'나':(i+1)+'번 AI');
 const ko={top:'위',bottom:'아래',left:'왼쪽',right:'오른쪽'};
 const log=[];
 function addLog(t){log.unshift(t);if(log.length>12)log.pop()}
 function tile(t){
  const count=[1,2,4,8].filter(b=>t.mask&b).length;
  const id=count===3?'tile-junction':t.mask===5||t.mask===10?'tile-straight':'tile-corner';
  // Packaged PNG base orientations: N/S=5, N/E=3, N/E/W=11.
  const origin=id==='tile-junction'?11:id==='tile-straight'?5:3;
  let turns=0;while(turns<4&&BoardSlide.rotateMask(origin,turns)!==t.mask)turns++;
  const n=t.treasure,icon=n?tid(n):null;
  return '<span class="lb-tile">'+(art[id]&&turns<4?'<span class="lb-tile-art" style="'+avar(id)+';--lb-angle:'+turns*90+'deg"></span>':tileSVG({...t,treasure:null}))+(icon?'<span class="lb-treasure '+(art[icon]?'':'lb-fallback')+'" style="'+(art[icon]?avar(icon):'')+'" title="'+esc(treasureNames[n-1]||n)+'">'+(art[icon]?'':n)+'</span>':'')+'</span>';
 }
 function pawn(q,count,index,hasTreasure){
 const id=pawnIds[q.id],single=count===1,me=q.id===local(),size=single?(hasTreasure?60:72):43;
 const pos=single?(hasTreasure?[3,36]:[14,14]):[[3,3],[54,3],[3,54],[54,54]][index];
 return '<span data-seat="'+q.id+'" title="'+esc(name(q.id))+'" class="lb-pawn '+(art[id]?'lb-art ':'')+(single?'':'lb-small ')+(me?'lb-me':'')+'" style="--lb-seat:'+colors[q.id]+';left:'+pos[0]+'%;top:'+pos[1]+'%;width:'+size+'%;height:'+size+'%;'+(art[id]?avar(id):'')+'">'+(art[id]?'<span class="lb-pawn-figure"></span>':'')+'<span class="lb-pawn-number">'+(q.id+1)+'</span></span>'
}
 function fitBoard(){
  const stage=panel.querySelector('.lb-stage'),board=panel.querySelector('.lb-board');if(!stage||!board)return;
  const size=Math.max(0,Math.floor(Math.min(stage.clientWidth,stage.clientHeight)));
  board.style.setProperty('--lb-board-size',size+'px');board.style.setProperty('--lb-gutter',Math.max(18,Math.min(30,Math.round(size*.064)))+'px');
 }
 function layout(){
  if(dead)return;const rect=root.getBoundingClientRect(),v=window.visualViewport,viewportBottom=v?v.offsetTop+v.height:window.innerHeight;
  let bottom=0;for(let p=root.parentElement;p&&p!==document.documentElement;p=p.parentElement){const cs=getComputedStyle(p);bottom+=(parseFloat(cs.paddingBottom)||0)+(parseFloat(cs.borderBottomWidth)||0)}
  const height=Math.max(0,Math.floor(viewportBottom-Math.max(0,rect.top)-bottom-2));
  root.style.setProperty('--lb-height',height+'px');
  const w=root.clientWidth,wide=mode==='wide'||mode==='auto'&&w>=550&&w>height*1.13;
  root.dataset.compact=height<570?'1':'0';root.dataset.wide=wide?'1':'0';
  root.style.setProperty('--lb-boardcol',Math.max(160,Math.min(height-10,w-205))+'px');
  root.style.setProperty('--lb-journal-h',Math.max(36,height-w-(height<570?239:262))+'px');fitBoard();
 }
 function requestLayout(){if(dead||raf)return;raf=window.requestAnimationFrame(()=>{raf=0;layout()})}
 function avatar(i){return '<span class="lb-avatar" data-avatar="'+i+'" style="--lb-seat:'+colors[i]+'">'+(i+1)+'</span>'}
 function seatKey(i){return '<span class="lb-seat-key" style="--lb-seat:'+colors[i]+'">'+(i+1)+'</span>'}
 function player(q){return '<div data-lb-speech-seat="'+q.id+'" class="lb-player '+(s.seat===q.id?'lb-active':'')+'">'+avatar(q.id)+'<div class="lb-player-copy"><span class="lb-name">'+seatKey(q.id)+'<span class="lb-name-text">'+esc(name(q.id))+'</span></span><strong>'+q.found.length+' / '+((s.pieces[0].goals.length+s.pieces[0].found.length))+'</strong></div>'+(art['card-back']?'<span class="lb-card-back" aria-hidden="true"></span>':'')+'</div>'}
 function goalView(p){
  if(!p.goals.length)return (art['home-marker']?'<span class="lb-goal-token lb-art"><span style="'+avar('home-marker')+'"></span></span>':'<span class="lb-goal-token">⌂</span>')+'<span class="lb-goal-text">출발점으로<br>돌아가기</span>';
  if(s.junior)return '<div class="lb-goal-many">'+p.goals.map(n=>'<span style="'+(art[tid(n)]?avar(tid(n)):'')+'">'+(art[tid(n)]?'':n)+'</span>').join('')+'</div>';
  const n=p.goals[0],id=tid(n);
  return (art[id]?'<span class="lb-goal-token lb-art"><span style="'+avar(id)+'"></span></span>':'<span class="lb-goal-token">'+n+'</span>')+'<span class="lb-goal-text">'+esc(treasureNames[n-1]||('보물 '+n+'번'))+'<br>남은 '+p.goals.length+'개</span>';
 }
 let standingTurn=null;function render(){
  const turn=s.winner!==null?null:s.seat;if(turn!==standingTurn){if(standingTurn!==null)ctx.standingAvatars?.set(standingTurn,0);standingTurn=turn;if(turn!==null)ctx.standingAvatars?.set(turn,2);}
  const me=local(),p=s.pieces[me],legal=moves(s),can=human()&&s.winner===null,total=(s.pieces[0].goals.length+s.pieces[0].found.length);
  const message=s.winner!==null?'게임 종료':!can?esc(name(s.seat))+' · '+(s.phase==='slide'?'미로 밀기':'말 이동'):s.phase==='slide'?'삽입 타일을 화살표로 끌거나 누르세요':'내 말을 초록색 칸으로 끌거나 누르세요';
  let html='<div class="lb-opponents" data-count="'+(s.pieces.length-1)+'">'+s.pieces.filter(q=>q.id!==me).map(player).join('')+'</div><div class="lb-status"><strong>턴 '+(s.turn+1)+'</strong><span>· '+message+'</span></div><div class="lb-stage"><div class="lb-board" aria-label="7×7 미로">';
  for(let y=-1;y<=7;y++)for(let x=-1;x<=7;x++){
   if(x>=0&&x<7&&y>=0&&y<7){
    const t=s.board[y][x],reach=can&&s.phase==='walk'&&legal.some(m=>m.x===x&&m.y===y),goal=!!t.treasure&&(s.junior?p.goals.includes(t.treasure):p.goals[0]===t.treasure)||!p.goals.length&&same({x,y},HOME[me]),home=HOME.findIndex((h,i)=>i<s.pieces.length&&same(h,{x,y})),ps=s.pieces.filter(q=>q.x===x&&q.y===y);
    html+='<button class="lb-cell '+(reach?'lb-reach ':'')+(goal?'lb-goal ':'')+(ps.length>1?'lb-crowded ':ps.length===1?'lb-occupied ':'')+'" data-x="'+x+'" data-y="'+y+'" aria-label="'+(x+1)+'열 '+(y+1)+'행 '+(t.treasure?esc(treasureNames[t.treasure-1]):'')+'" '+(!reach?'disabled':'')+'>'+tile(t)+(reach?'<span class="lb-reach-mark" aria-hidden="true"></span>':'')+(home>=0?'<span class="lb-home" style="--lb-seat:'+colors[home]+';'+(art['home-marker']?avar('home-marker'):'')+'">'+(art['home-marker']?'':'⌂')+'</span>':'')+ps.map((q,i)=>pawn(q,ps.length,i,!!t.treasure)).join('')+'</button>';continue;
   }
   const side=y===-1?'top':y===7?'bottom':x===-1?'left':'right',index=side==='top'||side==='bottom'?x:y;
   if(![1,3,5].includes(index)){html+='<span></span>';continue}
   const banned=key({side,index})===s.ban,ok=can&&s.phase==='slide'&&!banned,id=banned?'symbol-blocked':'symbol-insert',angle={top:0,bottom:180,left:-90,right:90}[side];
   html+='<button class="lb-arrow '+(banned?'lb-ban':'')+'" data-side="'+side+'" data-index="'+index+'" aria-label="'+ko[side]+' '+(index+1)+'번 삽입'+(banned?' 금지':'')+'" '+(!ok?'disabled':'')+'>'+(art[id]?'<span class="lb-arrow-art" style="'+avar(id)+';--lb-angle:'+(banned?0:angle)+'deg"></span>':banned?'×':{top:'▼',bottom:'▲',left:'▶',right:'◀'}[side])+'</button>';
  }
  html+='</div></div><div class="lb-dock"><div class="lb-dock-card"><div class="lb-dock-label">내 목표 보물</div><div class="lb-goal-body">'+goalView(p)+'</div></div><div class="lb-dock-card"><div class="lb-dock-label">삽입 타일</div><div class="lb-spare-body"><div class="lb-spare">'+tile({...s.spare,mask:BoardSlide.rotateMask(s.spare.mask,rot)})+'</div><button class="lb-rotate" data-rotate="1" '+(!can||s.phase!=='slide'?'disabled':'')+'>'+(art['symbol-rotate']?'<span class="lb-rotate-art"></span>':'↻ ')+'회전</button></div></div></div><div class="lb-self '+(s.seat===me?'lb-active':'')+'">'+avatar(me)+'<div class="lb-self-copy"><span class="lb-name">'+seatKey(me)+'<span class="lb-name-text">나 · '+esc(name(me))+' · 보물 수집</span></span><div class="lb-progress">'+Array.from({length:total},(_,i)=>'<i class="'+(i<p.found.length?'lb-found':'')+'"></i>').join('')+'</div></div><strong>'+p.found.length+'/'+total+'</strong></div><div class="lb-journal"><b><span>탐험 기록</span><span>'+(s.phase==='slide'?'01 밀기':'02 이동')+'</span></b><div class="lb-hint">'+(can?s.phase==='slide'?'금색 목표를 향해 통로를 바꾸세요.':'연결된 '+legal.length+'칸 중 선택. 제자리에 머물 수도 있어요.':'상대의 이동을 살펴보세요.')+'</div>'+log.map(v=>'<div class="lb-log">'+esc(v)+'</div>').join('')+'</div><div class="lb-tools"><button data-mode="1">화면 · '+({auto:'자동',wide:'가로',portrait:'세로'}[mode])+'</button><button data-help="1">조작 도움말</button></div>';
  panel.innerHTML=html;
  for(const [seat,line] of speechLines)paintSpeech(seat,line);
  if(typeof ctx.avatar==='function')for(const slot of panel.querySelectorAll('[data-avatar]')){const a=ctx.avatar(Number(slot.dataset.avatar),28);if(a?.nodeType)slot.replaceChildren(a)}
  layout();
 }
 function cell(x,y){return panel.querySelector('[data-x="'+x+'"][data-y="'+y+'"]')}
 function pos(x,y){const a=cell(x,y)?.getBoundingClientRect(),b=root.getBoundingClientRect();return a?{x:a.left-b.left,y:a.top-b.top,cx:a.left-b.left+a.width/2,cy:a.top-b.top+a.height/2,w:a.width,h:a.height}:null}
 function route(board,from,to){
  const dirs=[[0,-1],[1,0],[0,1],[-1,0]],k=p=>p.x+','+p.y,q=[{x:from.x,y:from.y}],seen=new Map([[k(from),null]]);
  for(let i=0;i<q.length;i++){let p=q[i];if(same(p,to)){const out=[];let z=k(p);while(z!==null){const [x,y]=z.split(',').map(Number);out.unshift({x,y});z=seen.get(z)}return out}
   for(let d=0;d<4;d++){const x=p.x+dirs[d][0],y=p.y+dirs[d][1],z=x+','+y;if(x<0||x>6||y<0||y>6||seen.has(z)||!(board[p.y][p.x].mask&(1<<d))||!(board[y][x].mask&(1<<((d+2)%4))))continue;seen.set(z,k(p));q.push({x,y})}}
  return [from];
 }
 function toast(text,complete=false){const el=document.createElement('div');el.className='lb-toast';if(complete&&art['symbol-complete']){const img=document.createElement('img');img.src=art['symbol-complete'];el.append(img)}el.append(document.createTextNode(text));layer.append(el);later(()=>el.remove(),850)}
 function schedule(){
  clearTimeout(timer);if(dead||finished||moving||!started)return;
  if(s.winner!==null){const res=guest?net.result:result(s);if(!res)return;finished=true;ctx.standingAvatars?.finish(res);const won=!!ctx.players[s.winner]?.human;scene(won?'win':'lose',{el:panel.querySelector('.lb-self'),text:name(s.winner)+' 승리'}).then(()=>{if(!dead)ctx.finish?.(res)});return}
  if(!guest&&!human()&&!remote(s.seat)){const seat=s.seat,phase=s.phase,turn=s.turn;timer=setTimeout(()=>{if(!dead&&!moving&&!remote(seat)&&s.seat===seat&&s.phase===phase&&s.turn===turn){const pick=(self?.botChoose??choose)(s,ctx.players[s.seat]?.traits,ctx.rng,{seat:s.seat,rivalSeats:s.pieces.filter(p=>p.id!==s.seat).map(p=>p.id),allySeats:[]});if(pick?.move)step(pick.move)}},400)}
 }
 function step(m,fromRemote=false){
  if(dead||finished||moving||!started)return false;
  if(guest){if(!human()||!remoteMoveOK(s,net.seat,m))return false;waiting=net.move(m);render();return waiting}
  if(host&&remote(s.seat)&&!fromRemote)return false;
  if(!remoteMoveOK(s,s.seat,m))return false;
  const seat=s.seat,before=s.pieces[seat],found=before.found.length,mine=human(),slide=m.type==='slide',motion=slide?plan(s,m):null,path=slide?null:route(s.board,before,m);
  if(slide)addLog(name(seat)+' · '+ko[m.side]+' '+(m.index+1)+'번째 줄 밀기');
  apply(s,m);
  const gained=s.pieces[seat].found.length>found;
  if(!slide)addLog(name(seat)+' · '+(path.length-1)+'칸 이동'+(gained?' · 보물 획득!':''));
  rot=0;if(!net)ctx.autosave?.(s);moving=true;render();
  const done=()=>{if(dead)return;moving=false;animation=null;if(host)net.publish(s);render();if(!slide&&!mine&&!fromRemote&&(gained||s.winner===seat))speak(seat,s.winner===seat?'win':'good','lb:'+s.turn+':'+seat+':'+found);schedule()};
  const reduced=fx?.on===false||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if(slide){
   const cells=motion.moves.filter(q=>q.kind!=='exit').map(q=>cell(q.to.x,q.to.y)).filter(Boolean),exit=motion.moves.find(q=>q.kind==='exit'),r=pos(exit.from.x,exit.from.y),ghost=document.createElement('div');
   if(r){ghost.className='lb-exit';ghost.style.cssText='left:'+r.x+'px;top:'+r.y+'px;width:'+r.w+'px;height:'+r.h+'px';ghost.innerHTML=tile(exit.tile);layer.append(ghost)}
   const dx=motion.step.x,dy=motion.step.y;sfx('tile.place');
   animation=BoardSlide.animate({duration:reduced?0:340,draw(t){for(const el of cells){el.style.zIndex='3';el.style.transform='translate('+(-dx*(1-t)*100)+'%,'+(-dy*(1-t)*100)+'%)'}ghost.style.transform='translate('+dx*t*100+'%,'+dy*t*100+'%)';ghost.style.opacity=String(1-t*.65)},done(){for(const el of cells){el.style.transform='';el.style.zIndex=''}ghost.remove();cells.slice(0,7).forEach((el,i)=>scene('cardAction',{el,kind:'mazeShift',direction:Math.atan2(dy,dx),sound:false,power:.75}));done()}});return true;
  }
  const points=path.map(q=>pos(q.x,q.y)).filter(Boolean),dest=cell(m.x,m.y),pEl=panel.querySelector('.lb-pawn[data-seat="'+seat+'"]');
  const token=document.createElement('div'),pid=pawnIds[seat];token.className='lb-motion-token '+(art[pid]?'lb-art ':'')+(seat===local()?'lb-me':'');token.style.cssText='--lb-seat:'+colors[seat]+';'+(art[pid]?avar(pid):'');token.innerHTML=(art[pid]?'<span class="lb-pawn-figure"></span>':'')+'<span class="lb-pawn-number">'+(seat+1)+'</span>';
  const ns='http://www.w3.org/2000/svg',line=document.createElementNS(ns,'svg');line.classList.add('lb-path');const poly=document.createElementNS(ns,'polyline');poly.setAttribute('points',points.map(q=>q.cx+','+q.cy).join(' '));poly.setAttribute('fill','none');poly.setAttribute('stroke',colors[seat]);poly.setAttribute('stroke-width','3');poly.setAttribute('stroke-dasharray','5 4');poly.setAttribute('stroke-linecap','round');line.append(poly);
  function after(){token.remove();line.remove();if(pEl)pEl.style.visibility='';if(dead)return;
   if(gained){ctx.standingAvatars?.set(seat,1);toast(name(seat)+' · 보물 획득!',true);scene('cardAction',{el:dest,kind:'treasureBloom',power:mine?1.4:.9});ctx.numberMotion?.popup?.(dest,1,{art:true})}
   if(s.winner===null){scene('turnStart',{el:panel.querySelector('.lb-active'),text:human()?'내 차례':'',mine:human(),power:1})}
   if(gained&&!reduced)later(done,320);else done();
  }
  if(points.length<2||reduced){after();return true}
  token.style.width=token.style.height=Math.max(14,points[0].w*.70)+'px';layer.append(line,token);if(pEl)pEl.style.visibility='hidden';sfx('ui.tap');
  animation=BoardSlide.animate({duration:Math.min(780,(points.length-1)*105),draw(t){const p=t*(points.length-1),i=Math.floor(p),a=points[i],b=points[Math.min(i+1,points.length-1)],f=p-i;token.style.left=a.cx+(b.cx-a.cx)*f+'px';token.style.top=a.cy+(b.cy-a.cy)*f+'px'},done:after});return true;
 }
 const dragStyle=document.createElement('style');dragStyle.textContent='.g-labyrinth .lb-spare,.g-labyrinth .lb-pawn.lb-me{touch-action:none;cursor:grab}.g-labyrinth .lb-pawn.lb-me{pointer-events:auto}.g-labyrinth .lb-drag-target{outline:3px solid #ffdc7c!important;outline-offset:-3px}';root.append(dragStyle);
 const dragAllowed=()=>!dead&&!finished&&!moving&&human()&&s.winner===null;
 const dragTargets=t=>!dragAllowed()?[]:moves(s).filter(m=>t.kind==='slide'?m.type==='slide'&&BoardSlide.rotateMask(s.spare.mask,m.rotation)===BoardSlide.rotateMask(s.spare.mask,rot):m.type==='walk');
 const sameTarget=(a,m)=>a.type===m.type&&(a.type==='slide'?a.side===m.side&&a.index===m.index:a.x===m.x&&a.y===m.y);
 const dragMaster=BoardDrag.mount(root,{
  selector:'.lb-spare,.lb-pawn.lb-me',enabled:dragAllowed,revision:()=>[s.turn,s.seat,s.phase,s.ban,moving].join(':'),anchor:'center',touchLift:22,controlSelector:'[data-rotate]',
  source:n=>n.matches('.lb-spare')&&s.phase==='slide'?{kind:'slide',label:'삽입 타일'}:n.matches('.lb-pawn.lb-me')&&s.phase==='walk'&&+n.dataset.seat===local()?{kind:'walk',label:'내 말'}:null,
  ghost:t=>{const g=document.createElement('div');g.style.cssText='width:100%;height:100%;display:grid;place-items:center;position:relative';if(t.kind==='slide'){g.innerHTML=tileSVG({...s.spare,mask:BoardSlide.rotateMask(s.spare.mask,rot)});g.firstElementChild.style.cssText='width:100%;height:100%'}else{const p=document.createElement('span');p.style.cssText='display:grid;place-items:center;width:100%;height:100%;border-radius:50%;background:'+colors[local()]+';border:2px solid white;color:white;font-weight:bold';const u=art[pawnIds[local()]];if(u){p.style.backgroundImage='url('+JSON.stringify(u)+')';p.style.backgroundSize='contain';p.style.backgroundRepeat='no-repeat';p.style.backgroundPosition='center'}else p.textContent=String(local()+1);g.append(p)}return g},
  ghostSize:t=>{const z=cell(0,0)?.getBoundingClientRect().width||40;return {width:z*(t.kind==='slide'?1:.7),height:z*(t.kind==='slide'?1:.7)}},
  target:(p,t)=>{const n=BoardDrag.hitDOM(panel,p,t.kind==='slide'?'.lb-arrow':'.lb-cell');if(!n)return null;return t.kind==='slide'?{type:'slide',side:n.dataset.side,index:+n.dataset.index}:{type:'walk',x:+n.dataset.x,y:+n.dataset.y}},
  targets:dragTargets,key:a=>a.type==='slide'?a.side+':'+a.index:a.x+','+a.y,
  validate:(t,a)=>dragTargets(t).some(m=>sameTarget(a,m)),
  preview:(t,a,v)=>{unhover();panel.querySelectorAll('.lb-drag-target').forEach(n=>n.classList.remove('lb-drag-target'));if(!a||!v.ok)return;if(a.type==='slide'){panel.querySelector('[data-side="'+a.side+'"][data-index="'+a.index+'"]')?.classList.add('lb-drag-target');for(const c of panel.querySelectorAll('.lb-cell'))if(+(a.side==='left'||a.side==='right'?c.dataset.y:c.dataset.x)===a.index)c.classList.add('lb-preview')}else cell(a.x,a.y)?.classList.add('lb-drag-target')},
  transform:(t,key)=>{if(t.kind!=='slide'||key!=='r')return false;rot=(rot+1)%4;const n=panel.querySelector('.lb-spare');if(n)n.innerHTML=tile({...s.spare,mask:BoardSlide.rotateMask(s.spare.mask,rot)});return true},
  commit:(t,a)=>{const m=dragTargets(t).find(m=>sameTarget(a,m));if(!m)return false;return step(m)!==false},
  end:()=>{unhover();panel.querySelectorAll('.lb-drag-target').forEach(n=>n.classList.remove('lb-drag-target'))}
 });
 let dragRotateAt=-Infinity;
 root.addEventListener('pointerdown',e=>{if(e.target.closest('[data-rotate]')&&dragMaster.dragging&&e.pointerType==='touch'){e.preventDefault();if(dragMaster.transform('r'))dragRotateAt=performance.now()}});
 function click(e){
  const b=e.target.closest('button');if(!b||b.disabled||finished||moving)return;
  if(b.dataset.mode){mode=({auto:'wide',wide:'portrait',portrait:'auto'})[mode];render();return}
  if(b.dataset.help){toast('타일 회전 → 가장자리 화살표 → 초록색 칸 선택');return}
  if(!human())return;
  if(b.dataset.rotate){if(performance.now()-dragRotateAt<400)return;if(dragMaster.dragging){dragMaster.transform('r');return}rot=(rot+1)%4;render();sfx('ui.tap');return}
  if(b.dataset.side){const mask=BoardSlide.rotateMask(s.spare.mask,rot),m=moves(s).find(q=>q.side===b.dataset.side&&q.index===Number(b.dataset.index)&&BoardSlide.rotateMask(s.spare.mask,q.rotation)===mask);if(m)step(m)}
  else if(b.dataset.x!==undefined)step({type:'walk',x:Number(b.dataset.x),y:Number(b.dataset.y)})
 }
 function hover(e){if(dragMaster.dragging)return;const b=e.target.closest('.lb-arrow:not(:disabled)');if(!b||moving)return;for(const el of panel.querySelectorAll('.lb-cell'))if((b.dataset.side==='left'||b.dataset.side==='right'?el.dataset.y:el.dataset.x)===b.dataset.index)el.classList.add('lb-preview')}
 function unhover(){panel.querySelectorAll('.lb-preview').forEach(el=>el.classList.remove('lb-preview'))}
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(requestLayout):null;observer?.observe(container);
 window.addEventListener('resize',requestLayout);window.visualViewport?.addEventListener('resize',requestLayout);document.addEventListener('fullscreenchange',requestLayout);
 panel.addEventListener('click',click);panel.addEventListener('pointerover',hover);panel.addEventListener('pointerout',unhover);
 if(host){offs.push(net.onMove((seat,m)=>remote(seat)&&!moving&&remoteMoveOK(s,seat,m)&&step(m,true)===true),net.on('lost',()=>{if(started&&!dead&&!moving){render();schedule()}}),net.on('restored',()=>{if(started&&!dead&&!moving){render();schedule()}}))}
 if(guest){offs.push(net.on('view',(v,r)=>{if(dead||r<lastRev)return;const prior=lastRev>=0&&r===lastRev+1?clone(s):null;lastRev=r;waiting=false;lost=!!net.lost;dragMaster.cancel();s=clone(v);rot=0;render();if(prior){if(prior.phase==='slide'&&s.phase==='walk'&&prior.turn===s.turn){const changed=[];for(let y=0;y<7;y++)for(let x=0;x<7;x++)if(JSON.stringify(prior.board[y][x])!==JSON.stringify(s.board[y][x]))changed.push({x,y});const dx=changed.length&&changed.every(p=>p.y===changed[0].y),dy=changed.length&&changed.every(p=>p.x===changed[0].x);changed.slice(0,7).forEach(({x,y},i)=>scene('cardAction',{el:cell(x,y),kind:'mazeShift',direction:dy?Math.PI/2:0,power:.75,sound:i===0}));}for(let i=0;i<s.pieces.length;i++){const p=s.pieces[i],b=prior.pieces[i];if(p.found.length>b.found.length)scene('cardAction',{el:cell(p.x,p.y),kind:'treasureBloom',power:i===local()?1.4:.9});}}schedule()}),net.on('reject',()=>{waiting=false;render()}),net.on('lost',()=>{lost=true;waiting=false;dragMaster.cancel();render()}),net.on('end',()=>schedule()),net.on('takeover',()=>render()),net.on('restored',()=>render()))}
 if(guest||ctx.resumeState?.board){if(host)net.publish(s);render();requestLayout();schedule()}else{let count=3,home=false;const menu=document.createElement('div');menu.style.cssText='position:absolute;inset:0;z-index:20;background:#172e32;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;text-align:center';menu.innerHTML='<strong>게임 모드</strong><button data-start="quick">퀵매치 시작</button><div>목표 보물 <select aria-label="목표 보물"><option>3</option><option>5</option>'+(ctx.players.length<=3?'<option>7</option>':'')+'</select>개</div><label><input type="checkbox"> 출발점 귀환</label><button data-start="classic">클래식 시작</button>';root.append(menu);layout();menu.querySelector('select').onchange=e=>count=Number(e.target.value);menu.querySelector('input').onchange=e=>home=e.target.checked;menu.onclick=e=>{const m=e.target.closest('[data-start]')?.dataset.start;if(!m)return;const options={...ctx.options,quick:m==='quick',count,returnHome:home};s=setup({players:ctx.players,rng:ctx.rng,options});started=true;menu.remove();ctx.rememberRematchOptions?.(options);if(host)net.publish(s);else ctx.autosave?.(s);render();requestLayout();schedule()}}
 return {destroy(){dead=true;speechDisplay?.dispose();speechLines.clear();offs.forEach(off=>off());dragMaster.destroy();animation?.cancel();clearTimeout(timer);for(const id of fxTimers)clearTimeout(id);if(raf)window.cancelAnimationFrame(raf);observer?.disconnect();window.removeEventListener('resize',requestLayout);window.visualViewport?.removeEventListener('resize',requestLayout);document.removeEventListener('fullscreenchange',requestLayout);panel.removeEventListener('click',click);panel.removeEventListener('pointerover',hover);panel.removeEventListener('pointerout',unhover);root.querySelectorAll('.fx-layer').forEach(e=>e.remove());root.remove()}}
}
export default {meta:{id:'labyrinth',name:'라비린스',version:'0.2.0',players:{min:2,max:4},minutes:30,campaign:null,autosave:true,net:{guests:1,multiGuests:3}},newGame:setup,currentSeat:s=>s.seat,isOver:s=>s.winner!==null,legalMoves:moves,applyMove:apply,botChoose:choose,result,viewFor,remoteMoveOK,mount};
export {setup,moves,apply,choose,plan,HOME,referenceChoose,aiProfile,perceive};
