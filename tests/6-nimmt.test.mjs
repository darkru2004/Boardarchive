import mod from '../games/six-nimmt/6-nimmt.js';
import { makeRng } from '../sdk/core/rng.js';

const assert=(v,msg)=>{if(!v)throw Error(msg)};
const eq=(a,b,msg)=>assert(JSON.stringify(a)===JSON.stringify(b),msg+': '+JSON.stringify(a)+' != '+JSON.stringify(b));
const players=n=>Array.from({length:n},(_,seat)=>({seat,human:false,characterId:null}));
function fixture(rows,card){const s=mod.newGame({players:players(2),rng:makeRng(1)});s.rows=rows.map(r=>r.slice());s.phase='resolve';s.queue=[{seat:0,card},{seat:1,card:104}];s.chosen=[card,104];return s}
const rng=makeRng(2);
{
 const s=fixture([[12],[37],[43],[58]],44);
 eq(mod.legalMoves(s),[{type:'place',row:2}],'가장 가까운 작은 끝');
 mod.applyMove(s,{type:'place',row:2},rng);eq(s.rows[2],[43,44],'배치');
}
{
 const s=fixture([[1,2,5,10,11],[40],[60],[90]],12);
 mod.applyMove(s,{type:'place',row:0},rng);
 eq(s.rows[0],[12],'여섯 번째 카드만 남음');
 eq(s.piles[0],[1,2,5,10,11],'다섯 장 회수');
 eq(s.last.points,12,'벌점 합산');
}
{
 const s=fixture([[55],[10],[15],[44]],1);
 eq(mod.legalMoves(s),[0,1,2,3].map(row=>({type:'place',row})),'작은 카드 줄 선택');
 mod.applyMove(s,{type:'place',row:0},rng);eq(s.last.points,7,'55는 7점');
}
{
 const s=mod.newGame({players:players(4),rng:makeRng(8)});
 const cards=s.hands.map(h=>h[h.length-1]);
 for(let i=0;i<4;i++)mod.applyMove(s,{type:'choose',card:cards[i]},rng);
 eq(s.queue.map(x=>x.card),cards.slice().sort((a,b)=>a-b),'공개 후 오름차순');
}
{
 const s=mod.newGame({players:players(4),rng:makeRng(19)});
 const c=JSON.parse(JSON.stringify(s));c.hands[1]=c.hands[2].slice();c.chosen[1]=99;
 const a=mod.botChoose(s,{skill:8,risk:5},makeRng(44),{seat:0});
 const b=mod.botChoose(c,{skill:8,risk:5},makeRng(44),{seat:0});
 eq(a,b,'봇은 남의 손패 및 비공개 선택을 참조하지 않음');
}
{
 const s=fixture([[20],[40],[60],[80]],10);
 s.queue=[{seat:0,card:10}];s.trick=10;s.scores=[63,0];
 mod.applyMove(s,{type:'place',row:0},rng);
 assert(mod.isOver(s),'66점 도달 후 라운드 종료');eq(s.scores,[66,0],'라운드 벌점 반영');eq(mod.result(s).ranking[0].seat,1,'최저 벌점 승리');
}
function run(n,seed){const rng=makeRng(seed),s=mod.newGame({players:players(n),rng});let steps=0;while(!mod.isOver(s)){assert(++steps<5000,'무한 루프');const seat=mod.currentSeat(s);const choice=mod.botChoose(s,{skill:1+(seat*3)%10,risk:seat%10+1},rng,{seat});assert(mod.legalMoves(s).some(m=>JSON.stringify(m)===JSON.stringify(choice.move)),'불법 봇 수');mod.applyMove(s,choice.move,rng);assert(s.rows.every(r=>r.length<=5&&r.every((v,i)=>!i||r[i-1]<v)),'줄 불변식');eq(s,JSON.parse(JSON.stringify(s)),'JSON 상태');}return JSON.stringify(mod.result(s))}
const checks=[];for(let n=2;n<=10;n++){for(let i=0;i<200;i++)run(n,n*10000+i);eq(run(n,42),run(n,42),'시드 재현');checks.push({players:n,passed:200})}

console.log('젝스님트 6개 규칙 검사 + 인원별 200판 통과', checks);
