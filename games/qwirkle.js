// Qwirkle SDK pilot: rules + game-owned layout using shared presentation APIs.
import {mountGrid} from "../src/board-space-grid.js";
import {BoardDrag} from "../src/board-drag.js";
import {mountTokenEngine} from "../src/token-engine.js";
function qwirkleCore(){
 const meta={id:"qwirkle",name:"쿼클",version:"0.3.0",players:{min:2,max:4},minutes:45,campaign:null,autosave:{schema:1},net:{guests:1,multiGuests:3}};
 const key=(x,y)=>`${x},${y}`, xy=k=>k.split(",").map(Number), axes=[[1,0],[0,1]], dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 const color=t=>Math.floor((t%36)/6),shape=t=>t%6,type=t=>t%36;
 const own=(b,x,y)=>b[key(x,y)]!==undefined;
 const tile=(b,x,y)=>b[key(x,y)];
 const line=(b,x,y,dx,dy)=>{while(own(b,x-dx,y-dy)){x-=dx;y-=dy}const start=key(x,y),ids=[];while(own(b,x,y)){ids.push(tile(b,x,y));x+=dx;y+=dy}return {start,ids}};
 const good=ids=>ids.length<=6&&new Set(ids.map(type)).size===ids.length&&(ids.every(t=>color(t)===color(ids[0]))||ids.every(t=>shape(t)===shape(ids[0])));
 const opening=h=>Math.max(...Array.from({length:6},(_,i)=>new Set(h.filter(t=>color(t)===i).map(type)).size),...Array.from({length:6},(_,i)=>new Set(h.filter(t=>shape(t)===i).map(type)).size));
 function newGame({players,rng,options={}}){
  if(players.length<2||players.length>4)throw Error("players");
  const seats=players.map(p=>p.seat),bag=rng.shuffle(Array.from({length:108},(_,i)=>i)),hands=seats.map(()=>bag.splice(0,6)),sizes=hands.map(opening),max=Math.max(...sizes),ties=seats.filter((_,i)=>sizes[i]===max);
  // Digital setup: explicit tie seat (oldest) if available; otherwise seeded draw.
  const seat=ties.includes(options.oldestSeat)?options.oldestSeat:rng.pick(ties);
  return {seats,bag,hands,board:{},scores:seats.map(()=>0),seat,opening:max,over:false,passes:0,turn:0,last:null};
 }
 const index=s=>s.seats.indexOf(s.seat);
 function evaluate(s,placements){
  if(s.over||!Array.isArray(placements)||!placements.length||placements.length>6)return null;
  const h=s.hands[index(s)],b={...s.board},empty=!Object.keys(b).length,seen=new Set(),ids=new Set();
  if(empty&&placements.length!==s.opening)return null;
  for(const p of placements){
   if(!p||!Number.isSafeInteger(p.x)||!Number.isSafeInteger(p.y)||Math.abs(p.x)>108||Math.abs(p.y)>108||!h.includes(p.id)||ids.has(p.id)||own(b,p.x,p.y))return null;
   const k=key(p.x,p.y);seen.add(k);ids.add(p.id);b[k]=p.id;
  }
  if(placements.length>1){
   const p=placements[0],dx=placements.every(q=>q.y===p.y)?1:0,dy=placements.every(q=>q.x===p.x)?1:0;
   if(dx===dy)return null;
   const span=line(b,p.x,p.y,dx,dy);
   if(!placements.every(q=>span.ids.includes(q.id)))return null;
  }
  if(empty&&!seen.has("0,0"))return null;
  if(!empty&&!placements.some(p=>dirs.some(([dx,dy])=>own(s.board,p.x+dx,p.y+dy))))return null;
  const lines=new Map();
  for(const p of placements)for(const [dx,dy] of axes){
   const l=line(b,p.x,p.y,dx,dy);if(!good(l.ids))return null;
   if(l.ids.length>1)lines.set(`${dx}:${l.start}`,l.ids.length);
  }
  let score=0,qwirkles=0;
  for(const n of lines.values()){score+=n+(n===6?6:0);if(n===6)qwirkles++}
  return {score:score||1,qwirkles};
 }
 function placementsFor(s){
  if(s.over)return [];
  const b=s.board,h=s.hands[index(s)],empty=!Object.keys(b).length,frontier=new Set();
  if(empty)frontier.add("0,0");
  else for(const k of Object.keys(b)){const [x,y]=xy(k);for(const [dx,dy] of dirs)if(!own(b,x+dx,y+dy))frontier.add(key(x+dx,y+dy))}
  const candidates=new Set(),out=new Map();
  for(const k of frontier){
   const [x,y]=xy(k);
   for(const [dx,dy] of axes)for(let off=0;off<6;off++)for(let len=off+1;len<=6;len++){
    if(empty&&(off!==0||len!==s.opening||dy))continue;
    const sx=x-off*dx,sy=y-off*dy,ex=sx+(len-1)*dx,ey=sy+(len-1)*dy,ck=`${sx},${sy}:${dx}:${len}`;
    if(candidates.has(ck))continue;candidates.add(ck);
    if(own(b,sx-dx,sy-dy)||own(b,ex+dx,ey+dy))continue;
    const holes=[],fixed=[];
    for(let j=0;j<len;j++){const px=sx+j*dx,py=sy+j*dy;if(own(b,px,py))fixed.push(tile(b,px,py));else holes.push({x:px,y:py})}
    if(!holes.length||holes.length>h.length||!good(fixed))continue;
    const pool=holes.map(p=>h.filter(id=>{const cross=Object.create(b);cross[key(p.x,p.y)]=id;return good(line(cross,p.x,p.y,dy,dx).ids)&&good([...fixed,id])}));
    if(pool.some(a=>!a.length))continue;
    function walk(i,ps,used,types){
     if(i===holes.length){const e=evaluate(s,ps);if(e){const sig=ps.map(p=>`${p.x},${p.y}:${type(p.id)}`).sort().join(";");if(!out.has(sig))out.set(sig,{t:"place",placements:ps.slice(),score:e.score,qwirkles:e.qwirkles})}return}
     const once=new Set();
     for(const id of pool[i]){if(used.has(id)||once.has(type(id))||!good([...types,id]))continue;once.add(type(id));used.add(id);ps.push({...holes[i],id});walk(i+1,ps,used,[...types,id]);ps.pop();used.delete(id)}
    }
    walk(0,[],new Set(),fixed);
   }
  }
  return [...out.values()];
 }
 function legalMoves(s){
  if(s.over)return [];
  const moves=placementsFor(s),h=s.hands[index(s)];
  if(!Object.keys(s.board).length)return moves;
  for(let mask=1;mask<(1<<h.length);mask++){
   const ids=h.filter((_,i)=>mask&(1<<i));if(ids.length<=s.bag.length)moves.push({t:"exchange",ids});
  }
  if(!moves.length)moves.push({t:"pass"});
  return moves;
 }
 function applyMove(s,m,rng){
  if(s.over||!m)throw Error("illegal move");
  const i=index(s),h=s.hands[i];let last={seat:s.seat,t:m.t,score:0,qwirkles:0};
  if(m.t==="place"){
   const e=evaluate(s,m.placements);if(!e)throw Error("illegal placement");
   for(const p of m.placements){s.board[key(p.x,p.y)]=p.id;h.splice(h.indexOf(p.id),1)}
   s.scores[i]+=e.score;last={...last,...e,placements:m.placements.map(p=>({...p}))};
   while(h.length<6&&s.bag.length)h.push(s.bag.pop());
   s.passes=0;if(!h.length){s.scores[i]+=6;last.finishBonus=6;s.over=true}
  }else if(m.t==="exchange"){
   if(!Object.keys(s.board).length||!Array.isArray(m.ids)||!m.ids.length||m.ids.length>s.bag.length||new Set(m.ids).size!==m.ids.length||!m.ids.every(id=>h.includes(id)))throw Error("illegal exchange");
   for(const id of m.ids)h.splice(h.indexOf(id),1);
   for(let j=0;j<m.ids.length;j++)h.push(s.bag.pop());
   s.bag=rng.shuffle([...s.bag,...m.ids]);s.passes=0;
  }else if(m.t==="pass"){
   if(s.bag.length||placementsFor(s).length)throw Error("illegal pass");
   // Digital deadlock protection, no out bonus when all seats are blocked.
   if(++s.passes===s.seats.length)s.over=true;
  }else throw Error("unknown move");
  s.last=last;s.turn++;if(!s.over)s.seat=s.seats[(i+1)%s.seats.length];
  return s;
 }
 function botChoose(s,traits={},rng,opts={}){
 // S4 competitive AI bands; character ratings and personality remain intact.
 const rawSkill=traits?.skill??5;if(rawSkill>1)traits={...traits,skill:rawSkill<=3?2:rawSkill<=6?5:rawSkill<=8?8:10};

  const moves=legalMoves(s),p=moves.filter(m=>m.t==="place");
  if(!moves.length)return {move:null,reason:"over"};
  const h=s.hands[index(s)],skill=Math.max(1,Math.min(10,Number(traits.skill)||5));
  const patience=(Number(traits.patience)||5)/10,risk=(Number(traits.risk)||5)/10,aggression=(Number(traits.aggression)||5)/10;
  if(!p.length){
   const ex=moves.filter(m=>m.t==="exchange").map(m=>({m,v:m.ids.length*.65+opening(h.filter(id=>!m.ids.includes(id)))*patience}));
   ex.sort((a,b)=>b.v-a.v);
   return {move:ex[0]?.m||moves[0],reason:"refresh"};
  }
  // Only public tiles, current hand, and bag size are consulted, never hidden contents.
  const counts=Array(36).fill(0);
  for(const id of [...Object.values(s.board),...h])counts[type(id)]++;
  function danger(m){
   const b=Object.create(s.board);for(const q of m.placements)b[key(q.x,q.y)]=q.id;
   const visited=new Set();let penalty=0;
   for(const q of m.placements)for(const [dx,dy] of axes){
    const l=line(b,q.x,q.y,dx,dy),sig=dx+":"+l.start;
    if(l.ids.length!==5||visited.has(sig))continue;visited.add(sig);
    const c=color(l.ids[0]),sh=shape(l.ids[0]),same=l.ids.every(t=>color(t)===c);
    const missing=Array.from({length:6},(_,i)=>same?c*6+i:i*6+sh).find(t=>!l.ids.some(id=>type(id)===t));
    if(missing!==undefined&&counts[missing]<3)penalty+=(3-counts[missing])*1.7;
   }
   return penalty;
  }
  // S4: a beginner compares a bounded set of visible feasible placements; opening is unchanged.
  const observed=skill===2&&Object.keys(s.board).length&&p.length>40?rng.shuffle(p).slice(0,40):p;
  const ranked=observed.map(m=>{
   const remaining=h.filter(id=>!m.placements.some(q=>q.id===id));
   const finish=!s.bag.length&&!remaining.length?6:0;
   let value=m.score+finish+.15*m.placements.length;
   if(skill>=4)value+=opening(remaining)*(.2+patience*.55)-danger(m)*(.25+aggression*.85)*(skill/10);
   if(skill>=8)value+=m.qwirkles*.2;
   if(skill<=3)value+=(rng.next?.()??0)*(4-skill)*2.2;
   else if(skill<=6)value+=(rng.next?.()??0)*risk*.8;
   return {m,value};
  }).sort((a,b)=>b.value-a.value);
  const m=ranked[0].m;
  return {move:m,reason:m.qwirkles?"combo":ranked[0].value<m.score-1?"block":"score"};
 }
 function result(s){const ordered=s.seats.map((seat,i)=>({seat,score:s.scores[i]})).sort((a,b)=>b.score-a.score);return {ranking:ordered.map(v=>({...v,rank:1+ordered.filter(w=>w.score>v.score).length})),summary:"쿼클",detail:{turns:s.turn}}}
 function viewFor(s,seat){return {seats:s.seats.slice(),seat:s.seat,hand:s.hands[s.seats.indexOf(seat)]?.slice()||[],handCounts:s.hands.map(h=>h.length),bagCount:s.bag.length,board:{...s.board},scores:s.scores.slice(),opening:s.opening,over:s.over,turn:s.turn,last:s.last?JSON.parse(JSON.stringify(s.last)):null}}
 return {meta,newGame,currentSeat:s=>s.seat,isOver:s=>s.over,legalMoves,applyMove,botChoose,result,viewFor,evaluate,placementsFor};
}
const engine=qwirkleCore();
// Render only the recipient's tiles. Unknown tiles are count-only local placeholders;
// never submit this projection to applyMove or use it for bot decisions.
export function guestState(view,seat){
 if(!view||!Array.isArray(view.seats)||!view.seats.includes(seat)||!Array.isArray(view.hand)||!Array.isArray(view.handCounts))throw Error("invalid Qwirkle view");
 return {...view,hands:view.seats.map((i,j)=>i===seat?view.hand.slice():Array(view.handCounts[j]).fill(null)),bag:Array(view.bagCount).fill(null)};
}
export function remoteMoveOK(s,seat,m){
 if(!s||s.over||s.seat!==seat||!m||typeof m!=="object")return false;
 if(m.t==="place"){
  const ps=m.placements;
  return Array.isArray(ps)&&ps.length<=6&&ps.every(p=>p&&Number.isSafeInteger(p.id))&&new Set(ps.map(p=>p.x+","+p.y)).size===ps.length&&!!engine.evaluate(s,ps);
 }
 if(m.t==="exchange")return !!Object.keys(s.board).length&&Array.isArray(m.ids)&&m.ids.length>0&&m.ids.length<=s.bag.length&&new Set(m.ids).size===m.ids.length&&m.ids.every(id=>s.hands[s.seats.indexOf(seat)].includes(id));
 return m.t==="pass"&&s.bag.length===0&&engine.placementsFor(s).length===0;
}
export const {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,viewFor,evaluate,placementsFor}=engine;

const COLORS=['#b82f39','#d8751e','#e0b624','#388653','#3269bc','#8541a3'];
const COLOR_NAMES=['빨강','주황','노랑','초록','파랑','보라'];
const GLYPHS=['●','■','◆','✦','✿','✶'];
const SHAPE_NAMES=['원','사각형','마름모','네 갈래 별','꽃','여섯 갈래 별'];
const colorOf=id=>COLORS[Math.floor((id%36)/6)];
const glyphOf=id=>GLYPHS[id%6];
const labelOf=id=>COLOR_NAMES[Math.floor((id%36)/6)]+' '+SHAPE_NAMES[id%6];
const cell=(id,x,y)=>({x,y,color:colorOf(id),label:glyphOf(id),tileId:id});
const ART_KEYS=['tile-base','tile-back','bag','rack','bg',...Array.from({length:6},(_,i)=>'symbol-0'+(i+1))];
function readArt(ctx,id){try{const u=ctx.artAt?.(id)?.[0]||ctx.art?.(id)?.[0];return typeof u==='string'&&/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(u)?u:null}catch{return null}}
function createTileArt(ctx){
 const urls=new Map(ART_KEYS.map(k=>[k,readArt(ctx,k)])),loaded=new Map(),tiles=new Map();
 const N=160,canvas=()=>Object.assign(document.createElement('canvas'),{width:N,height:N});
 function shapePath(c,id){const r=44,x=80,y=80,kind=id%6;c.beginPath();
  if(kind===0)c.arc(x,y,r,0,Math.PI*2);
  else if(kind===1)c.rect(37,37,86,86);
  else if(kind===2){c.moveTo(80,30);c.lineTo(130,80);c.lineTo(80,130);c.lineTo(30,80);c.closePath();}
  else if(kind===4){for(let i=0;i<4;i++){const a=i*Math.PI/2;c.moveTo(x+24*Math.cos(a)+25,y+24*Math.sin(a));c.arc(x+24*Math.cos(a),y+24*Math.sin(a),25,0,Math.PI*2)}}
  else {const n=kind===3?4:6;for(let i=0;i<n*2;i++){const a=-Math.PI/2+i*Math.PI/n,d=i%2?22:50,px=x+d*Math.cos(a),py=y+d*Math.sin(a);if(i===0)c.moveTo(px,py);else c.lineTo(px,py)}c.closePath();}
 }
 function build(){
  tiles.clear();for(let id=0;id<36;id++){
   const cv=canvas(),c=cv.getContext('2d'),base=loaded.get('tile-base'),sym=loaded.get('symbol-0'+(id%6+1));
   if(base)c.drawImage(base,0,0,N,N);else{c.fillStyle='#171719';c.strokeStyle='#656467';c.lineWidth=3;c.beginPath();c.roundRect(4,4,152,152,12);c.fill();c.stroke();}
   if(sym){const layer=canvas(),p=layer.getContext('2d');p.drawImage(sym,23,23,114,114);p.globalCompositeOperation='multiply';p.fillStyle=colorOf(id);p.fillRect(0,0,N,N);p.globalCompositeOperation='destination-in';p.drawImage(sym,23,23,114,114);c.drawImage(layer,0,0)}
   else{shapePath(c,id);c.fillStyle=colorOf(id);c.fill();}
   tiles.set(id,cv.toDataURL('image/png'));
  }
 }
 build();
 const ready=Promise.all([...urls].filter(([k,u])=>u&&k!=='bg'&&k!=='rack'&&k!=='bag'&&k!=='tile-back').map(([k,u])=>new Promise(resolve=>{const i=new Image();i.onload=()=>{loaded.set(k,i);resolve()};i.onerror=resolve;i.src=u;}))).then(()=>{if(loaded.size)build();return loaded.size});
 return {get:id=>tiles.get(((id%36)+36)%36),url:k=>urls.get(k),ready};
}
function mount(container,ctx){
 const root=document.createElement('section');root.className='g-qwirkle';container.append(root);
 const art=createTileArt(ctx),pendingFlights=new Map();
 const style=document.createElement('style');
 style.textContent=[
 '.g-qwirkle{font-family:var(--fk);color:#f0e6d3;display:grid;grid-template-rows:auto minmax(250px,1fr) auto auto auto;gap:8px;min-height:calc(100dvh - 116px);padding:8px;max-width:1440px;margin:auto;background:#252e29;border-radius:12px;box-sizing:border-box}',
 '.g-qwirkle *{box-sizing:border-box}.g-qwirkle button{font:inherit;cursor:pointer;min-height:42px;touch-action:manipulation;border:1px solid #81745d;border-radius:7px;background:#3b463d;color:#fff;padding:5px 9px}.g-qwirkle button:disabled{opacity:.4;cursor:default}',
 '.g-qwirkle .qw-players{display:grid;grid-template-columns:repeat(var(--qw-n),minmax(0,1fr));gap:5px}.g-qwirkle .qw-player{position:relative;display:grid;grid-template-columns:30px minmax(0,1fr);gap:4px;align-items:center;min-height:54px;padding:5px;border:1px solid #68776a;border-radius:8px;background:#303b33}.g-qwirkle .qw-player[data-current=true]{border:2px solid #dbbe6b;padding:4px}.g-qwirkle .qw-av{width:30px;height:30px;overflow:hidden;border-radius:50%}.g-qwirkle .qw-name{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:11px}.g-qwirkle .qw-score{font-family:var(--fd);font-weight:bold;font-size:18px;line-height:1.2}.g-qwirkle .qw-speech{position:absolute;left:4px;right:4px;top:calc(100% + 3px);z-index:5;min-width:80px;max-width:180px;padding:6px;background:#f4ead7;color:#32291f;font-size:12px;border-radius:6px;box-shadow:0 3px 8px #0005;pointer-events:none;overflow-wrap:anywhere}',
 '.g-qwirkle .qw-board{position:relative;min-height:260px;height:clamp(260px,52dvh,660px);overflow:hidden;border:1px solid #617366;border-radius:9px;background:#303c36}.g-qwirkle .bs-stage{width:100%;height:100%;position:relative;overflow:hidden;touch-action:none}.g-qwirkle .bs-main{display:block;width:100%;height:100%;touch-action:none}.g-qwirkle .bs-mini{position:absolute;right:7px;bottom:8px;width:72px;height:65px;background:#17261dba;border:1px solid #768a76;border-radius:4px;touch-action:none}.g-qwirkle .qw-zoom{display:flex;gap:4px;position:absolute;right:6px;top:6px;z-index:2}.g-qwirkle .qw-zoom button{min-height:34px;min-width:34px;padding:0 6px;background:#202b24db}',
 '.g-qwirkle .qw-info{display:flex;justify-content:space-between;gap:5px;align-items:center;font-size:13px;min-height:32px}.g-qwirkle .qw-status{font-weight:700;color:#f4e7be}.g-qwirkle .qw-hand{display:grid;grid-template-columns:repeat(6,minmax(44px,1fr));gap:3px;max-width:510px;width:100%;margin:auto;touch-action:pan-y}.g-qwirkle .qw-slot{display:grid;place-items:center;height:50px;min-width:44px;border:1px dashed #778276;border-radius:7px;background:#1b2521;overflow:visible}.g-qwirkle .qw-hand .ba-token{touch-action:none;max-width:100%;cursor:grab}.g-qwirkle .qw-hand .ba-token--disabled{cursor:default}.g-qwirkle .qw-hand .ba-token-fallback{font-size:24px;line-height:1;color:white;text-shadow:0 1px 2px #0009}.g-qwirkle .qw-slot[data-exchange=true]{outline:2px solid #e2bc57}.g-qwirkle .qw-actions{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}.g-qwirkle .qw-actions button{font-size:12px;padding:4px}.g-qwirkle .qw-actions .qw-confirm{background:#927239;color:#fff;font-weight:bold}.g-qwirkle .qw-note{font-size:12px;color:#d5d8c9;line-height:1.4;min-height:17px}.g-qwirkle .qw-hand .ba-token[data-token-id]{touch-action:none}',
 '@media(min-width:900px){.g-qwirkle{padding:12px}.g-qwirkle .qw-player{min-height:62px;grid-template-columns:38px 1fr}.g-qwirkle .qw-av{width:38px;height:38px}.g-qwirkle .qw-board{height:clamp(360px,66dvh,800px)}.g-qwirkle .qw-name{font-size:13px}.g-qwirkle .qw-hand{gap:9px}.g-qwirkle .qw-actions{max-width:620px;margin:auto;width:100%}}'
 ].join('\n')+"\n.g-qwirkle{width:100%;height:var(--qw-available,calc(100dvh - 20px));min-height:0;grid-template-rows:auto minmax(0,1fr) auto auto auto auto;gap:5px;padding:5px;overflow:hidden;border-radius:7px}.g-qwirkle .qw-board{height:100%;min-height:0;max-height:none;min-width:0}.g-qwirkle .qw-player{min-height:49px;min-width:0}.g-qwirkle .qw-info{min-height:24px;font-size:12px}.g-qwirkle .qw-slot{height:clamp(44px,13.5vw,64px)}.g-qwirkle .qw-actions button,.g-qwirkle .qw-zoom button{min-height:44px;min-width:44px}.g-qwirkle .qw-note{height:30px;min-height:0;line-height:15px;font-size:11px;overflow:hidden;overflow-wrap:anywhere}.g-qwirkle .qw-zoom{top:3px;right:3px;gap:3px}.g-qwirkle .qw-zoom button{font-size:13px}.g-qwirkle .qw-hand{min-width:0}body.immersive .g-qwirkle .qw-players{padding-right:42px}@media(min-width:900px){.g-qwirkle{gap:8px;padding:10px}}@media(orientation:landscape) and (max-height:550px){.g-qwirkle{grid-template-columns:minmax(0,1fr) minmax(280px,36%);grid-template-rows:auto auto auto auto minmax(0,1fr)}.g-qwirkle .qw-players{grid-column:1/3;grid-row:1}.g-qwirkle .qw-board{grid-column:1;grid-row:2/6}.g-qwirkle .qw-info{grid-column:2;grid-row:2}.g-qwirkle .qw-hand{grid-column:2;grid-row:3}.g-qwirkle .qw-actions{grid-column:2;grid-row:4}.g-qwirkle .qw-note{grid-column:2;grid-row:5;align-self:start}.g-qwirkle .qw-slot{height:44px}}"+"\n.g-qwirkle .qw-hand--rack{grid-template-columns:repeat(6,minmax(0,1fr));gap:2px;padding:12px 6% 19px;max-width:510px;min-height:75px;background-position:center;align-items:center}.g-qwirkle .qw-hand--rack .qw-slot{height:44px;min-width:0;background:transparent;border:0;border-radius:5px;overflow:visible}.g-qwirkle .qw-hand--rack .qw-slot[data-exchange=true]{outline:2px solid #e2bc57;outline-offset:-2px}.g-qwirkle .qw-hand--rack .ba-token--selected:not(g)::after{border-radius:6px}.g-qwirkle .qw-hand--rack .ba-token{margin:0;max-width:none}@media(orientation:landscape) and (max-height:550px){.g-qwirkle .qw-hand--rack{padding:10px 5% 14px;min-height:68px}}";style.textContent+=MOBILE_PORTRAIT_CSS;root.append(style);
 const vv=window.visualViewport;
 const sizeViewport=()=>{const top=root.getBoundingClientRect().top, bottom=vv?vv.offsetTop+vv.height:window.innerHeight;const reserve=ctx.immersive?16:8;root.style.setProperty('--qw-available',Math.max(200,Math.floor(bottom-top-reserve))+'px');};
 sizeViewport();window.addEventListener('resize',sizeViewport);vv?.addEventListener('resize',sizeViewport);
 const el=(tag,cls,parent,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;parent?.append(n);return n};
 const button=(parent,txt,action,kind='secondary')=>{const b=ctx.ui?.button?.(kind,{type:'button'},txt)||el('button','',null,txt);b.type='button';parent.append(b);b.addEventListener('click',action);return b};
 const players=ctx.players,net=ctx.net,host=net?.role==="host",guest=net?.role==="guest",offs=[],me=guest?net.seat:(players.find(p=>p.human)?.seat??players[0].seat);
 const remote=seat=>host&&net.isRemote(seat);let waiting=false,lost=!!net?.lost,lastRev=guest?net.rev:-1;
 let s=guest?guestState(net.view,me):(!host&&ctx.resumeState?JSON.parse(JSON.stringify(ctx.resumeState)):engine.newGame({players,rng:ctx.rng}));
 let dead=false,finished=false,timer=0,speechTimer=0,selected=null,draft=[],exchange=false,exchangeIds=new Set(),candidates=[],revision=0,grid=null,token=null,drag=null,spoken=null;
 const idx=()=>s.seats.indexOf(me),human=()=>!dead&&!waiting&&!lost&&!s.over&&s.seat===me&&players.find(p=>p.seat===me)?.human;
 const pbar=el('div','qw-players',root);pbar.style.setProperty('--qw-n',s.seats.length);
 const heads=new Map();
 for(const seat of s.seats){
  const p=players.find(x=>x.seat===seat),head=el('div','qw-player',pbar);
  const a=el('span','qw-av',head);const av=ctx.avatar?.(seat,30);if(av?.nodeType)a.append(av);
  const text=el('div','',head);el('span','qw-name',text,p?.name||('플레이어 '+(seat+1)));const row=el('div','',text);row.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:2px';const score=el('span','qw-score',row),count=el('span','',row);count.style.cssText='display:inline-flex;align-items:center;gap:1px;font-size:10px;white-space:nowrap';if(art.url('tile-back')){const im=el('img','',count);im.src=art.url('tile-back');im.alt='';im.width=11;im.height=11;}const countText=el('span','',count);
  heads.set(seat,{head,score,countText});
 }
 const board=el('div','qw-board',root),mapHost=el('div','qw-map',board);mapHost.style.cssText='width:100%;height:100%';
 if(art.url('bg'))board.style.backgroundImage='url('+art.url('bg')+')';board.style.backgroundSize='360px 360px';
 const zoom=el('div','qw-zoom',board);button(zoom,'+',()=>{if(!drag?.active)grid?.zoomBy(1.35)});button(zoom,'−',()=>{if(!drag?.active)grid?.zoomBy(1/1.35)});button(zoom,'전체',()=>{if(!drag?.active)grid?.reset()});
 const info=el('div','qw-info',root),status=el('span','qw-status',info),bagWrap=el('span','qw-bag',info);bagWrap.style.cssText='display:inline-flex;align-items:center;gap:4px';if(art.url('bag')){const im=el('img','',bagWrap);im.src=art.url('bag');im.alt='';im.width=22;im.height=22;}const bag=el('span','',bagWrap);
 const hand=el('div','qw-hand',root);if(art.url('rack')){hand.classList.add('qw-hand--rack');hand.style.backgroundImage='url('+art.url('rack')+')';hand.style.backgroundSize='100% 100%';hand.style.backgroundRepeat='no-repeat';}const slots=Array.from({length:6},(_,i)=>el('div','qw-slot',hand));
 const actions=el('div','qw-actions',root);
 const stageBtn=button(actions,'놓기',()=>grid?.placement.confirm());
 const undoBtn=button(actions,'되돌리기',()=>undo());
 const exchangeBtn=button(actions,'교환',()=>toggleExchange());
 const confirmBtn=button(actions,'턴 확정',()=>commitTurn(),'primary');confirmBtn.classList.add('qw-confirm');
 const note=el('div','qw-note',root);note.setAttribute('role','status');note.setAttribute('aria-live','polite');
 const definitions=Array.from({length:36},(_,id)=>({type:'tile-'+id,kind:'marker',artKey:'qw-composite-'+id,label:labelOf(id),size:42,material:'wood',stack:'single',fallback:{shape:'square',color:colorOf(id),glyph:glyphOf(id)}}));
 const zones=slots.map((_,i)=>({id:'hand-'+i,layout:'single'}));
 const isSame=(a,b)=>a.x===b.x&&a.y===b.y&&a.id%36===b.id%36;
 const completions=()=>candidates.filter(m=>draft.every(p=>m.placements.some(q=>isSame(p,q))));
 function optionsFor(id){
  if(!human()||exchange||!s.hands[idx()].includes(id)||draft.some(q=>q.id===id))return [];
  const found=new Map();
  for(const m of completions())for(const q of m.placements)if(q.id%36===id%36&&!draft.some(p=>p.x===q.x&&p.y===q.y))found.set(q.x+','+q.y,{x:q.x,y:q.y});
  return [...found.values()];
 }
 let targets=[],targetKeys=new Set();
 function cacheTargets(id){targets=optionsFor(id);targetKeys=new Set(targets.map(p=>p.x+','+p.y));}
 function legalTarget(id,x,y){return selected===id&&targetKeys.has(x+','+y)&&human()&&!exchange}
 function proposal(id,x,y){return {id:String(id),cells:[cell(id,0,0)],canFlip:false,anchor:{x,y}}}
 function choose(id){
  if(!human()||draft.some(p=>p.id===id)||!s.hands[idx()].includes(id))return;
  if(exchange){
   if(exchangeIds.has(id))exchangeIds.delete(id);else if(exchangeIds.size<s.bag.length)exchangeIds.add(id);
   renderHand();updateStatus();return;
  }
  selected=id;cacheTargets(id);token?.setSelection(['tile-'+id]);
  if(targets.length)grid.select(proposal(id,targets[0].x,targets[0].y),targets[0]);else grid.placement.cancel();
  updateStatus();
 }
 function stage(p){
  const id=Number(p.id),{x,y}=p.anchor;
  if(!legalTarget(id,x,y))return false;
  const from=token?.getAnchorRect?.('tile-'+id);
  const p2={id,x,y};if(from&&fx?.on)pendingFlights.set(x+','+y,id);
  draft.push(p2);selected=null;targets=[];targetKeys.clear();
  queueMicrotask(()=>{if(!dead){renderBoardAndHand();tileFlight({id,x,y},from)}});return true;
 }
 grid=mountGrid(mapHost,{bounds:{x:-3,y:-3,width:7,height:7},cellSize:48,minCellPixels:40,autoFocus:false,gestureEnabled:()=>!drag?.active,
  adapter:{enabled:human,revision:()=>revision,validate:p=>legalTarget(Number(p.id),p.anchor.x,p.anchor.y),commit:stage,targets:p=>Number(p.id)===selected?targets:[]},
  onPreview:p=>{if(grid&&p)decorateCells(p.cells, true);updateStatus()}});
 if(art.url('bg'))grid.main.querySelector('pattern rect')?.setAttribute('fill','transparent');
 function mountHand(){return (ctx.tokens?.mount||((n,o)=>mountTokenEngine(n,o)))(hand,{definitions,resolveArt:id=>id.startsWith('qw-composite-')?art.get(Number(id.slice(13))):null,resolveAnchor:loc=>slots[Number(loc.zoneId.split('-')[1])],onIntent:e=>{if(e.kind==='activate')choose(Number(e.tokenId.slice(5)))}})}
 token=mountHand();
 drag=BoardDrag.mount(hand,{selector:'[data-token-id]',enabled:()=>human()&&!exchange,revision:()=>revision,anchor:'center',touchLift:32,
  source:n=>({id:Number(n.dataset.tokenId.slice(5)),label:n.getAttribute('aria-label'),oldSel:selected,oldPreview:grid.placement.preview(),rev:revision}),
  begin:t=>{choose(t.id);return selected===t.id&&targets.length>0},
  presentation:()=>({scale:1.04,tilt:0}),
  ghostSize:()=>{const z=grid.camera.snapshot().scale*48;return {width:z,height:z}},
  target:p=>{const r=grid.main.getBoundingClientRect(),x=p.x-r.left,y=p.y-r.top;if(x<0||y<0||x>=r.width||y>=r.height)return null;const q=grid.camera.screenToWorld(x,y);return {x:Math.floor(q.x/48),y:Math.floor(q.y/48)}},
  targets:()=>targets,validate:(t,p)=>!!p&&legalTarget(t.id,p.x,p.y),
  preview:(t,p)=>{if(p&&selected===t.id)grid.placement.move(p.x,p.y)},
  reveal:p=>{grid.camera.focus((p.x+.5)*48,(p.y+.5)*48);grid.zoomBy(1);grid.placement.move(p.x,p.y)},
  commit:(t,p)=>{grid.placement.move(p.x,p.y);return grid.placement.confirm()},
  autoPan:(t,p,dt)=>{const r=grid.main.getBoundingClientRect();if(p.x>=r.left&&p.x<=r.right&&p.y>=r.top&&p.y<=r.bottom){const v=BoardDrag.edge(p,r);if(v.x||v.y){grid.camera.pan(-v.x*dt,-v.y*dt);grid.zoomBy(1);}}},
  end:(t,res)=>{if(dead)return;if(!res.ok&&selected===t.id){selected=null;targets=[];targetKeys.clear();grid.placement.cancel();token.setSelection([]);if(t.rev===revision&&res.reason!=='stale'&&res.reason!=='destroy'&&t.oldSel!==null){choose(t.oldSel);if(t.oldPreview&&selected===t.oldSel)grid.placement.move(t.oldPreview.anchor.x,t.oldPreview.anchor.y);}}updateStatus()}
 });
 function renderHand(){
  const ids=s.hands[idx()]||[];
  slots.forEach((n,i)=>{n.dataset.exchange=String(exchangeIds.has(ids[i]));});
  token?.setView({revision:++revision,zones,tokens:ids.flatMap((id,i)=>draft.some(p=>p.id===id)?[]:[{id:'tile-'+id,type:'tile-'+(id%36),quantity:1,owner:null,location:{zoneId:'hand-'+i,slot:0},visibility:'public',states:human()?[]:['disabled'],interactive:human(),rotation:0}])},{animate:false});
  token?.setSelection(exchange?[...exchangeIds].map(id=>'tile-'+id):selected!==null?['tile-'+selected]:[]);
 }
 function renderBoardAndHand(){
  const items=Object.entries(s.board).map(([k,id])=>{const [x,y]=k.split(',').map(Number);return cell(id,x,y)});
  for(const p of draft)items.push({...cell(p.id,p.x,p.y),color:colorOf(p.id)});
  const possible=candidates.flatMap(m=>m.placements);
  const all=[...items,...possible],xs=all.map(p=>p.x),ys=all.map(p=>p.y),x=Math.min(0,...xs)-2,y=Math.min(0,...ys)-2;
  grid.setBoard(items,{x,y,width:Math.max(0,...xs)-x+3,height:Math.max(0,...ys)-y+3},{preserveScale:true});
  decorateCells(items,false);
  renderHand();updateStatus();
 }
 function updateStatus(){
  if(dead)return;
  bag.textContent='남은 타일 '+s.bag.length;
  const h=human(),preview=grid?.placement.preview(),e=draft.length?engine.evaluate(s,draft):null;
  status.textContent=s.over?'게임 종료':h?'내 차례'+(e?' · +'+e.score+'점':''):(players.find(p=>p.seat===s.seat)?.name||'AI')+' 차례';
  stageBtn.disabled=!h||exchange||!preview?.valid;undoBtn.disabled=!h||(!draft.length&&selected===null&&!exchangeIds.size);
  exchangeBtn.disabled=!h||!s.turn||!s.bag.length||!!draft.length;
  exchangeBtn.textContent=exchange?'교환 취소':'교환';
  const pass=h&&!draft.length&&!candidates.length&&!s.bag.length;
  confirmBtn.textContent=exchange?'교환 확정':pass?'턴 넘기기':'턴 확정';
  confirmBtn.disabled=!h||!(exchange?exchangeIds.size:e||pass);
  note.textContent=exchange?'바꿀 타일을 선택해. '+exchangeIds.size+'개 선택':s.over?'':!h?'상대가 배치를 생각하는 중':!s.turn?'첫 턴은 '+s.opening+'개를 이어 놓아야 해.':selected!==null&&!targets.length?'이 타일을 놓을 자리가 없어.':draft.length?'타일 '+draft.length+'개 임시 배치'+(e?' · 확정 가능':' · 조합을 완성해'):'타일을 누르거나 게임판으로 끌어 놓아.';
 }
 function undo(){
  if(!human())return;
  const hadSelection=selected!==null;
  drag?.cancel();
  if(exchange){exchangeIds.clear();renderHand();updateStatus();return}
  if(hadSelection){selected=null;targets=[];targetKeys.clear();grid.placement.cancel();token.setSelection([])}
  else if(draft.length)draft.pop();
  renderBoardAndHand();
 }
 function toggleExchange(){
  if(!human()||draft.length||!s.turn||!s.bag.length)return;
  drag?.cancel();exchange=!exchange;exchangeIds.clear();selected=null;targets=[];targetKeys.clear();grid.placement.cancel();renderHand();updateStatus();
 }
 function commitTurn(){
  if(!human())return;
  if(exchange){if(exchangeIds.size)play({t:'exchange',ids:[...exchangeIds]},false);return}
  if(engine.evaluate(s,draft))play({t:'place',placements:draft.slice()},false);
  else if(!draft.length&&!candidates.length&&!s.bag.length)play({t:'pass'},false);
 }
 const fx=ctx.fx?.scope?.(root)||ctx.fx;
 function effect(name,opts){try{return Promise.resolve(fx?.play?.(name,opts)).catch(()=>{})}catch{return Promise.resolve()}}
 const presentationJobs=new Set();
 function after(ms,fn){const id=setTimeout(()=>{presentationJobs.delete(id);if(!dead)fn()},ctx.delay?.(ms)??ms);presentationJobs.add(id);}
 function decorateCells(items,preview){
  const ns='http://www.w3.org/2000/svg',map=new Map(items.map(p=>[p.x+','+p.y,p]));
  for(const rect of Array.from(grid.main.querySelectorAll('rect[width="45"]'))){
   const isPreview=rect.getAttribute('stroke-dasharray')==='6 3';if(isPreview!==preview||rect.parentNode.dataset?.qwCell)continue;
   const x=(+rect.getAttribute('x')-1.5)/48,y=(+rect.getAttribute('y')-1.5)/48,k=x+','+y,p=map.get(k);
   if(!p||p.tileId==null)continue;
   const parent=rect.parentNode,g=document.createElementNS(ns,'g');g.dataset.qwCell=k;g.dataset.qwPreview=String(preview);g.dataset.qwTile=String(p.tileId);
   const t=rect.nextElementSibling;parent.insertBefore(g,rect);g.append(rect);if(t?.tagName.toLowerCase()==='text')g.append(t);
   rect.setAttribute('opacity',preview?'0.9':'0');if(t?.parentNode===g)t.setAttribute('opacity','0');
   const im=document.createElementNS(ns,'image');for(const [a,v] of Object.entries({x:x*48+1.5,y:y*48+1.5,width:45,height:45,href:art.get(p.tileId),'pointer-events':'none',opacity:preview?.72:1}))im.setAttribute(a,String(v));g.append(im);
   if(!preview&&pendingFlights.get(k)===p.tileId)g.style.visibility='hidden';
  }
 }
 function gridTile(p){return Array.from(grid.main.querySelectorAll('g[data-qw-cell]')).find(n=>n.dataset.qwPreview==='false'&&n.dataset.qwCell===p.x+','+p.y)}
 function flightNode(id){const n=document.createElement('img');n.src=art.get(id);n.alt='';n.style.cssText='object-fit:contain;pointer-events:none';return n;}
 function rectOf(r){return r&&{x:r.x??r.left,y:r.y??r.top,w:r.w??r.width,h:r.h??r.height}}
 async function tileFlight(p,from){
  const k=p.x+','+p.y;
  const reveal=()=>{if(pendingFlights.get(k)===p.id)pendingFlights.delete(k);const n=gridTile(p);if(n&&n.dataset.qwTile===String(p.id))n.style.visibility='';};
  try{if(dead||!from||!fx?.on||!fx.fly)return;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));if(dead)return;
   let to=gridTile(p);if(!to||to.dataset.qwTile!==String(p.id))return;
   let r=to.getBoundingClientRect(),clip=board.getBoundingClientRect();
   if(r.right<clip.left||r.left>clip.right||r.bottom<clip.top||r.top>clip.bottom){grid.camera.focus((p.x+.5)*48,(p.y+.5)*48);grid.zoomBy(1);await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));to=gridTile(p);if(!to||dead)return;r=to.getBoundingClientRect();}
   const a=rectOf(from),b=rectOf(r),size=Math.max(14,Math.min(58,Math.max(b.w,b.h)));
   await fx.fly({from:a,to:b,node:flightNode(p.id),size:{w:size,h:size},dur:460,arc:.24,spin:12,scale:Math.min(1,b.w/size),hide:false,land:false,trail:false});
   reveal();if(dead)return;to=gridTile(p);if(to){fx.sfx?.('tile.place');fx.buzz?.(10);void effect('cardAction',{el:to,kind:'tileJoin',color:colorOf(p.id),sound:false,power:1});}
  }catch{}finally{reveal();}
 }
 function completeLines(ps){const found=new Set(),lines=[];for(const p of ps)for(const [dx,dy] of [[1,0],[0,1]]){let x=p.x,y=p.y;while(s.board[(x-dx)+','+(y-dy)]!==undefined){x-=dx;y-=dy}const k=dx+':'+x+','+y;if(found.has(k))continue;found.add(k);const line=[];while(s.board[x+','+y]!==undefined){line.push({x,y});x+=dx;y+=dy}if(line.length===6)lines.push(line)}return lines;}
 function shine(lines){for(const [j,line] of lines.entries())line.forEach((p,i)=>after(j*70+i*65,()=>{const n=gridTile(p);if(n)void effect('cardAction',{el:n,kind:i===line.length-1?'seal':'territory',color:'#ffe9a5',sound:i===line.length-1,power:i===line.length-1?2:1});}));try{fx?.banner?.('쿼클! +'+6*lines.length)}catch{}}

 function speech(seat,key){
  clearTimeout(speechTimer);spoken?.remove();spoken=null;
  const text=ctx.say?.(seat,key);if(typeof text!=='string'||!text||!heads.has(seat))return;
  spoken=el('span','qw-speech',heads.get(seat).head,text);
  speechTimer=setTimeout(()=>{spoken?.remove();spoken=null},ctx.delay?.(2400)??2400);
 }
 let standingTurn=null;function renderPlayers(){
  const turn=s.over?null:s.seat;if(turn!==standingTurn){if(standingTurn!==null)ctx.standingAvatars?.set(standingTurn,0);standingTurn=turn;if(turn!==null)ctx.standingAvatars?.set(turn,2);}
  for(const [seat,{head,score,countText}] of heads){countText.textContent=String(s.hands[s.seats.indexOf(seat)].length);head.querySelector(".qw-name").textContent=players.find(p=>p.seat===seat)?.name||("플레이어 "+(seat+1));head.dataset.current=String(s.seat===seat&&!s.over);const value=s.scores[s.seats.indexOf(seat)];if(ctx.numberMotion)ctx.numberMotion.bind(score,'qw-score-'+seat,value,{tier:'standard',semanticRole:'score-total',minDigits:3,duration:280});else score.textContent=value;}
 }
 function startTurn(){
  clearTimeout(timer);drag?.cancel();draft=[];selected=null;targets=[];targetKeys.clear();exchange=false;exchangeIds.clear();grid.placement.cancel();candidates=human()?engine.placementsFor(s):[];
  renderPlayers();renderBoardAndHand();
  if(s.over){const res=guest?net.result:engine.result(s);if(res&&!finished){finished=true;ctx.standingAvatars?.finish(res);effect(res.ranking.some(x=>x.seat===me&&x.rank===1)?'win':'lose',{el:root});timer=setTimeout(()=>{if(!dead)ctx.finish?.(res)},ctx.delay?.(1400)??1400)}return}
  if(!guest&&!human()&&!remote(s.seat)){const turn=s.turn,seat=s.seat;timer=setTimeout(()=>{if(dead||s.over||s.turn!==turn||s.seat!==seat||remote(seat)||human())return;const p=players.find(p=>p.seat===s.seat)||{};const choice=engine.botChoose(s,p.traits,ctx.rng,{seat:s.seat,rivalSeats:p.rivalSeats,allySeats:p.allySeats});if(choice.move)play(choice.move,true)},ctx.delay?.(950)??950)}
 }
 function play(m,ai,fromRemote=false){
  if(dead||s.over)return false;
  if(guest){if(!human())return false;waiting=net.move(m);renderHand();updateStatus();return waiting}
  if(host&&!fromRemote&&remote(s.seat))return false;
  const source=heads.get(s.seat)?.head.getBoundingClientRect();
  try{engine.applyMove(s,m,ctx.rng)}catch(e){note.textContent='배치 오류: '+e.message;return false}
  const last=s.last,ps=last.placements||[],lines=last.qwirkles?completeLines(ps):[];if(ai&&fx?.on)for(const p of ps)pendingFlights.set(p.x+','+p.y,p.id);if(host)net.publish(s);startTurn();
  if(m.t==='place'){
   if(ai)ps.forEach((p,i)=>after(i*150,()=>tileFlight(p,source)));
   const delay=ai?460+150*Math.max(0,ps.length-1):80;
   after(delay,()=>{if(last.score)ctx.numberMotion?.popup?.(gridTile(ps[0])||heads.get(last.seat).score,last.score+(last.finishBonus||0),{kind:'score'});if(lines.length)shine(lines);});
  }else if(m.t==='exchange')effect('shuffle',{el:hand});
  if(ai&&(last.qwirkles||last.score>=7||m.t==='exchange'))speech(last.seat,last.qwirkles?'good':m.t==='exchange'?'bad':'good');
  if(!host&&!s.over)ctx.autosave?.(JSON.parse(JSON.stringify(s)));return true;
 }
 if(host){offs.push(net.onMove((seat,m)=>remote(seat)&&remoteMoveOK(s,seat,m)&&play(m,false,true)),net.on('lost',()=>{if(!dead&&!s.over)startTurn()}),net.on('restored',()=>{if(!dead&&!s.over)startTurn()}));net.publish(s)}
 if(guest){offs.push(net.on('view',(v,r)=>{if(dead||r<lastRev)return;lastRev=r;lost=!!net.lost;waiting=false;s=guestState(v,me);startTurn()}),net.on('reject',()=>{waiting=false;startTurn()}),net.on('lost',()=>{lost=true;waiting=false;startTurn()}),net.on('end',()=>{if(!dead)startTurn()}),net.on('takeover',()=>{if(!dead)renderPlayers()}),net.on('restored',()=>{if(!dead)renderPlayers()}))}
 startTurn();if(!net&&!s.over)ctx.autosave?.(JSON.parse(JSON.stringify(s)));
 art.ready.then(n=>{if(dead||!n)return;token.destroy();token=mountHand();renderBoardAndHand();}).catch(()=>{});
 return {destroy(){dead=true;offs.forEach(off=>off());window.removeEventListener('resize',sizeViewport);vv?.removeEventListener('resize',sizeViewport);clearTimeout(timer);clearTimeout(speechTimer);presentationJobs.forEach(clearTimeout);presentationJobs.clear();pendingFlights.clear();drag?.destroy();token?.destroy();grid?.destroy();fx?.cancel?.();root.remove()}};
}

export default {...engine,remoteMoveOK,mount};

// MOBILE UI RESET stage 6: native portrait only.
const MOBILE_PORTRAIT_CSS = `
@media(max-width:700px) and (orientation:portrait){
.g-qwirkle.g-qwirkle{box-sizing:border-box;height:var(--qw-available,calc(100dvh - 20px));min-height:520px;grid-template-rows:auto minmax(200px,1fr) auto auto auto auto;gap:4px;padding:4px;overflow:visible}
.g-qwirkle.g-qwirkle .qw-players{gap:3px;padding-right:43px}
.g-qwirkle.g-qwirkle .qw-player{grid-template-columns:24px minmax(0,1fr);min-height:42px;gap:2px;padding:3px!important;overflow:visible}
.g-qwirkle.g-qwirkle .qw-av{width:24px;height:24px}
.g-qwirkle.g-qwirkle .qw-name{font-size:10px}
.g-qwirkle.g-qwirkle .qw-score{font-size:16px}
.g-qwirkle.g-qwirkle .qw-speech{pointer-events:none!important;max-height:4.2em;overflow:hidden;z-index:25!important}
.g-qwirkle.g-qwirkle .qw-board{height:100%;min-height:0}
.g-qwirkle.g-qwirkle .qw-zoom button{min-width:44px;min-height:44px}
.g-qwirkle.g-qwirkle .qw-info{min-height:22px;gap:3px}
.g-qwirkle.g-qwirkle .qw-hand{gap:3px;min-width:0}
.g-qwirkle.g-qwirkle .qw-hand--rack{padding:8px 5% 13px;min-height:66px}
.g-qwirkle.g-qwirkle .qw-actions{gap:3px}
.g-qwirkle.g-qwirkle .qw-actions button{min-height:44px;min-width:0}
.g-qwirkle.g-qwirkle .qw-note{height:auto;min-height:15px;max-height:42px;overflow:auto;line-height:1.25}
}
`;
