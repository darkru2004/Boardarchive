import {highwaySetup,nextHighwayTurn,itemMoves,useItem,beginSettlement,settlementMoves,resolveMove,settlementPositions,publicHighway,directions} from './cant-stop-highway.js';
// Pure Can't Stop rules. No DOM, assets or global randomness.
export const meta={id:'cant-stop',name:'캔트 스탑',version:'0.2.0',compatVersion:1,players:[2,3,4,5,6]};
export const columns=Array.from({length:11},(_,i)=>i+2);
export const height=n=>13-2*Math.abs(n-7);
export function pairings(d){return [[d[0]+d[1],d[2]+d[3]],[d[0]+d[2],d[1]+d[3]],[d[0]+d[3],d[1]+d[2]]];}
export function newGame({players,options={},rng}){
 const n=players.length,mode=options.mode==null||options.mode==='base'?(n>4?'extended':'classic'):options.mode;
 if(!['classic','long','quick','extended','highway'].includes(mode)||n<2||n>6||(n>4&&mode!=='extended'))throw Error('Unsupported mode/player count');
 const s={mode,players:players.map((p,i)=>({seat:i})),progress:players.map(()=>Array(13).fill(0)),claimed:Array(13).fill(null),active:{},seat:rng.int(n),phase:'roll',dice:[],target:mode==='quick'||n>4?2:mode==='long'?n===2?5:n===3?4:3:3,noRest:mode!=='highway'&&!!options.noRest,jump:mode!=='highway'&&!!options.jump,serial:0,turn:0,last:null,winner:null};
 if(mode==='highway')s.highway=highwaySetup(n,rng,options);return s;
}
export const currentSeat=s=>s.phase==='over'?null:s.seat;
export const isOver=s=>s.phase==='over';
function step(s,a,n){
 if(s.claimed[n]!==null)return null;
 if(!Object.hasOwn(a,n)&&Object.keys(a).length>=(s.highway?.limit??3))return null;
 let p=a[n]??s.progress[s.seat][n];
 if(p>=height(n))return null;
 p++;
 if(s.jump)while(p<height(n)&&s.progress.some((r,i)=>i!==s.seat&&r[n]===p))p++;
 return {...a,[n]:p};
}
export function choices(s,d=s.dice){
 const found=new Map();
 for(const pair of pairings(d)){
  const paths=[];
  for(const seq of [pair,[pair[1],pair[0]]]){
   const first=step(s,s.active,seq[0]);if(!first)continue;
   const second=step(s,first,seq[1]);
   paths.push({sums:second?seq.slice().sort((a,b)=>a-b):[seq[0]],active:second??first});
  }
  const max=Math.max(0,...paths.map(p=>p.sums.length));
  for(const p of paths)if(p.sums.length===max)found.set(p.sums.join(','),p);
 }
 return [...found.values()];
}
export function canStop(s){
 return Object.keys(s.active).length>0&&(!s.noRest||!Object.entries(s.active).some(([n,p])=>p<height(+n)&&s.progress.some((r,i)=>i!==s.seat&&r[n]===p)));
}
export function legalMoves(s){
 if(isOver(s))return [];
 if(s.phase==='roll')return [{type:'roll'}];
 if(s.highway){const moves=settlementMoves(s);if(moves)return moves;}
 if(s.phase==='choose'){const c=choices(s).map(p=>({type:'climb',sums:p.sums}));return [...c,...itemMoves(s),...(!c.length?[{type:'bust'}]:[])];}
 if(s.phase==='decide')return [{type:'roll'},...(canStop(s)?[{type:'stop'}]:[])];
 throw Error('Unknown phase');
}
function endTurn(s){s.active={};s.dice=[];s.turn++;s.seat=(s.seat+1)%s.players.length;s.phase='roll';nextHighwayTurn(s);}
export function applyMove(s,m,rng){
 const key=x=>JSON.stringify([x.type,x.sums??[],x.id??null,x.index??null]);
 const legal=legalMoves(s).find(x=>key(x)===key(m??{}));if(!legal)throw Error('Illegal move');
 const seat=s.seat;s.serial++;
 if(s.highway&&s.highway.pending&&m.type!=='bank'){resolveMove(s,m,rng,pairings);s.last={...m,seat,id:s.serial};return;}
 if(m.type==='interstate'){useItem(s,m);s.last={type:'interstate',seat,dice:s.dice.slice(),id:s.serial};return;}
 if(m.type==='bust'){s.last={type:'bust',seat,dice:s.dice.slice(),id:s.serial};endTurn(s);return;}
 if(m.type==='stop'&&s.highway){beginSettlement(s);s.last={type:'resolve-start',seat,id:s.serial};return;}
 if(m.type==='roll'){
  s.dice=Array.from({length:4},()=>1+rng.int(6));
  const dice=s.dice.slice();s.phase='choose';if(s.highway)s.highway.used=0;
  if(!choices(s).length&&!itemMoves(s).length){s.last={type:'bust',seat,dice,id:s.serial};endTurn(s);}
  else s.last={type:'roll',seat,dice,id:s.serial};
 }else if(m.type==='climb'){
  const p=choices(s).find(p=>p.sums.join(',')===m.sums.join(','));
  s.active=p.active;s.phase='decide';s.last={type:'climb',seat,sums:p.sums,id:s.serial};
 }else{
  const won=[];if(m.type==='bank')s.active=settlementPositions(s);
  for(const [k,p] of Object.entries(s.active)){
   const n=+k;s.progress[seat][n]=Math.max(s.progress[seat][n],p);
   if(p===height(n)){s.claimed[n]=seat;won.push(n);for(let i=0;i<s.players.length;i++)if(i!==seat)s.progress[i][n]=0;}
  }
  s.last={type:'stop',seat,won,id:s.serial};
  if(s.claimed.filter(x=>x===seat).length>=s.target){s.winner=seat;s.phase='over';s.active={};s.dice=[];}
  else endTurn(s);
 }
}
const masks=[];
for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)for(let c=1;c<=6;c++)for(let d=1;d<=6;d++){
 let m=0;for(const p of pairings([a,b,c,d]))for(const n of p)m|=1<<n;masks.push(m);
}
const probs=new Map();
export function survival(s){
 let mask=0;const free=Object.keys(s.active).length<(s.highway?.limit??3);
 for(const n of columns)if(s.claimed[n]===null&&(Object.hasOwn(s.active,n)||free)&&(s.active[n]??s.progress[s.seat][n])<height(n))mask|=1<<n;
 if(!probs.has(mask))probs.set(mask,masks.filter(m=>m&mask).length/1296);
 return probs.get(mask);
}
function potential(s,a){
 let v=0;for(const [k,p] of Object.entries(a)){const n=+k,old=s.progress[s.seat][n];v+=(p-old)/height(n);if(p===height(n))v+=.65+Math.max(...s.progress.filter((_,i)=>i!==s.seat).map(r=>r[n]))/height(n)*.3;}
 return v;
}
export function botChoose(s,traits={},rng){
 const moves=legalMoves(s);if(moves.length<2)return {move:moves[0],reason:'forced'};
 const skill=Math.max(1,Math.min(10,Number(traits.skill??5))),risk=Math.max(0,Math.min(10,Number(traits.risk??5))),patience=Math.max(0,Math.min(10,Number(traits.patience??5))),aggression=Math.max(0,Math.min(10,Number(traits.aggression??5)));
 if(traits.random)return {move:rng.pick(moves),reason:'random'};
 if(s.phase==='resolve')return {move:moves.find(m=>m.index===0)??moves[0],reason:'resolve'};
 if(s.phase==='roundabout'){const q=s.highway.pending.current;const ds=directions(q.n,q.p);let best=-Infinity,move=moves[0];for(const m of moves){const x=ds[m.index],v=s.claimed[x.n]!==null||x.p<=0?-5:Math.min(x.p,height(x.n))/height(x.n)+(rng.next()-.5)*(11-skill)*.025;if(v>best){best=v;move=m;}}return {move,reason:'detour'};}
 if(s.phase==='hazard-check'){if(pairings(s.dice).some(a=>a.includes(s.highway.pending.current.n)))return {move:moves[0],reason:'hazard-clear'};for(const m of moves.slice(1)){const d=s.dice.slice();d[m.index]=s.highway.items[s.seat].find(t=>t.id===m.id).value;if(pairings(d).some(a=>a.includes(s.highway.pending.current.n)))return {move:m,reason:'hazard-item'};}return {move:moves[0],reason:'hazard-fail'};}
 if(s.phase==='choose'){
  let best=-Infinity,move=moves[0];
  for(const p of choices(s)){const value=potential(s,p.active)+survival({...s,active:p.active})*(.22+patience*.025)+p.sums.reduce((v,n)=>v+Math.max(...s.progress.filter((_,i)=>i!==s.seat).map(r=>r[n]))/height(n),0)*aggression*.015+(rng.next()-.5)*(11-skill)*.045;if(value>best){best=value;move={type:'climb',sums:p.sums};}}
  for(const m of moves.filter(x=>x.type==='interstate')){const d=s.dice.slice();d[m.index]=s.highway.items[s.seat].find(t=>t.id===m.id).value;const v=Math.max(-Infinity,...choices(s,d).map(p=>potential(s,p.active)+survival({...s,active:p.active})*(.22+patience*.025)))-.16;if(v>best){best=v;move=m;}}
  return {move,reason:'climb-value'};
 }
 const saved=s.claimed.filter(x=>x===s.seat).length,peaks=Object.entries(s.active).filter(([n,p])=>p===height(+n)).length;
 if(saved+peaks>=s.target)return {move:{type:'stop'},reason:'win'};
 const gain=potential(s,s.active),p=survival(s),jitter=(rng.next()-.5)*(11-skill)*.035;
 const threshold=.15+(risk-5)*.023-(patience-5)*.013+jitter;
 const roll=p*(.13+(risk-1)*.013)>(1-p)*gain||gain<threshold;
 return {move:{type:roll?'roll':'stop'},reason:roll?'risk':'bank'};
}
export function result(s){
 const ranking=s.players.map(({seat})=>({seat,score:s.claimed.filter(x=>x===seat).length,progress:columns.reduce((a,n)=>a+(s.claimed[n]===null?s.progress[seat][n]/height(n):0),0)})).sort((a,b)=>b.score-a.score||b.progress-a.progress);
 ranking.forEach((p,i)=>p.rank=i&&ranking[i-1].score===p.score&&ranking[i-1].progress===p.progress?ranking[i-1].rank:i+1);return {ranking};
}
export const viewFor=s=>{const v=JSON.parse(JSON.stringify(s));return v.highway?publicHighway(v):v;};
export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,result,botChoose,viewFor};
