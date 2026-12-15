import {CARDS} from './harmonies-data.mjs';
import {geometryOf,legalMoves,canPlace,score,canSettle} from './harmonies-rules.mjs';
import {orientations} from './harmonies-expansions.mjs';
const patternCache=new Map();
function patternsFor(board){
 const {cells,index}=geometryOf(board);
 if(!patternCache.has(cells))patternCache.set(cells,CARDS.map(c=>cells.map(([q,r])=>orientations(c.pattern,!!c.mirror).map(p=>p.map(([a,b,stack])=>[index.get([q+a,r+b].join(',')),stack])).filter(p=>p.every(([i])=>i!==undefined)))));
 return patternCache.get(cells);
}
const top=a=>a.at(-1)||0;
function deficit(stack,target,locked){
 if(target[0]===0){if(stack.length===2&&top(stack)===6&&[2,3,6].includes(stack[0]))return 0;if(locked)return Infinity;if(!stack.length)return 2;return stack.length===1&&[2,3,6].includes(stack[0])?1:Infinity;}
 if(stack.length>target.length||stack.some((v,i)=>v!==target[i]))return Infinity;
 if(locked&&stack.length!==target.length)return Infinity;
 return target.length-stack.length;
}
function opportunity(p,id,limit=2){
 let best=[];const patterns=patternsFor(p.board);
 for(let i=0;i<p.board.length;i++)if(p.cubes[i]===null){
  let d=Infinity;
  for(const pat of patterns[id][i]){let n=0;for(const [j,stack] of pat){n+=deficit(p.board[j],stack,p.cubes[j]!==null);if(n>=d)break;}d=Math.min(d,n);}
  if(Number.isFinite(d))best.push(d);
 }
 return best.sort((a,b)=>a-b).slice(0,limit);
}
const nextPoints=(c,placed)=>c.spirit?7:(c.points[placed]??0)-(c.points[placed-1]??0);
function potential(p,id,placed=0,limit=2){
 const c=CARDS[id],d=opportunity(p,id,Math.min(limit,c.points.length-placed));
 return d.reduce((a,b,i)=>a+nextPoints(c,placed+i)/(1+b*0.9),0);
}
function boardValue(p,side,lv,traits){
 let v=score(p,side);
 if(lv>=3){
  for(let i=0;i<p.board.length;i++){const st=p.board[i],t=top(st);if(p.cubes[i]!==null)continue;
   if(t===3)v+=st.length===2?2.1:1.1;
   if(t===2&&!geometryOf(p.board).neighbors[i].some(j=>top(p.board[j])===2))v+=st.length*.65;
   if(t===6&&st.length===1)v+=.9;
   if(lv>=4&&t===5&&!geometryOf(p.board).neighbors[i].some(j=>top(p.board[j])===5))v+=.8;
  }
 }
 if(lv>=4){const limit=lv>=9?3:lv>=6?2:1;const weight=(lv>=8?1.0:lv>=6?.83:.65)*(0.85+(traits.patience??5)*.03);for(const c of p.cards)if(c.placed<CARDS[c.id].points.length)v+=weight*potential(p,c.id,c.placed,limit);}
 return v;
}
const copy=p=>({...p,board:p.board.map(s=>s.slice()),cubes:p.cubes.slice(),cards:p.cards.map(c=>({...c}))});
function settleValue(p,side,lv,traits){
 if(lv<5)return 0;let value=0;for(const c of p.cards)if(c.placed<CARDS[c.id].points.length&&opportunity(p,c.id,1)[0]===0)value+=nextPoints(CARDS[c.id],c.placed)*.65;return value;
}
function evaluate(p,side,lv,traits){return boardValue(p,side,lv,traits)+settleValue(p,side,lv,traits);}
function search(p,colors,side,lv,traits){
 if(!colors.length)return evaluate(p,side,lv,traits);
 const width=lv>=10?5:lv>=9?3:lv>=8?2:1;
 let beam=[{p,colors,v:0}];
 while(beam[0]?.colors.length){
  const out=[];for(const node of beam)for(const c of new Set(node.colors))for(let i=0;i<p.board.length;i++)if(canPlace(node.p,c,i)){
   const q=copy(node.p);q.board[i].push(c);const left=node.colors.slice();left.splice(left.indexOf(c),1);out.push({p:q,colors:left,v:evaluate(q,side,lv,traits)});
  }
  if(!out.length)return -1e6;
  out.sort((a,b)=>b.v-a.v);beam=out.slice(0,width);
 }
 return beam[0]?.v??-1e6;
}
export function botChoose(s,traits={},rng){
 const moves=legalMoves(s);if(!moves.length)throw Error('no legal move');
 const lv=Math.max(1,Math.min(10,Math.round(traits.skill??5)));
 if(traits.random||lv===1)return {move:moves[Math.floor(rng.next()*moves.length)],reason:'무작위 선택'};
 const p=s.players[s.active],base=evaluate(p,s.side,lv,traits);
 const settled=moves.filter(m=>m.type==='settle');
 // Resolve guaranteed animals first; higher levels compare habitat lock cost.
 if(settled.length){let best=settled[0],v=-Infinity;for(const m of settled){const c=p.cards.find(x=>x.id===m.id),q=copy(p);q.cubes[m.cell]=m.id;q.cards.find(x=>x.id===m.id).placed++;const gain=lv>=6?evaluate(q,s.side,lv,traits)-base:nextPoints(CARDS[m.id],c.placed);if(gain>v){v=gain;best=m;}}return {move:best,reason:'완성된 서식지에 동물 배치'};}
 const spirit=moves.filter(m=>m.type==='spirit');
 if(spirit.length)return {move:spirit.slice().sort((a,b)=>potential(p,b.id)-potential(p,a.id))[0],reason:'완성하기 쉬운 자연의 정령'};
 const draft=moves.filter(m=>m.type==='draft');
 const pickDraft=()=>draft.map(m=>({m,v:potential(p,s.display[m.slot],0,lv>=7?2:1)})).sort((a,b)=>b.v-a.v)[0];
 if(draft.length&&lv>=5&&p.cards.filter(c=>c.placed<CARDS[c.id].points.length).length< (lv>=8?3:2)){
  const d=pickDraft();if(d.v>=(lv>=8?1.5:2.4))return {move:d.m,reason:'현재 지형에 어울리는 동물 확보'};
 }
 const take=moves.filter(m=>m.type==='take');
 if(take.length){
  let best=take[0],value=-Infinity;
  for(const m of take){const colors=s.market[m.slot];let v;
   if(lv<=3)v=colors.reduce((a,c)=>a+({1:1.2,2:1.5,3:.8,4:1.8,5:1.2,6:.7}[c]||0),0)+colors.filter(c=>p.board.some((_,i)=>canPlace(p,c,i)&&p.board[i].length)).length*(lv===3?.6:.2);
   else if(lv<=5)v=colors.reduce((a,c)=>{let b=-Infinity;for(let i=0;i<p.board.length;i++)if(canPlace(p,c,i)){let q=copy(p);q.board[i].push(c);b=Math.max(b,evaluate(q,s.side,lv,traits)-base)}return a+b;},0);
   else v=search(p,colors,s.side,lv,traits)-base;
   if(lv>=7){const rival=s.players.filter((_,i)=>i!==s.active);v+=.05*(traits.aggression??5)*colors.reduce((a,c)=>a+rival.filter(r=>r.board.some(st=>c===4&&top(st)===3||c===2&&top(st)===2)).length,0);}
   if(v>value){best=m;value=v;}
  }return {move:best,reason:'지형과 서식지에 필요한 토큰 선택'};
 }
 const place=moves.filter(m=>m.type==='place');
 if(place.length){let best=place[0],value=-Infinity;
  const candidates=place.map(m=>{const q=copy(p);q.board[m.cell].push(m.color);return {m,q,v:evaluate(q,s.side,lv,traits)}}).sort((a,b)=>b.v-a.v);
  for(const x of candidates.slice(0,lv>=9?6:lv>=7?3:1)){let v=x.v;if(lv>=7&&s.pending.length>1){const left=s.pending.slice();left.splice(left.indexOf(x.m.color),1);v=search(x.q,left,s.side,lv,traits);}if(v>value){best=x.m;value=v;}}
  return {move:best,reason:lv>=6?'다음 배치와 서식지까지 고려':'현재 지형 점수 개선'};
 }
 if(draft.length){const d=pickDraft();if(d.v>=(lv<=3?0:1.3))return {move:d.m,reason:'새 동물 카드 선택'};}
 return {move:moves.find(m=>m.type==='end')??moves[0],reason:'턴 종료'};
}
