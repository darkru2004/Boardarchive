// Food Chain Island — base rules prototype. Original art not included.
// Rule candidate: publisher product descriptions and BGG FAQ summaries. Alternate layout coordinates and cross-expansion effect precedence still need original-source verification.
export const animals=['식물','개미','거미','생쥐','도마뱀','쥐','박쥐','뱀','너구리','여우','스라소니','늑대','호랑이','악어','사자','북극곰'];
export const abilities=['능력 없음','동물 하나를 1~3칸 이동','서로 다른 동물 두 개를 각각 1칸 이동','동물 하나를 1~2칸 이동','단독 카드 하나 제거','동물 하나를 2칸 이동','박쥐를 다른 빈칸으로 이동','두 동물의 위치 교환','다음 포식 차이가 1이면 단독 카드 제거','다음 포식은 대각선','다음 포식은 동물 하나를 직선으로 넘기','늑대를 1칸 이동','다음 포식은 2칸 거리','다음 포식은 먹잇감이 이동','다음 포식 차이는 1','다음 일반 포식에 북극곰 금지'];
export const meta={id:'food-chain-island',name:'푸드체인 아일랜드',version:'0.1.0',players:{min:1,max:1},autosave:{schema:1}};
const copy=s=>JSON.parse(JSON.stringify(s)),key=(x,y)=>x+','+y,xy=k=>k.split(',').map(Number),top=a=>a[a.length-1];
const dist=(a,b)=>{const [x,y]=xy(a),[u,v]=xy(b);return [Math.abs(x-u),Math.abs(y-v)]};
const validKey=k=>typeof k==='string'&&/^-?\d+,-?\d+$/.test(k)&&xy(k).every(Number.isSafeInteger)&&key(...xy(k))===k;
export const layouts=['기본','계단','십자','빗살','쌍구멍','언덕','고리'].map((name,i)=>({name,rows:[['1111','1111','1111','1111'],['1100','1111','1111','1111','0011'],['01110','11111','11111','01110'],['10101','11111','11111','10101'],['11111','10101','10101','11111'],['01110','01110','11111','11111'],['01111','11101','11101','01111']][i]}));
export const seaNames={whale:'고래',shark:'상어',dolphin:'돌고래',octopus:'문어',manta:'만타가오리'};
export const skyNames={eagle:'독수리',owl:'올빼미',buzzard:'말똥가리'};
export const expansionText={dolphin:'일반 포식 거리와 먹이 조건을 따르되 포식자 더미를 먹잇감 아래에 넣는다.',octopus:'단독 육지 카드 하나를 제거하고 그 능력을 처리한다.',manta:'다음 포식자의 능력을 막는다.',eagle:'동물이 9개 이하일 때 직선으로 연속된 세 더미를 무작위 재배치한다.',owl:'3장 이상 더미를 섞어 한 장만 남긴다.',buzzard:'다음 포식자 세 마리는 홀수여야 한다.'};
function shuffled(a,rng){a=a.slice();for(let i=a.length-1;i>0;i--){const j=rng.int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function random(s,n){s.random=(Math.imul(s.random??1,1664525)+1013904223)>>>0;return Math.floor(s.random/4294967296*n)}
export function newGame({rng,players=[{seat:0}],seaCount=2,layout=0,friendly=false,tough=0}){
 const pattern=layouts[layout];if(!pattern||![0,1,2].includes(seaCount))throw Error('invalid setup');
 const spaces=pattern.rows.flatMap((row,y)=>[...row].flatMap((v,x)=>v==='1'?[key(x,y)]:[]));
 const cards=Array.from({length:16},(_,i)=>i);for(let i=15;i>0;i--){const j=rng.int(i+1);[cards[i],cards[j]]=[cards[j],cards[i]]}
 if(!Number.isInteger(tough)||tough<0||tough>3)throw Error('invalid sky count');
 const sea=(friendly?shuffled(Object.keys(seaNames),rng):seaCount===1?shuffled(['whale','shark'],rng):['whale','shark']).slice(0,seaCount);
 const sky=tough?shuffled(Object.keys(skyNames),rng).slice(0,tough):[];
 return {v:1,seat:players[0]?.seat??0,board:Object.fromEntries(cards.map((n,i)=>[spaces[i],[n]])),sea,seaTotal:sea.length,layout,friendly,tough,sky,skyTotal:sky.length,buzzard:0,manta:false,random:tough?rng.int(4294967296):1,discard:[],next:[],pending:[],turn:0,ended:false};
}
export function bounds(s,pad=0){const p=Object.keys(s.board).map(xy);if(!p.length)return {x:-pad,y:-pad,width:1+pad*2,height:1+pad*2};const xs=p.map(a=>a[0]),ys=p.map(a=>a[1]);return {x:Math.min(...xs)-pad,y:Math.min(...ys)-pad,width:Math.max(...xs)-Math.min(...xs)+1+pad*2,height:Math.max(...ys)-Math.min(...ys)+1+pad*2}}
function canEat(s,a,b,sea=false){
 if(a===b||!s.board[a]||!s.board[b])return false;
 const n=top(s.board[a]),m=top(s.board[b]),d=n-m,[dx,dy]=dist(a,b),ns=sea?[]:s.next;
 if((s.buzzard||0)>0&&n%2===0)return false;
 if(d<1||(sea!=='shark'&&d>3)||ns.includes(14)&&d!==1||ns.includes(15)&&n===15)return false;
 if(ns.includes(9)&&(dx!==1||dy!==1))return false;
 if(ns.includes(10)){if(dx+dy!==2||dx&&dy)return false;const [x,y]=xy(a),[u,v]=xy(b);if(!s.board[key((x+u)/2,(y+v)/2)])return false}
 if(ns.includes(12)&&dx+dy!==2)return false;
 return ns.some(n=>[9,10,12].includes(n))||dx+dy===1;
}
function eatMoves(s,sea=false){const ks=Object.keys(s.board),out=[];for(const a of ks)for(const b of ks)if(canEat(s,a,b,sea))out.push({kind:sea||'eat',a,b});return out}
function movement(n,at){if(n===1)return {kind:'move',min:1,max:3};if(n===2)return {kind:'move',min:1,max:1,remaining:2,used:[]};if(n===3)return {kind:'move',min:1,max:2};if(n===5)return {kind:'move',min:2,max:2};if(n===6)return {kind:'move',any:true,only:6};if(n===11)return {kind:'move',min:1,max:1,only:11};if(n===4)return {kind:'discard'};if(n===7)return {kind:'swap'};return null}
function canMove(s,p,a,b){if(!s.board[a]||s.board[b]||!validKey(b)||a===b)return false;const n=top(s.board[a]);if(p.only!==undefined&&p.only!==n||p.used?.includes(n))return false;const [x,y]=dist(a,b),d=x+y;return p.any||d>=p.min&&d<=p.max}
function moveChoices(s,p){const out=[];for(const a of Object.keys(s.board)){const [x,y]=xy(a);let dest=new Set();if(p.any){for(const k of Object.keys(s.board)){const [u,v]=xy(k);for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)dest.add(key(u+i,v+j))}}else{for(let i=-p.max;i<=p.max;i++)for(let j=-p.max;j<=p.max;j++)dest.add(key(x+i,y+j))}for(const b of dest)if(canMove(s,p,a,b))out.push({kind:'move',a,b})}return out}
function eagleMoves(s){if(Object.keys(s.board).length>9)return [];const out=[];for(const a of Object.keys(s.board)){const [x,y]=xy(a);for(const [dx,dy] of [[1,0],[0,1]]){const b=key(x+dx,y+dy),c=key(x+2*dx,y+2*dy);if(s.board[b]&&s.board[c])out.push({kind:'eagle',a,b,c})}}return out}
function skyMoves(s){const sky=s.sky||[];return [...(sky.includes('eagle')?eagleMoves(s):[]),...(sky.includes('owl')?Object.keys(s.board).filter(a=>s.board[a].length>=3).map(a=>({kind:'owl',a})):[]),...(sky.includes('buzzard')?[{kind:'buzzard'}]:[])]}
function effectMoves(s,p){if(p.kind==='move')return moveChoices(s,p);const ks=Object.keys(s.board);if(p.kind==='discard')return ks.filter(k=>s.board[k].length===1).map(a=>({kind:'discard',a}));if(p.kind==='swap')return ks.flatMap((a,i)=>ks.slice(i+1).map(b=>({kind:'swap',a,b})));return []}
export function legalMoves(s){
 if(s.ended)return [];const p=s.pending[0];const out=p?effectMoves(s,p):eatMoves(s);
 if(s.sea.includes('whale')&&!s.pending.some(x=>x.sea==='whale'))out.push({kind:'whale'});
 if(s.sea.includes('shark'))out.push(...eatMoves(s,'shark'));
 if(s.sea.includes('dolphin'))out.push(...eatMoves(s,'dolphin'));
 if(s.sea.includes('octopus'))out.push(...Object.keys(s.board).filter(a=>s.board[a].length===1).map(a=>({kind:'octopus',a})));
 if(s.sea.includes('manta')&&!s.manta)out.push({kind:'manta'});
 if(!p)out.push(...skyMoves(s));
 if(p&&!effectMoves(s,p).length)out.push({kind:'unavailable'});
 if(!p&&!eatMoves(s).length)out.push({kind:'end'});
 return out.map(m=>JSON.stringify(m));
}
export function isOver(s){return s.ended}
export const currentSeat=s=>s.seat;
export function applyMove(state,raw){const m=typeof raw==='string'?JSON.parse(raw):raw,p=state.pending[0];
 const arbitrary=p?.kind==='move'&&m.kind==='move'&&canMove(state,p,m.a,m.b);
 if(!arbitrary&&!legalMoves(state).includes(JSON.stringify(m)))throw Error('illegal move');
 const s=copy(state),b=s.board;
 if(m.kind==='end'){s.ended=true;return s}
 if(m.kind==='manta'){s.sea=s.sea.filter(k=>k!=='manta');s.manta=true;return s}
 if(m.kind==='octopus'){
  const n=top(b[m.a]);s.discard.push(...b[m.a]);delete b[m.a];s.sea=s.sea.filter(k=>k!=='octopus');
  // The FAQ excludes self-movement and polar bear when the card has been discarded.
  const e=[0,6,11,15].includes(n)?null:movement(n,m.a);
  if(e)s.pending.unshift(e);else if([8,9,10,12,13,14].includes(n)){const conflict=[9,10,12].includes(n)?[9,10,12]:[n];s.next=s.next.filter(v=>!conflict.includes(v));s.next.push(n)}
  return s
 }
 if(m.kind==='buzzard'){s.sky=s.sky.filter(k=>k!=='buzzard');s.buzzard=3;return s}
 if(m.kind==='owl'){const pile=b[m.a],i=random(s,pile.length);b[m.a]=[pile[i]];s.discard.push(...pile.filter((_,j)=>i!==j));s.sky=s.sky.filter(k=>k!=='owl');return s}
 if(m.kind==='eagle'){const ks=[m.a,m.b,m.c],piles=ks.map(k=>b[k]);for(let i=2;i>0;i--){const j=random(s,i+1);[piles[i],piles[j]]=[piles[j],piles[i]]}ks.forEach((k,i)=>b[k]=piles[i]);s.sky=s.sky.filter(k=>k!=='eagle');return s}
 if(m.kind==='whale'){s.sea=s.sea.filter(x=>x!=='whale');s.pending.unshift({kind:'move',any:true,sea:'whale'});return s}
 if(m.kind==='unavailable'){s.pending.shift();return s}
 if(m.kind==='move'){const n=top(b[m.a]);b[m.b]=b[m.a];delete b[m.a];const e=s.pending[0];if(e.remaining>1){e.remaining--;e.used.push(n)}else s.pending.shift();return s}
 if(m.kind==='discard'){s.discard.push(...b[m.a]);delete b[m.a];s.pending.shift();return s}
 if(m.kind==='swap'){[b[m.a],b[m.b]]=[b[m.b],b[m.a]];s.pending.shift();return s}
 const sea=m.kind==='shark'||m.kind==='dolphin',dolphin=m.kind==='dolphin',n=top(b[m.a]),prey=top(b[m.b]),old=sea?[]:s.next.slice();
 const target=old.includes(13)?m.a:m.b,from=target===m.a?m.b:m.a;
 b[target]=dolphin?[...b[m.a],...b[m.b]]:[...b[m.b],...b[m.a]];delete b[from];
 if(sea){s.sea=s.sea.filter(x=>x!==m.kind);s.next=[]}else{s.next=[];s.turn++}
 if(s.buzzard>0)s.buzzard--;
 const suppressed=s.manta;s.manta=false;
 if(old.includes(8)&&n-prey===1)s.pending.push({kind:'discard'});
 if(!suppressed){const e=movement(n,target);if(e&&!(dolphin&&[6,11].includes(n)))s.pending.push(e);else if([8,9,10,12,13,14,15].includes(n))s.next.push(n);}
 return s
}
export function botChoose(s,t,rng){const a=legalMoves(s),preferred=a.filter(x=>JSON.parse(x).kind!=='end');const q=preferred.length?preferred:a;return {move:q[rng.int(q.length)],reason:'random'}}
export function result(s){const left=Object.keys(s.board).length,won=left<=3&&!(s.sky||[]).length&&!(s.buzzard>0);return {ranking:[{seat:s.seat,rank:1,score:16-left}],coop:{won,score:16-left},summary:!won?'실패':left===1?'생태계 전문가':left===2?'중매 전문가':left===3?'섬 인턴':'실패',detail:{remaining:left,turn:s.turn,seaUsed:(s.seaTotal??2)-s.sea.length,skyRemaining:(s.sky||[]).length+(s.buzzard>0?1:0)}}}
export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result};
