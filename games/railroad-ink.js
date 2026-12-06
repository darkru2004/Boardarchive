import * as E from './railroad-ink-engine.js';
import * as AI from './railroad-ink-ai.js';
import {BoardDrag} from '../src/board-drag.js';
export const meta={id:'railroad-ink',name:'레일로드 잉크',version:'0.1.0',compatVersion:1,players:{min:1,max:6},minutes:30,autosave:{schema:1}};
const copy=s=>JSON.parse(JSON.stringify(s));
const rnd=rng=>()=>rng.next();
const styles=['balanced','connector','highway','cautious'];
const profiles={rapi:3,edel:1,yuno:1,yukiteru:3,scarlet:2,frieren:1,fern:3,stark:2,levi:1,eren:2,mikasa:3,erwin:1,shinchan:2,chiikawa:3,hachiware:0,usagi:2,yunseo:0,hitori:3,ryo:1,kita:0};
export function newGame({players,rng}){
 if(players.length<1||players.length>6)throw Error('players');
 const dice=E.roll(rnd(rng));
 return {players:players.map((p,i)=>({seat:i,human:!!p.human,characterId:p.characterId??null})),boards:players.map(()=>({...E.start(()=>0),dice:dice.slice()})),round:1,seat:0,serial:0,over:false};
}
export const currentSeat=s=>s.seat,isOver=s=>s.over;
export function legalMoves(s){
 if(s.over)return [];
 const b=s.boards[s.seat],out=[];
 for(let die=0;die<4;die++)if(!b.used[die])for(const p of E.candidates(b.board,b.dice[die]))out.push({type:'place',die,...p});
 for(const special of E.SPECIAL)if(E.availableSpecial(b,special))for(const p of E.candidates(b.board,special))out.push({type:'place',special,...p});
 if(E.canEnd(b))out.push({type:'end'});
 return out;
}
export function applyMove(s,m,rng){
 if(s.over)throw Error('finished');
 const b=s.boards[s.seat];
 if(m.type==='place'){const n=E.place(b,m);if(!n)throw Error('illegal placement');s.boards[s.seat]=n;}
 else if(m.type==='end'&&E.canEnd(b)){
  if(s.seat+1<s.players.length)s.seat++;
  else if(s.round===7){s.over=true;s.boards=s.boards.map(a=>({...a,finished:true}));}
  else{const dice=E.roll(rnd(rng));s.round++;s.seat=0;s.boards=s.boards.map(a=>({...a,round:s.round,dice:dice.slice(),used:[false,false,false,false]}));}
 }else throw Error('illegal move');
 s.serial++;
}
export function botChoose(s,traits={},rng){
 const p=s.players[s.seat],style=styles[profiles[p.characterId]??0];
 const m=AI.chooseMove(s.boards[s.seat],{style,rng:rnd(rng)});
 return {move:m?{type:'place',...m}:{type:'end'},reason:m?'route':'round'};
}
export function result(s){
 const rows=s.boards.map((b,seat)=>({seat,...E.score(b.board)})).sort(E.rank);
 return {ranking:rows.map((p,i)=>({seat:p.seat,score:p.total,rank:1+rows.slice(0,i).filter(q=>q.total>p.total||q.total===p.total&&q.errors<p.errors).length})),summary:'7라운드 노선 점수',detail:{scores:rows}};
}
const NS='http://www.w3.org/2000/svg',P=[[50,0],[100,50],[50,100],[0,50]];
const mk=(tag,attrs={},parent)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent?.append(n);return n;};
const div=(tag,cls,parent,t)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(t!==undefined)n.textContent=t;parent?.append(n);return n;};
// Route graphics use exact port coordinates; curves meet cell boundaries tangentially.
function drawRoute(parent,id,rotation=0,flip=false){
 const p=E.ports(id,rotation,flip),station=p.includes('H')&&p.includes('R')&&id!=='overpass';
 function line(d,rail){
  mk('path',{d,fill:'none',stroke:rail?'#414b50':'#8d795a','stroke-width':rail?15:20,'stroke-linejoin':'round'},parent);
  mk('path',{d,fill:'none',stroke:rail?'#f4ead2':'#c4b395','stroke-width':rail?8:15,'stroke-linejoin':'round'},parent);
  mk('path',{d,fill:'none',stroke:rail?'#414b50':'#fff9e7','stroke-width':rail?15:2,'stroke-dasharray':rail?'2 10':'7 7'},parent);
 }
 const active=[0,1,2,3].filter(i=>p[i]!=='-');
 for(const type of ['R','H']){
  const dirs=active.filter(i=>p[i]===type);
  if(dirs.length===2&&!station){
   const [a,b]=dirs,pa=P[a],pb=P[b];
   const d=(a+2)%4===b?'M'+pa.join(' ')+'L'+pb.join(' '):'M'+pa.join(' ')+'Q50 50 '+pb.join(' ');
   if(id==='overpass'&&type==='H')mk('path',{d,stroke:'#f2ead8','stroke-width':28,fill:'none'},parent);
   line(d,type==='R');
  }else for(const i of dirs)line('M'+P[i].join(' ')+'L50 50',type==='R');
 }
 if(station){mk('rect',{x:36,y:36,width:28,height:28,rx:3,fill:'#43575b',stroke:'#e2c383','stroke-width':3},parent);}
 if(active.length>=3&&!station&&id!=='overpass')mk('circle',{cx:50,cy:50,r:5,fill:'#8c795b'},parent);
}
function icon(parent,id,r=0,f=false){const s=mk('svg',{viewBox:'0 0 100 100','aria-hidden':'true'},parent);drawRoute(s,id,r,f);return s;}
const LABEL={hStraight:'직선 도로',hCurve:'곡선 도로',hT:'삼거리 도로',rStraight:'직선 철도',rCurve:'곡선 철도',rT:'삼거리 철도',overpass:'고가교',stationStraight:'직선역',stationCurve:'곡선역',specialH3:'도로 3방향 역',specialR3:'철도 3방향 역',specialH4:'도로 사거리',specialR4:'철도 사거리',specialCorner:'곡선 교차역',specialCross:'직선 교차역'};
const CSS=`
.g-railroad-ink{box-sizing:border-box;width:100%;height:var(--ri-height,100dvh);display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:6px;padding:6px;background:#e6dec9;color:#283938;font-family:var(--fk,system-ui);position:relative;overflow:hidden;isolation:isolate}
.g-railroad-ink *{box-sizing:border-box}.g-railroad-ink button{font:inherit;color:inherit;background:#f9f3e5;border:1px solid #b6a78b;border-radius:7px;min-height:44px;cursor:pointer;touch-action:manipulation}.g-railroad-ink button:disabled{opacity:.43;cursor:default}
.g-railroad-ink .ri-head{display:grid;gap:4px;padding-right:44px}.g-railroad-ink .ri-hud{display:flex;justify-content:space-between;align-items:center;font-size:14px;font-weight:700}.g-railroad-ink .ri-seats{display:grid;grid-template-columns:repeat(var(--ri-seats),minmax(0,1fr));gap:3px}.g-railroad-ink .ri-seat{min-width:0;padding:3px;display:grid;justify-items:center;gap:2px;font-size:11px;overflow:hidden}.g-railroad-ink .ri-seat span{max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.g-railroad-ink .ri-seat[aria-pressed=true]{outline:2px solid #527f72;outline-offset:-2px}
.g-railroad-ink .ri-board{display:grid;place-items:center;min-width:0;min-height:0;position:relative}.g-railroad-ink .ri-board svg{display:block;width:100%;height:100%;max-width:100%;max-height:100%;touch-action:manipulation;overflow:visible}.g-railroad-ink .ri-cell{cursor:pointer}.g-railroad-ink .ri-cell:focus{outline:none;stroke:#eea23f;stroke-width:5}
.g-railroad-ink .ri-controls{display:grid;gap:5px;min-width:0}.g-railroad-ink .ri-row{display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700}.g-railroad-ink .ri-tray,.g-railroad-ink .ri-specials{display:grid;gap:5px;grid-template-columns:repeat(4,minmax(0,1fr))}.g-railroad-ink .ri-specials{grid-template-columns:repeat(6,minmax(0,1fr));gap:3px}.g-railroad-ink .ri-piece{padding:3px;position:relative;display:grid;place-items:center;min-width:0;touch-action:none;aspect-ratio:1.25;max-height:76px;background:linear-gradient(145deg,#fffdf6,#e8deca);box-shadow:0 2px 2px #6d5b3e33}.g-railroad-ink .ri-specials .ri-piece{max-height:58px;aspect-ratio:1}.g-railroad-ink .ri-piece svg{width:100%;height:100%;max-width:64px;max-height:64px}.g-railroad-ink .ri-piece[aria-pressed=true]{outline:3px solid #4b8a72;outline-offset:-3px;background:#ecf4db}.g-railroad-ink .ri-used:after{content:'✓';position:absolute;inset:0;display:grid;place-items:center;color:#326b53;font-size:27px;font-weight:bold}.g-railroad-ink .ri-actions{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.g-railroad-ink .ri-end{background:#345b51;color:white;font-weight:700}.g-railroad-ink .ri-status{min-height:20px;font-size:12px;text-align:center}.g-railroad-ink .ri-score{font-family:var(--fd,inherit);font-weight:bold}.g-railroad-ink .ri-error{color:#a1473a}
@media(min-width:850px), (orientation:landscape) and (max-height:600px){.g-railroad-ink{grid-template-columns:minmax(0,1fr) minmax(280px,32%);grid-template-rows:auto minmax(0,1fr);gap:10px}.g-railroad-ink .ri-head{grid-column:1/3}.g-railroad-ink .ri-board{grid-column:1;grid-row:2}.g-railroad-ink .ri-controls{grid-column:2;grid-row:2;align-content:center;gap:10px}.g-railroad-ink .ri-piece{max-height:86px}}
`;
export function mount(container,ctx){
 const root=div('section','g-railroad-ink',container),style=div('style','',root);style.textContent=CSS;
 const head=div('header','ri-head',root),hud=div('div','ri-hud',head),seats=div('div','ri-seats',head);
 const board=div('div','ri-board',root),svg=mk('svg',{viewBox:'-32 -32 764 764',role:'group','aria-label':'7×7 노선 게임판'},board);
 const controls=div('div','ri-controls',root),info=div('div','ri-row',controls),tray=div('div','ri-tray',controls),spInfo=div('div','ri-row',controls),specials=div('div','ri-specials',controls),actions=div('div','ri-actions',controls),status=div('div','ri-status',controls),end=div('button','ri-end',controls,'라운드 종료');
 const me=Math.max(0,ctx.players.findIndex(p=>p.human)),rng=ctx.rng,fx=ctx.fx?.scope?.(root);
 let s=ctx.resumeState?copy(ctx.resumeState):newGame({players:ctx.players,rng}),view=me,sel=null,rot=0,flip=false,history=[],timer=null,dead=false,finished=false,rev=0,drag=null;
 const own=()=>!dead&&!s.over&&s.seat===me&&view===me;
 const state=()=>s.boards[me];
 const selectedId=()=>sel?.special??(sel?.die!=null?state().dice[sel.die]:null);
 const usable=t=>own()&&(t.special?E.availableSpecial(state(),t.special):!state().used[t.die]);
 const same=(a,b)=>!!a&&!!b&&a.die===b.die&&a.special===b.special;
 const legalAt=(t,x,y)=>usable(t)&&E.legal(state().board,t.special??state().dice[t.die],x,y,rot,flip);
 const save=()=>{if(!s.over)ctx.autosave?.(copy(s))};
 const sound=(id,opts)=>{try{Promise.resolve(fx?.play?.(id,opts)).catch(()=>{})}catch{}};
 function size(){const top=root.getBoundingClientRect().top,bottom=window.visualViewport?window.visualViewport.height+window.visualViewport.offsetTop:window.innerHeight;root.style.setProperty('--ri-height',Math.max(240,Math.floor(bottom-top-5))+'px');}
 const vv=window.visualViewport;window.addEventListener('resize',size);vv?.addEventListener('resize',size);size();
 function select(t){if(!usable(t))return;if(!same(t,sel)){sel=t;rot=0;flip=false;}render();}
 function paint(){
  svg.replaceChildren();const b=s.boards[view];mk('rect',{x:-30,y:-30,width:760,height:760,rx:14,fill:'#afc7c7',stroke:'#8ba5a3','stroke-width':3},svg);
  for(let i=0;i<49;i++){
   const x=i%7,y=Math.floor(i/7),t=b.board[i],g=mk('g',{transform:'translate('+x*100+' '+y*100+')'},svg);
   const can=!t&&sel&&own()&&legalAt(sel,x,y);
   const cell=mk('rect',{class:'ri-cell',width:100,height:100,fill:t?'#f5ebd7':x>=2&&x<=4&&y>=2&&y<=4?'#dce6cc':'#f3efdf',stroke:'#a1b3ae','stroke-width':1.7,tabindex:can?0:-1,role:'button','aria-label':(y+1)+'행 '+(x+1)+'열'+(t?' '+LABEL[t.id]:''),'data-x':x,'data-y':y},g);
   if(can){mk('rect',{x:3,y:3,width:94,height:94,rx:7,fill:'#6db28a','fill-opacity':.22,stroke:'#4b9473','stroke-width':3,'stroke-dasharray':'9 5','pointer-events':'none'},g);}
   if(t){const route=mk('g',{'pointer-events':'none'},g);drawRoute(route,t.id,t.rotation,t.flip);const n=mk('text',{x:7,y:18,'font-size':16,fill:t.round===s.round?'#b35d3c':'#829087','font-weight':700,'pointer-events':'none'},g);n.textContent=t.round;}
   for(let d=0;d<4;d++){const e=E.exitAt(x,y,d);if(e==='-')continue;const [px,py]=P[d];const ex=px+(px-50)*.48,ey=py+(py-50)*.48;const q=mk('g',{'pointer-events':'none'},g);mk('path',{d:'M'+px+' '+py+'L'+ex+' '+ey,stroke:e==='H'?'#927145':'#40575b','stroke-width':17},q);mk('path',{d:'M'+px+' '+py+'L'+ex+' '+ey,stroke:'#f2e7cf','stroke-width':3,'stroke-dasharray':e==='H'?'5 4':'2 5'},q);mk('circle',{cx:ex,cy:ey,r:8,fill:'#ba684a',stroke:'#f0d9bb','stroke-width':2},q);}
   cell.onclick=()=>{if(sel)commit(sel,x,y)};cell.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(sel)commit(sel,x,y)}};
  }
  mk('rect',{x:200,y:200,width:300,height:300,fill:'none',stroke:'#b68c54','stroke-width':3,'pointer-events':'none'},svg);
  mk('rect',{x:0,y:0,width:700,height:700,fill:'none',stroke:'#506c70','stroke-width':3,'pointer-events':'none'},svg);
 }
 function piece(parent,t,id,disabled,used){
  const b=div('button','ri-piece'+(used?' ri-used':''),parent);b.type='button';b.disabled=disabled;b.dataset.route=JSON.stringify(t);b.setAttribute('aria-label',LABEL[id]);b.setAttribute('aria-pressed',String(same(t,sel)));icon(b,id,same(t,sel)?rot:0,same(t,sel)?flip:false);b.onclick=()=>{if(!drag?.dragging)select(t)};
 }
 function render(){
  if(dead)return;root.style.setProperty('--ri-seats',s.players.length);
  const b=s.boards[view],sc=E.score(b.board),my=state();
  hud.textContent='라운드 '+s.round+' / 7';const sum=div('span','ri-score',hud,'현재 '+sc.total+'점');sum.title='연결 '+sc.network+' · 도로 '+sc.highway+' · 철도 '+sc.railway+' · 중앙 '+sc.center+' · 오류 −'+sc.errors;
  seats.replaceChildren();for(const p of s.players){const btn=div('button','ri-seat',seats);btn.setAttribute('aria-pressed',String(p.seat===view));const av=ctx.avatar?.(p.seat,22);if(av?.nodeType===1)btn.append(av);div('span','',btn,p.seat===me?'나':ctx.players[p.seat]?.name??'상대 '+p.seat);div('b','',btn,s.over?'완료':p.seat<s.seat?'완료':p.seat===s.seat?'배치 중':'대기');btn.onclick=()=>{view=p.seat;sel=null;render()};}
  paint();tray.replaceChildren();specials.replaceChildren();info.textContent='공용 주사위 · '+my.used.filter(Boolean).length+'/4';spInfo.textContent='특별 노선 · '+my.specials.length+'/3 사용';
  my.dice.forEach((id,die)=>piece(tray,{die},id,!own()||my.used[die],my.used[die]));
  E.SPECIAL.forEach(special=>piece(specials,{special},special,!own()||!E.availableSpecial(my,special),my.specials.includes(special)));
  rotate.disabled=mirror.disabled=!own()||!sel;undo.disabled=!own()||!history.length;
  end.disabled=!own()||!E.canEnd(my);end.textContent=s.round===7?'게임 종료':'라운드 종료';
  status.textContent=view!==me?'상대 게임판 · 나를 눌러 돌아오기':s.seat!==me?'다른 플레이어 진행 중':sel?LABEL[selectedId()]+' · 초록 칸에 배치':E.canEnd(my)?'배치 완료 · 특별 노선 또는 종료':'노선을 선택하고 게임판에 배치';
 }
 function commit(t,x,y){if(!legalAt(t,x,y))return false;history.push(copy(state()));applyMove(s,{type:'place',...t,x,y,rotation:rot,flip},rng);sel=null;rev++;sound('tile.place',{eventId:'ri:'+s.serial});save();render();return true;}
 function act(m){applyMove(s,m,rng);rev++;save();render();if(s.over){if(!finished){finished=true;ctx.finish?.(result(s));}}else schedule();}
 function schedule(){if(dead||s.over||s.seat===me||timer)return;timer=setTimeout(()=>{timer=null;if(dead||s.over)return;act(botChoose(s,ctx.players[s.seat]?.traits??{},rng).move)},ctx.delay?.(180)??180);}
 const button=(label,fn)=>{const b=div('button','',actions,label);b.onclick=fn;return b;};
 function transform(k){if(!sel)return false;if(k==='r')rot=(rot+1)%4;else if(k==='f'){flip=!flip;}else return false;render();return true;}
 const rotate=button('↻ 회전',()=>{if(!drag?.active)transform('r');}),mirror=button('↔ 반전',()=>{if(!drag?.active)transform('f');}),undo=button('취소',()=>{if(!own()||!history.length)return;s.boards[me]=history.pop();s.serial++;sel=null;rev++;save();render();});
 rotate.dataset.transform='r';mirror.dataset.transform='f';for(const b of [rotate,mirror])b.addEventListener('pointerdown',e=>{if(drag?.active){e.preventDefault();drag.transform(b.dataset.transform)}});
 end.onclick=()=>{if(!own()||!E.canEnd(state()))return;history=[];sel=null;act({type:'end'});};
 function target(p){const m=svg.getScreenCTM();if(!m)return null;const q=svg.createSVGPoint();q.x=p.x;q.y=p.y;const a=q.matrixTransform(m.inverse());const x=Math.floor(a.x/100),y=Math.floor(a.y/100);return x>=0&&x<7&&y>=0&&y<7?{x,y}:null;}
 drag=BoardDrag.mount(root,{selector:'[data-route]',controlSelector:'[data-transform]',enabled:own,revision:()=>rev,source:n=>{const t=JSON.parse(n.dataset.route);return usable(t)?t:null;},begin:t=>{select(t);return true;},ghost:t=>{const n=div('div','');icon(n,t.special??state().dice[t.die],rot,flip);n.style.cssText='width:100%;height:100%;background:#f5ebd7;border-radius:4px';return n;},ghostSize:()=>{const m=svg.getScreenCTM(),z=m?Math.hypot(m.a,m.b)*100:44;return {width:z,height:z};},target,targets:()=>sel?E.candidates(state().board,selectedId()).filter(p=>E.ports(selectedId(),p.rotation,p.flip)===E.ports(selectedId(),rot,flip)):[],key:t=>t.x+','+t.y,validate:(t,a)=>legalAt(t,a.x,a.y),transform:(_t,k)=>transform(k),commit:(t,a)=>commit(t,a.x,a.y),keyboard:false});
 render();save();schedule();
 return {destroy(){dead=true;clearTimeout(timer);drag?.destroy();fx?.cancel?.();window.removeEventListener('resize',size);vv?.removeEventListener('resize',size);root.remove();}};
}
export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,mount};
