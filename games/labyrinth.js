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
 let s=ctx.resumeState?.board?clone(ctx.resumeState):setup({players:ctx.players,options:ctx.options,rng:ctx.rng}),rot=0,dead=false,timer,finished=false,moving=false,animation=null;
 const root=document.createElement('section');root.className='g-labyrinth';container.append(root);
 const css=document.createElement('style');css.textContent='.g-labyrinth{font-family:var(--fk);color:#f8eaca;background:#182d30;border-radius:12px;padding:8px;max-width:740px;margin:auto}.g-labyrinth .lb-board{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:1px;width:min(100%,68dvh);margin:auto}.g-labyrinth button{font:inherit;color:inherit;background:#34494a;border:1px solid #7b8b83;border-radius:5px;cursor:pointer}.g-labyrinth button:disabled{opacity:.35;cursor:default}.g-labyrinth .lb-cell{position:relative;padding:0;aspect-ratio:1;min-width:0;border:none;opacity:1}.g-labyrinth .lb-cell svg{display:block;width:100%}.g-labyrinth .lb-cell.lb-reach{outline:2px solid #8cec9c;outline-offset:-2px;z-index:1}.g-labyrinth .lb-pawn{position:absolute;width:25%;height:25%;border:1px solid white;border-radius:50%;top:2%;box-shadow:0 1px 4px #000}.g-labyrinth .lb-head{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:space-between}.g-labyrinth .lb-spare{width:58px}.g-labyrinth .lb-spare svg{display:block;width:100%}.g-labyrinth .lb-rotate{min-height:44px;padding:0 10px}.g-labyrinth .lb-arrow{min-width:0;padding:0;font-weight:bold}.g-labyrinth .lb-score{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0;font-size:12px}';root.append(css);
 const panel=document.createElement('div');root.append(panel);
 const human=()=>!!ctx.players[s.seat]?.human;
 function render(){
 const p=s.pieces[s.seat],legal=moves(s),can=human()&&s.winner===null;
 const goal=can?(p.goals.length?(s.junior?p.goals.join(', '):p.goals[0]):'출발점'):'비공개';
 let html='<div class="lb-head"><strong>차례 '+(s.seat+1)+' · '+(s.phase==='slide'?'미로 밀기':'말 이동')+'</strong><span>목표 '+goal+'</span><div class="lb-spare">'+tileSVG({...s.spare,mask:BoardSlide.rotateMask(s.spare.mask,rot)})+'</div><button class="lb-rotate" data-rotate="1" '+(!can||s.phase!=='slide'?'disabled':'')+'>↻ 회전</button></div><div class="lb-score">'+s.pieces.map(q=>'<span style="color:'+colors[q.id]+'">● '+(q.id+1)+'번 '+q.found.length+'/'+(24/s.pieces.length)+'</span>').join('')+'</div><div class="lb-board">';
 for(let y=-1;y<=7;y++)for(let x=-1;x<=7;x++){
 if(x>=0&&x<7&&y>=0&&y<7){const t=s.board[y][x],reach=can&&s.phase==='walk'&&legal.some(m=>m.x===x&&m.y===y);html+='<button class="lb-cell '+(reach?'lb-reach':'')+'" data-x="'+x+'" data-y="'+y+'" aria-label="'+(x+1)+'열 '+(y+1)+'행 '+(t.treasure?'보물 '+t.treasure:'')+'" '+(!reach?'disabled':'')+'>'+tileSVG(t)+s.pieces.filter(q=>q.x===x&&q.y===y).map(q=>'<span class="lb-pawn" style="left:'+(q.id*24)+'%;background:'+colors[q.id]+'"></span>').join('')+'</button>';continue;}
 const side=y===-1?'top':y===7?'bottom':x===-1?'left':'right',index=side==='top'||side==='bottom'?x:y;
 if(![1,3,5].includes(index)){html+='<span></span>';continue;}
 const ok=can&&s.phase==='slide'&&key({side,index})!==s.ban;
 html+='<button class="lb-arrow" data-side="'+side+'" data-index="'+index+'" aria-label="'+side+' '+(index+1)+'" '+(!ok?'disabled':'')+'>'+({top:'▼',bottom:'▲',left:'▶',right:'◀'}[side])+'</button>';
 }panel.innerHTML=html+'</div><p style="font-size:12px">'+(s.phase==='slide'?'여분 타일을 회전하고 화살표를 누르세요.':'초록색 통로 칸을 누르세요. 현재 위치에 머물 수도 있어요.')+'</p>';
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
 panel.addEventListener('click',click);render();schedule();return {destroy(){dead=true;animation?.cancel();clearTimeout(timer);panel.removeEventListener('click',click);root.remove();}};
}
export default {meta:{id:'labyrinth',name:'라비린스',version:'0.1.0',players:{min:2,max:4},minutes:30,campaign:null,autosave:true},newGame:setup,currentSeat:s=>s.seat,isOver:s=>s.winner!==null,legalMoves:moves,applyMove:apply,botChoose:choose,result,mount};
export {setup,moves,apply,choose,plan,HOME};
