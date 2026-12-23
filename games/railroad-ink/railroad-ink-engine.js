// Railroad Ink Classic (2018): independent, JSON-serializable rules.
 // Ports are N,E,S,W; H highway, R railway, - empty. Overpass has separate networks.
export const ROUTES=Object.freeze({
 hStraight:'-H-H',hCurve:'-HH-',hT:'-HHH',
 rStraight:'-R-R',rCurve:'-RR-',rT:'-RRR',
 overpass:'RHRH',stationStraight:'-H-R',stationCurve:'--HR',
 specialH3:'HHRH',specialR3:'HRRR',specialH4:'HHHH',specialR4:'RRRR',
 specialCorner:'HRRH',specialCross:'HRHR'
});
export const NORMAL=Object.keys(ROUTES).slice(0,6);
export const MIXED=Object.keys(ROUTES).slice(6,9);
export const SPECIAL=Object.keys(ROUTES).slice(9);
const DX=[0,1,0,-1],DY=[-1,0,1,0],opp=d=>(d+2)%4;
const inside=(x,y)=>x>=0&&x<7&&y>=0&&y<7;
export function exitAt(x,y,d){
 const a=d%2===0?x:y;
 if(![1,3,5].includes(a))return '-';
 if((d===0&&y===0)||(d===2&&y===6))return a===3?'R':'H';
 if((d===1&&x===6)||(d===3&&x===0))return a===3?'H':'R';
 return '-';
}
export function ports(id,rotation=0,flip=false){
 const p=ROUTES[id];if(!p)throw Error('unknown route');
 const out=Array(4);for(let d=0;d<4;d++)out[((flip?(4-d)%4:d)+rotation)%4]=p[d];return out.join('');
}
export function orientations(id){
 const seen=new Set(),out=[];
 for(const flip of [false,true])for(let rotation=0;rotation<4;rotation++){
 const p=ports(id,rotation,flip);if(!seen.has(p)){seen.add(p);out.push({rotation,flip});}}
 return out;
}
export function roll(rng=Math.random){return [...Array.from({length:3},()=>NORMAL[Math.floor(rng()*6)]),MIXED[Math.floor(rng()*3)]];}
export function start(rng=Math.random){return {round:1,board:Array(49).fill(null),dice:roll(rng),used:[false,false,false,false],specials:[],finished:false};}
const at=(b,x,y)=>b[y*7+x];
const tilePorts=t=>t?ports(t.id,t.rotation,t.flip):'----';
export function legal(board,id,x,y,rotation=0,flip=false){
 if(!inside(x,y)||!Number.isInteger(x)||!Number.isInteger(y)||at(board,x,y)||!ROUTES[id]||!Number.isInteger(rotation)||rotation<0||rotation>3)return false;
 const p=ports(id,rotation,flip);let connects=false;
 for(let d=0;d<4;d++){
 const a=p[d];if(a==='-')continue;
 const nx=x+DX[d],ny=y+DY[d];
 const b=inside(nx,ny)?tilePorts(at(board,nx,ny))[opp(d)]:exitAt(x,y,d);
 if(b!=='-'&&a!==b)return false;if(a===b)connects=true;
 }return connects;
}
export function candidates(board,id){
 const out=[];for(let y=0;y<7;y++)for(let x=0;x<7;x++)if(!at(board,x,y))for(const o of orientations(id))
 if(legal(board,id,x,y,o.rotation,o.flip))out.push({x,y,...o});return out;
}
export function availableSpecial(s,id){return SPECIAL.includes(id)&&s.specials.length<3&&!s.specials.includes(id)&&!s.board.some(t=>t&&t.round===s.round&&t.special);}
export function place(s,{die=null,special=null,x,y,rotation=0,flip=false}){
 if(s.finished||typeof flip!=='boolean')return null;
 const isSpecial=special!==null;
 if(isSpecial?!availableSpecial(s,special):!Number.isInteger(die)||die<0||die>3||s.used[die])return null;
 const id=isSpecial?special:s.dice[die];
 if(!legal(s.board,id,x,y,rotation,flip))return null;
 const board=s.board.slice(),used=s.used.slice(),specials=s.specials.slice();
 board[y*7+x]={id,rotation,flip,round:s.round,special:isSpecial,die:isSpecial?null:die};
 if(isSpecial)specials.push(id);else used[die]=true;
 return {...s,board,used,specials};
}
// Undo in reverse placement order only: removing an earlier tile could disconnect newer ones.
export function undo(s,history){return !s.finished&&history.length?history[history.length-1]:s;}
export function canEnd(s){return !s.finished&&s.dice.every((id,i)=>s.used[i]||candidates(s.board,id).length===0);}
export function nextRound(s,rng=Math.random){
 if(!canEnd(s))return null;
 if(s.round===7)return {...s,finished:true};
 return {...s,round:s.round+1,dice:roll(rng),used:[false,false,false,false]};
}
// Union-find by tile port group. Stations unify all ports; overpasses unify only same type.
export function score(board){
 const parent=Array.from({length:196},(_,i)=>i);
 function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;}
 function join(a,b){parent[root(a)]=root(b);}
 let errors=0,center=0;const exits=[],graphs={H:Array.from({length:49},()=>[]),R:Array.from({length:49},()=>[])},present={H:[],R:[]};
 for(let i=0;i<49;i++){
 const t=board[i];if(!t)continue;const x=i%7,y=Math.floor(i/7),p=tilePorts(t);
 if(x>=2&&x<=4&&y>=2&&y<=4)center++;
 for(const type of ['H','R'])if(p.includes(type))present[type].push(i);
 for(let d=0;d<4;d++){
 if(p[d]==='-')continue;
 for(let e=0;e<d;e++)if(p[e]!=='-'&&(t.id!=='overpass'||p[e]===p[d]))join(4*i+d,4*i+e);
 const nx=x+DX[d],ny=y+DY[d];
 if(!inside(nx,ny)){if(exitAt(x,y,d)===p[d])exits.push(4*i+d);continue;}
 const j=ny*7+nx;
 if(tilePorts(board[j])[opp(d)]!==p[d]){errors++;continue;}
 join(4*i+d,4*j+opp(d));graphs[p[d]][i].push(j);
 }}
 const counts=new Map();for(const e of exits){const r=root(e);counts.set(r,(counts.get(r)||0)+1);}
 const network=[...counts.values()].reduce((sum,n)=>sum+(n===12?45:4*(n-1)),0);
 // Longest simple path, not entire connected component; one point per tile.
 function longest(type){
 let best=0;const g=graphs[type],visited=new Uint8Array(49);
 function walk(i,n){if(n>best)best=n;visited[i]=1;for(const j of g[i])if(!visited[j])walk(j,n+1);visited[i]=0;}
 for(const i of present[type])walk(i,1);return best;
 }
 const highway=longest('H'),railway=longest('R');
 return {network,highway,railway,center,errors,total:network+highway+railway+center-errors};
}
export function rank(a,b){return b.total-a.total||a.errors-b.errors;}
