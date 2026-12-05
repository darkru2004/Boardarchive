// Original research puzzles; no scenario, legacy recipes, or asset IDs are changed.
import {full,transform,move,restoreLab,dimensions,localToWorld} from './transforms.js';
import {EXTRA,extraCheck,extraReference} from './extra-puzzles.js';
const make=(id,x,y,extra={})=>({...full(id,x,y),...extra});
const plain=(id,x,y)=>make(id,x,y);
const row=(x=180,y=800)=>[x,y];
export const CATALOG=Object.freeze([
 {id:'p01',title:'투명 해독 카드',theme:'storybook',goal:'두 장의 표시를 맞춰 완성되는 세 자리 수를 읽어라.',hint:['두 카드에 같은 위치의 작은 기준 표시가 있다.','투명 카드를 뒤집지 말고 회전해 기준 표시를 맞춰 보자.','위에서 아래로 완성된 숫자를 읽는다.'],ops:['rotate','lower'],answer:true,cards:[plain('a',220,300),make('b',760,860,{mode:'transparent',rotation:180})]},
 {id:'p02',title:'접힌 비밀',theme:'storybook',goal:'종이의 오른쪽 반을 접어 왼쪽의 표시와 이어라. 나타나는 세 자리 수를 읽어라.',hint:['카드 앞면의 점선을 관찰한다.','오른쪽 반의 뒷면이 왼쪽으로 반사된다.','세로 접힌 카드의 위에서 아래로 읽는다.'],ops:['fold-v','fold-h','rotate'],answer:true,cards:[plain('a',500,570)]},
 {id:'p03',title:'찢어진 증거',theme:'storybook',goal:'두 조각의 절단면과 인쇄선을 맞추어 문서를 복원하고 숫자를 읽어라.',hint:['종이의 위아래와 선의 흐름을 비교한다.','조각을 회전하여 절단면을 맞춘다.','가운데 숫자의 양쪽이 이어진 뒤 복원한다.'],ops:['rotate','join','split'],answer:true,cards:[make('a.0',220,280,{base:'a',part:0,rotation:180}),make('a.1',730,850,{base:'a',part:1,rotation:90})]},
 {id:'p04',title:'연결된 지도',theme:'storybook',goal:'출발점에서 도착점까지 길이 끊기지 않도록 지도 네 장을 이어라.',hint:['각 카드의 경계까지 이어진 길을 본다.','출발 카드의 길은 오른쪽, 다음 길은 아래로 이어진다.','같은 방향으로 만나는 경계끼리 붙인다.'],ops:['rotate','lower'],answer:false,cards:[make('a',230,260,{rotation:90}),make('b',770,280,{rotation:180}),make('c',220,900,{rotation:180}),make('d',760,880,{rotation:90})]},
 {id:'p05',title:'회전 암호판',theme:'storybook',goal:'렌즈의 별을 황동판의 별과 일치시킨 다음 화살표 ①②③가 가리키는 수를 읽어라.',hint:['두 카드의 중심을 겹친다.','투명 카드의 별은 숫자가 아닌 방향을 정한다.','화살표 순서대로 원의 바깥쪽 숫자를 읽는다.'],ops:['rotate','lower'],answer:true,cards:[plain('a',240,300),make('b',750,830,{mode:'transparent'})]},
 {id:'p06',title:'뒤집힌 관계',theme:'storybook',goal:'앞면의 연결 표식으로 세 장의 순서를 찾고, 위치를 유지한 채 뒤집어 숫자를 읽어라.',hint:['검은 출발점부터 양쪽 가장자리의 표식을 비교한다.','동일한 모양끼리 이어 놓는다.','세 장을 제자리에서 모두 뒤집고 왼쪽부터 읽는다.'],ops:['flip','rotate'],answer:true,cards:[plain('a',750,300),plain('b',180,800),plain('c',500,480)]},
 {id:'p07',title:'모순된 증거',theme:'noir',goal:'기록 카드와 진술을 대조하라. 진술 세 장을 이른 시각부터 한 줄로 놓고, 불가능한 진술의 인장을 입력하라.',hint:['나래의 시각이 정해져 있다.','도윤은 나래보다 먼저, 민수는 나래보다 나중이다.','문이 열린 시각과 실내에서 했다는 행동을 대조한다.'],ops:['rotate'],answer:true,cards:[plain('a',500,250),plain('b',180,850),plain('c',500,850),plain('d',820,850)]},
 {id:'p08',title:'해독 도구',theme:'noir',goal:'전문 카드의 기호를 해독표에서 좌표로 바꾸고, 격자 카드에서 세 자리 수를 찾아라.',hint:['기호마다 행과 열이 하나씩 대응한다.','기호 순서대로 좌표를 적어 본다.','격자에서 행을 먼저, 열을 나중에 찾는다.'],ops:['rotate','flip'],answer:true,cards:[plain('a',180,300),plain('b',500,300),make('c',790,850,{rotation:180})]}
 ,...EXTRA
]);
export const getPuzzle=id=>CATALOG.find(p=>p.id===id);
export const baseIds=p=>[...new Set(p.cards.map(c=>c.base))];
export const initialPuzzle=p=>({version:2,setup:p.id,theme:p.theme,cards:p.cards.map(c=>({...c}))});
export function restorePuzzle(p,raw){return restoreLab(raw,p.id,p.theme,baseIds(p));}
export function act(p,s,id,op){return p.ops.includes(op)?transform(s,id,op):s;}
export const DIGITS={0:[0,1,2,3,4,5],1:[1,2],2:[0,1,6,4,3],3:[0,1,6,2,3],4:[5,6,1,2],5:[0,5,6,2,3],6:[0,5,6,4,2,3],7:[0,1,2],8:[0,1,2,3,4,5,6],9:[0,1,2,3,5,6]};
export const OVERLAY='582',FOLD='346',TORN='729',DIAL=[4,7,2,9],DIAL_ORDER=[0,1,3],CHAIN={a:{left:'START',right:'circle',digit:8},b:{left:'star',right:'END',digit:6},c:{left:'circle',right:'star',digit:1}};
export const TIMES={a:{unlock:20},b:{name:'나래',time:15,inside:false,seal:'2'},c:{name:'도윤',time:5,inside:true,seal:'7'},d:{name:'민수',time:25,inside:true,seal:'4'}};
export const GRID=[[6,1,8],[4,9,3],[7,2,5]],CIPHER=['moon','leaf','star'],LOOKUP={moon:[2,3],leaf:[1,2],star:[3,1]};
const near=(a,b,t=28)=>Math.abs(a-b)<=t;
const same=(a,b)=>a&&b&&near(a.x,b.x)&&near(a.y,b.y);
const flat=c=>c&&c.part===null&&c.fold==='none'&&c.rotation===0;
const front=c=>flat(c)&&c.face==='front';
const adjacency=(a,b,dx,dy,t=28)=>a&&b&&near(b.x-a.x,dx,t)&&near(b.y-a.y,dy,t);
const horizontal=(cards)=>cards.every(c=>flat(c))&&cards.slice(1).every((c,i)=>adjacency(cards[i],c,300,0,32));
const DIRS=['N','E','S','W'],VECT={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]};
export const MAP={a:['W','E'],b:['W','S'],c:['E','S'],d:['N','W']};
const rotatePort=(port,rot)=>DIRS[(DIRS.indexOf(port)+rot/90)%4];
export function mapConnected(s){
 const cards=s.cards;if(cards.length!==4||cards.some(c=>c.part!==null||c.fold!=='none'||c.face!=='front'))return false;
 // Every route tile must occupy a distinct physical area (allow only tiny edge-placement tolerance).
 for(let i=0;i<cards.length;i++)for(let j=i+1;j<cards.length;j++){const a=cards[i],b=cards[j],[w,h]=dimensions(a),[bw,bh]=dimensions(b);if((w+bw)/2-Math.abs(a.x-b.x)>28&&(h+bh)/2-Math.abs(a.y-b.y)>28)return false;}
 const start=cards.find(c=>c.base==='a'),end=cards.find(c=>c.base==='c');
 if(!start||!end)return false;
 const ports=c=>MAP[c.base].map(p=>rotatePort(p,c.rotation));
 const neighbors=(c,dir)=>cards.filter(b=>b!==c&&ports(b).includes(DIRS[(DIRS.indexOf(dir)+2)%4])).filter(b=>{const [w,h]=dimensions(c),[bw,bh]=dimensions(b),[vx,vy]=VECT[dir];return adjacency(c,b,vx*(w+bw)/2,vy*(h+bh)/2);});
 // Start and end are marked boundary terminals, not ordinary neighboring ports.
 let card=start,enter=ports(start)[0],seen=new Set();
 if(neighbors(start,enter).length)return false;
 while(card&&!seen.has(card.id)){
  seen.add(card.id);const out=ports(card).find(p=>p!==enter);if(!out)return false;
  if(card===end)return out===ports(end)[1]&&seen.size===4&&!neighbors(card,out).length;
  const next=neighbors(card,out);if(next.length!==1)return false;
  enter=DIRS[(DIRS.indexOf(out)+2)%4];card=next[0];
 }
 return false;
}
export function check(p,s,input=''){
 const a=s.cards.find(c=>c.id==='a'),b=s.cards.find(c=>c.id==='b'),c=s.cards.find(c=>c.id==='c'),d=s.cards.find(c=>c.id==='d');
 const top=s.cards.at(-1);
 let arranged=false,expected='';
 if(p.id==='p01'){arranged=front(a)&&front(b)&&b.mode==='transparent'&&same(a,b)&&s.cards.indexOf(b)>s.cards.indexOf(a);expected=OVERLAY;}
 else if(p.id==='p02'){arranged=a?.fold==='vertical'&&a.face==='front'&&a.rotation===0;expected=FOLD;}
 else if(p.id==='p03'){arranged=front(a)&&s.cards.length===1;expected=TORN;}
 else if(p.id==='p04'){arranged=mapConnected(s);}
 else if(p.id==='p05'){arranged=front(a)&&b?.part===null&&b.fold==='none'&&b.face==='front'&&b.rotation===90&&b.mode==='transparent'&&same(a,b)&&s.cards.indexOf(b)>s.cards.indexOf(a);expected=DIAL_ORDER.map(i=>DIAL[(i+1)%4]).join('');}
 else if(p.id==='p06'){const cards=[a,c,b];arranged=cards.every(x=>x?.face==='back')&&horizontal(cards);expected=cards.every(Boolean)?cards.map(x=>CHAIN[x.base].digit).join(''):'';}
 else if(p.id==='p07'){const order=[c,b,d];arranged=front(a)&&order.every(front)&&horizontal(order)&&order.every(x=>x.y-a.y>=420);expected=Object.values(TIMES).find(x=>x.inside&&x.time<TIMES.a.unlock).seal;}
 else if(p.id==='p08'){arranged=[a,b,c].every(front);expected=CIPHER.map(k=>{const [r,col]=LOOKUP[k];return GRID[r-1][col-1];}).join('');}
 else if(p.id>='p09'){({arranged,expected}=extraCheck(p,s));}
 return {ok:!!arranged&&(!p.answer||String(input).trim()===expected),arranged:!!arranged};
}
// Canonical solution is test-only guidance, never called by the player UI.
export function reference(p){
 if(p.id>='p09')return extraReference(p);
 let s=initialPuzzle(p),answer='';
 const at=(id,x,y)=>{s=move(s,id,x,y);};
 const op=(id,o)=>{s=act(p,s,id,o);};
 switch(p.id){
 case 'p01':op('b','rotate');op('b','rotate');at('a',500,600);at('b',500,600);answer=OVERLAY;break;
 case 'p02':op('a','fold-v');answer=FOLD;break;
 case 'p03':op('a.0','rotate');op('a.0','rotate');for(let i=0;i<3;i++)op('a.1','rotate');at('a.0',425,600);at('a.1',575,600);op('a.0','join');answer=TORN;break;
 case 'p04':for(let i=0;i<3;i++)op('a','rotate');for(let i=0;i<2;i++)op('b','rotate');for(let i=0;i<2;i++)op('c','rotate');for(let i=0;i<3;i++)op('d','rotate');at('a',350,350);at('b',650,350);at('d',650,770);at('c',350,770);break;
 case 'p05':op('b','rotate');at('a',500,600);at('b',500,600);answer=DIAL_ORDER.map(i=>DIAL[(i+1)%4]).join('');break;
 case 'p06':for(const id of ['a','b','c'])op(id,'flip');at('a',200,600);at('c',500,600);at('b',800,600);answer='816';break;
 case 'p07':at('a',500,250);at('c',200,800);at('b',500,800);at('d',800,800);answer='7';break;
 case 'p08':op('c','rotate');op('c','rotate');answer=CIPHER.map(k=>{const [r,c]=LOOKUP[k];return GRID[r-1][c-1];}).join('');break;
 }return {s,answer};
}
