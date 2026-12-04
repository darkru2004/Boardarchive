// Qwirkle SDK pilot: pure rule engine, UI/SDK adapter pending. No shared files modified.
function qwirkleCore(){
 const meta={id:"qwirkle",name:"쿼클",version:"0.1.0",players:{min:2,max:4},minutes:45,campaign:null,autosave:{schema:1}};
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
  const ranked=p.map(m=>{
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
export const {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,viewFor,evaluate,placementsFor}=engine;
export default engine;
