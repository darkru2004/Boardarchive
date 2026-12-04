/* Board Interaction v0.5 — pure slide planning and cancellable animation. */
const BoardSlide = (function slideFactory(){'use strict';
const sides=['left','right','top','bottom'];
const integer=Number.isInteger;
function dimensions(board){if(!Array.isArray(board)||!board.length||!Array.isArray(board[0])||!board[0].length||board.some(r=>!Array.isArray(r)||r.length!==board[0].length))throw TypeError('Rectangular non-empty grid required');return {width:board[0].length,height:board.length};}
function geometry(board,entry){const {width,height}=dimensions(board);const {side,index}=entry||{};if(!sides.includes(side)||!integer(index)||index<0||index>=(side==='left'||side==='right'?height:width))throw RangeError('Invalid slide entry');const row=side==='left'||side==='right',positive=side==='left'||side==='top',n=row?width:height;const at=i=>row?{x:positive?i:width-1-i,y:index}:{x:index,y:positive?i:height-1-i};return{width,height,n,at,step:row?{x:positive?1:-1,y:0}:{x:0,y:positive?1:-1},entry:{side,index}};}
const opposite=({side,index})=>{if(!sides.includes(side)||!integer(index))throw RangeError('Invalid entry');return{side:{left:'right',right:'left',top:'bottom',bottom:'top'}[side],index};};
const key=e=>`${e.side}:${e.index}`;
const same=(a,b)=>a.x===b.x&&a.y===b.y;
function plan({board,spare,entry,mode='insert',pieces=[],piecePolicy='wrap'}){
 const q=geometry(board,entry);if(!['insert','cycle'].includes(mode)||!['wrap','eject','block'].includes(piecePolicy))throw RangeError('Invalid policy');if(mode==='insert'&&spare===undefined)throw TypeError('Spare required');
 const next=board.map(r=>r.slice()),moves=[];const value=p=>board[p.y][p.x],set=(p,v)=>{next[p.y][p.x]=v;};const first=q.at(0),last=q.at(q.n-1),outside=q.at(q.n),incoming=q.at(-1),ejected=value(last);
 for(let i=0;i<q.n;i++){const from=q.at(i),to=q.at(i+1),tile=value(from);moves.push({tile,from,to,kind:i===q.n-1?'exit':'shift'});if(i+1<q.n)set(to,tile);}
 const inserted=mode==='cycle'?ejected:spare;set(first,inserted);moves.push({tile:inserted,from:incoming,to:first,kind:'enter'});
 const pieceMoves=[],nextPieces=[];for(const p of pieces){if(!integer(p.x)||!integer(p.y)||p.x<0||p.x>=q.width||p.y<0||p.y>=q.height)throw RangeError('Invalid piece position');const from={x:p.x,y:p.y};const onLine=q.step.x?from.y===entry.index:from.x===entry.index;if(!onLine){nextPieces.push({...p});continue;}const exit=same(from,last);if(exit&&piecePolicy==='block')return {ok:false,reason:'piece-blocks-exit'};const to=exit?(piecePolicy==='wrap'?first:null):{x:from.x+q.step.x,y:from.y+q.step.y};pieceMoves.push({id:p.id,piece:{...p},from,to,via:exit?outside:null,enter:exit&&to?incoming:null,kind:exit?(to?'wrap':'eject'):'shift'});if(to)nextPieces.push({...p,...to});}
 return{ok:true,mode,entry:{...entry},reverse:opposite(entry),board:next,spare:mode==='insert'?ejected:spare,ejected,inserted,moves,pieces:nextPieces,pieceMoves,step:q.step};
}
function entries(board){const {width,height}=dimensions(board);return sides.flatMap(side=>Array.from({length:side==='left'||side==='right'?height:width},(_,index)=>({side,index})));}
function rotateMask(mask,quarter=1){if(!integer(mask)||mask<0||mask>15||!integer(quarter))throw RangeError('Invalid path mask');let r=((quarter%4)+4)%4;while(r--)mask=((mask<<1)&15)|(mask>>3);return mask;}
function reachable(board,start,maskOf=t=>t.mask){const {width,height}=dimensions(board);if(!integer(start?.x)||!integer(start?.y)||start.x<0||start.x>=width||start.y<0||start.y>=height)throw RangeError('Invalid start');const q=[{x:start.x,y:start.y}],seen=new Set([`${start.x},${start.y}`]),dirs=[[0,-1],[1,0],[0,1],[-1,0]];for(let i=0;i<q.length;i++){const {x,y}=q[i],m=maskOf(board[y][x]);for(let d=0;d<4;d++){const nx=x+dirs[d][0],ny=y+dirs[d][1],k=`${nx},${ny}`;if(nx<0||ny<0||nx>=width||ny>=height||seen.has(k)||!(m&(1<<d))||!(maskOf(board[ny][nx])&(1<<((d+2)%4))))continue;seen.add(k);q.push({x:nx,y:ny});}}return q;}
function position(from,to,t){return{x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};}
function animate({duration=320,draw,done=()=>{},win=globalThis,reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false}){if(typeof draw!=='function'||!Number.isFinite(duration)||duration<0)throw TypeError('Invalid animation');let frame=0,dead=false,start=null;const end=()=>{if(dead)return;dead=true;draw(1);done();};if(reduced||duration===0){end();return{cancel(){}};}function tick(now){if(dead)return;if(start===null)start=now;const p=Math.min(1,(now-start)/duration);if(p>=1){end();return;}draw(p*p*(3-2*p));frame=win.requestAnimationFrame(tick);}draw(0);frame=win.requestAnimationFrame(tick);return{cancel(){dead=true;win.cancelAnimationFrame(frame);}};}
return {plan,geometry,entries,opposite,key,rotateMask,reachable,position,animate};
})();
export {BoardSlide};
export default BoardSlide;
