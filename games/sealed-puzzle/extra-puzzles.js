import {full,fit,move,transform,dimensions} from './transforms.js';
const card=(id,x,y,extra={})=>fit({...full(id,x,y),...extra});
const puzzle=(id,title,goal,hint,ops,cards,answer=true,theme='storybook',answerLength=3)=>({id,title,goal,hint,ops,cards,answer,theme,answerLength});
const a=(x=240,y=300)=>card('a',x,y),b=(x=760,y=850,extra={})=>card('b',x,y,extra);
export const EXTRA=[
 puzzle('p09','열쇠 구멍','구멍판의 모서리 표식을 원본 카드와 맞춰라. 구멍에 드러난 수를 위에서 아래로 읽어라.',['구멍판은 종이보다 위에 놓아야 한다.','금색 삼각형의 방향을 맞춘다.','세 구멍에서 읽힌 수만 사용한다.'],['rotate','lower'],[a(),b(760,850,{mode:'mask',rotation:180})]),
 puzzle('p10','붉은 렌즈','붉은 렌즈를 암호 위에 놓아 방해선을 지워라. 남은 수를 위에서 아래로 읽어라.',['붉은 선과 푸른 선이 섞여 있다.','붉은 투명판을 흰 암호 영역 전체에 겹친다.','붉은 선이 배경과 같아지고 어두운 선만 남는다.'],['rotate','lower'],[a(),b(760,850,{mode:'transparent'})],true,'noir'),
 puzzle('p11','가장자리 인쇄','세 카드의 가장자리 표식을 이어 두 경계에서 완성되는 수를 왼쪽부터 읽어라.',['시작과 끝 표식을 찾는다.','같은 모양의 표식끼리 붙인다.','각 카드 경계의 반쪽 숫자가 한 숫자가 된다.'],['rotate'],[card('a',760,300),card('b',200,850,{rotation:180}),card('c',500,420)],true,'storybook',2),
 puzzle('p12','거꾸로 인쇄된 필름','투명 필름의 글씨가 거울처럼 거꾸로 인쇄되어 있다. 반대쪽에서 읽을 수 있게 뒤집고 받침 카드와 표식을 맞춰라.',['종이를 뒤집는 것이 아니라 필름의 반대쪽을 본다.','필름 뒷면의 금색 화살표를 받침의 화살표와 맞춘다.','겹친 상태에서 정상 방향의 수를 읽는다.'],['flip','rotate','lower'],[a(),b(760,850,{mode:'transparent'})]),
 puzzle('p13','접힌 인쇄선','접을 수 있는 종이를 가로로 접고 기록 카드의 윗부분에 붙여 세 개의 끊긴 숫자를 완성하라.',['접을 수 있는 종이에 가로 점선이 있다.','접힌 종이의 아래 경계가 기록 카드의 가운데 선과 만난다.','세 숫자는 왼쪽에서 오른쪽으로 읽는다.'],['fold-h','rotate','lower'],[a(),b()]),
 puzzle('p14','이중 봉인','두 구멍판을 원본 카드와 정확히 겹쳐라. 두 판 모두에서 통과하는 숫자 세 개를 위에서 아래로 읽어라.',['구멍 하나로는 너무 많은 수가 보인다.','두 구멍판 모두 원본 카드 위에 놓는다.','공통으로 열린 구멍만 읽는다.'],['rotate','lower'],[card('a',500,280),card('b',180,850,{mode:'mask'}),card('c',820,850,{mode:'mask',rotation:180})],true,'noir'),
 puzzle('p15','네 조각 문양','네 장을 2×2로 배열해 안쪽의 잘린 색·도형을 모두 이어 하나의 장식판을 완성하라.',['네 카드 바깥 모서리에는 서로 다른 모서리 장식이 있다.','잘린 반쪽 도형과 무늬가 같은 쪽을 연결한다.','완성된 사각형을 확인한다.'],['rotate'],[card('a',760,850,{rotation:180}),card('b',220,260,{rotation:90}),card('c',760,260,{rotation:270}),card('d',220,850,{rotation:180})],false),
 puzzle('p16','별자리 항로','투명 항로를 관측 카드에 겹쳐 출발점에서 화살표 방향으로 별 세 개를 따라가라.',['관측 카드와 투명판의 북쪽 표식을 맞춘다.','출발점에서 꺾인 선을 따라간다.','선이 만나는 세 별의 수만 읽는다.'],['rotate','lower'],[a(),b(760,850,{mode:'transparent',rotation:180})]),
 puzzle('p17','미끄러지는 창','구멍판을 옆으로 밀어 삼각형 표시를 맞춰라. 카드 외곽은 맞지 않아도 된다. 열린 세 칸의 수를 읽어라.',['이번에는 카드 중심끼리 맞추는 것이 아니다.','구멍판 왼쪽의 삼각형과 원본 중앙의 삼각형을 겹친다.','원본 밖으로 나온 부분은 무시한다.'],['rotate','lower'],[a(),b(760,850,{mode:'mask'})]),
 puzzle('p18','방향의 약속','명령 카드의 조건에 맞춰 세 방향 카드를 오른쪽에 세로로 놓아라. 화살표 끝의 수를 위에서 아래로 읽어라.',['세 카드에는 각각 다른 도형이 있다.','명령 카드에서 위에서 아래로 도형 순서와 화살표 방향을 확인한다.','회전 후 위쪽을 향하는 인쇄 숫자가 아니라 화살표 끝의 숫자를 읽는다.'],['rotate'],[card('a',500,250),card('b',180,850),card('c',500,850),card('d',820,850)],true,'noir'),
 puzzle('p19','사라진 치수','투명 자의 0을 세 선의 시작점에 맞춰 길이를 재라. 위에서 아래로 세 자리 수를 읽어라.',['길이의 단위는 눈금 한 칸이다.','투명 자의 0선과 원본의 세 선 시작점을 겹친다.','각 선의 오른쪽 끝이 닿는 눈금 번호를 읽는다.'],['rotate','lower'],[a(),b(760,850,{mode:'transparent',rotation:180})]),
 puzzle('p20','잘못 묶인 반쪽','한 장의 문서를 둘로 자르고 두 반쪽의 좌우 위치를 바꿔라. 가운데 경계에서 완성되는 숫자를 읽어라.',['가운데 점선은 절단선이다.','왼쪽 반쪽을 오른쪽으로, 오른쪽 반쪽을 왼쪽으로 보낸다.','외곽에 있던 숫자 반쪽을 가운데에서 연결한다.'],['split','rotate'],[card('a',500,600)])
];
export const DATA={
 p09:{grid:[8,1,5,4,6,2,9,3,7],holes:[0,4,8]},
 p10:{code:'493',noise:'826'},
 p11:{code:'64',order:['a','c','b']},
 p12:{code:'275'},
 p13:{code:'831'},
 p14:{grid:[3,8,4,9,2,7,1,6,5],holes1:[0,1,3,4,7,8],holes2:[0,2,4,5,6,8]},
 p15:{edges:{a:{E:'circle',S:'star'},b:{W:'circle',S:'triangle'},c:{N:'star',E:'diamond'},d:{N:'triangle',W:'diamond'}}},
 p16:{grid:[5,1,8,4,7,2,9,3,6],route:[0,4,7]},
 p17:{grid:[8,4,6,2,9,3,5,1,7],holes:[0,3,6],shift:80},
 p18:{order:['c','d','b'],rotations:{b:180,c:90,d:270},digits:{b:6,c:2,d:9},symbols:{b:'●',c:'◆',d:'▲'}},
 p19:{lengths:[3,7,5]},
 p20:{code:'519'}
};
const near=(x,y,t=26)=>Math.abs(x-y)<=t;
const at=(a,b,dx=0,dy=0)=>a&&b&&near(b.x-a.x,dx)&&near(b.y-a.y,dy);
const flat=(c,r=0,face='front')=>!!c&&c.part===null&&c.fold==='none'&&c.rotation===r&&c.face===face;
const row=(cs)=>cs.every(Boolean)&&cs.slice(1).every((c,i)=>at(cs[i],c,300,0));
const above=(s,a,b)=>s.cards.indexOf(b)>s.cards.indexOf(a);
const lens=(s,a,b,dx=0,dy=0,face='front')=>flat(a)&&flat(b,0,face)&&at(a,b,dx,dy)&&above(s,a,b);
export function extraCheck(p,s){
 const get=id=>s.cards.find(c=>c.id===id),a=get('a'),b=get('b'),c=get('c'),d=get('d'),data=DATA[p.id];let arranged=false,expected='';
 switch(p.id){
 case 'p09':arranged=lens(s,a,b);expected=data.holes.map(i=>data.grid[i]).join('');break;
 case 'p10':arranged=lens(s,a,b);expected=data.code;break;
 case 'p11':arranged=[a,c,b].every(x=>flat(x))&&row([a,c,b]);expected=data.code;break;
 case 'p12':arranged=lens(s,a,b,0,0,'back');expected=data.code;break;
 case 'p13':arranged=flat(a)&&b?.fold==='horizontal'&&b.rotation===0&&b.face==='front'&&at(a,b,0,-105)&&above(s,a,b);expected=data.code;break;
 case 'p14':arranged=lens(s,a,b)&&lens(s,a,c);expected=data.holes1.filter(i=>data.holes2.includes(i)).map(i=>data.grid[i]).join('');break;
 case 'p15':arranged=[a,b,c,d].every(x=>flat(x))&&at(a,b,300,0)&&at(a,c,0,420)&&at(b,d,0,420)&&at(c,d,300,0);break;
 case 'p16':arranged=lens(s,a,b);expected=data.route.map(i=>data.grid[i]).join('');break;
 case 'p17':arranged=lens(s,a,b,data.shift,0);expected=[1,4,7].map(i=>data.grid[i]).join('');break;
 case 'p18':{const order=data.order.map(get);arranged=flat(a)&&order.every(x=>flat(x,data.rotations[x.base]))&&order.every(x=>x.x-a.x>=420)&&order.slice(1).every((x,i)=>{const [,h]=dimensions(order[i]),[,v]=dimensions(x);return at(order[i],x,0,(h+v)/2);});expected=data.order.map(id=>data.digits[id]).join('');break;}
 case 'p19':arranged=lens(s,a,b);expected=data.lengths.join('');break;
 case 'p20':{const left=get('a.1'),right=get('a.0');arranged=!!left&&!!right&&s.cards.length===2&&left.rotation===0&&right.rotation===0&&at(left,right,150,0);expected=data.code;break;}
 }return {arranged:!!arranged,expected};
}
// Actual user actions for test harness only.
const m=(id,x,y)=>['move',id,x,y],o=(id,op,n=1)=>['op',id,op,n];
export const PLANS={
 p09:[o('b','rotate',2),m('a',500,600),m('b',500,600)],
 p10:[m('a',500,600),m('b',500,600)],
 p11:[o('b','rotate',2),m('a',200,600),m('c',500,600),m('b',800,600)],
 p12:[o('b','flip'),m('a',500,600),m('b',500,600)],
 p13:[o('b','fold-h'),m('a',500,600),m('b',500,490)],
 p14:[o('c','rotate',2),m('a',500,600),m('b',500,600),m('c',500,600)],
 p15:[o('a','rotate',2),o('b','rotate',3),o('c','rotate'),o('d','rotate',2),m('a',350,350),m('b',650,350),m('c',350,770),m('d',650,770)],
 p16:[o('b','rotate',2),m('a',500,600),m('b',500,600)],
 p17:[m('a',450,600),m('b',530,600)],
 p18:[o('c','rotate'),o('d','rotate',3),o('b','rotate',2),m('a',500,250),m('c',210,800),m('d',630,800),m('b',850,800)],
 p19:[o('b','rotate',2),m('a',500,600),m('b',500,600)],
 p20:[o('a','split'),m('a.1',420,600),m('a.0',570,600)]
};
// P18 uses two landscape cards and one portrait: 1140 units cannot fit a 1000-unit table.
// Keep one landscape card, two portrait cards: 1020 > 1000; instead use a vertical column.
PLANS.p18=[o('c','rotate'),o('d','rotate',3),o('b','rotate',2),m('a',150,250),m('c',650,150),m('d',650,450),m('b',650,810)];
export function extraReference(p){let s={version:2,setup:p.id,theme:p.theme,cards:p.cards.map(c=>({...c}))};for(const [kind,id,x,y] of PLANS[p.id]){if(kind==='move')s=move(s,id,x,y);else for(let i=0;i<y;i++)s=transform(s,id,x);}return {s,answer:extraCheck(p,s).expected};}
