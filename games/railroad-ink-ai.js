import {candidates,place,score,availableSpecial,SPECIAL,ports,exitAt,canEnd} from './railroad-ink-engine.js';
const D=[[0,-1],[1,0],[0,1],[-1,0]];
export const STYLES={
 balanced:{network:1.3,long:1,center:1,frontier:.65,error:.65,noise:.45},
 connector:{network:1.8,long:.8,center:.8,frontier:.85,error:.6,noise:.3},
 highway:{network:1.05,long:1.5,center:.75,frontier:.7,error:.75,noise:.45},
 cautious:{network:1.25,long:.85,center:1.1,frontier:.35,error:1,noise:.25}
};
function opportunities(board){
 let free=0,clashes=0,exitDistance=0;
 for(let i=0;i<49;i++){
 const t=board[i];if(!t)continue;
 const p=ports(t.id,t.rotation,t.flip),x=i%7,y=Math.floor(i/7);
 for(let d=0;d<4;d++){if(p[d]==='-')continue;const nx=x+D[d][0],ny=y+D[d][1];
 if(nx<0||nx>6||ny<0||ny>6||board[ny*7+nx])continue;
 free++;let blocked=0;for(let k=0;k<4;k++){const ax=nx+D[k][0],ay=ny+D[k][1];if(ax>=0&&ax<7&&ay>=0&&ay<7&&board[ay*7+ax])blocked++;}
 if(blocked>=3)clashes++;
 let distance=14;for(let ey=0;ey<7;ey++)for(let ex=0;ex<7;ex++)if(!board[ey*7+ex]&&D.some((_,k)=>exitAt(ex,ey,k)===p[d]))distance=Math.min(distance,Math.abs(ex-nx)+Math.abs(ey-ny));
 exitDistance+=Math.max(0,4-distance);
 }}
 return {free,clashes,exitDistance};
}
// Public-board frontier heuristic: distinct exit-bearing networks and unclaimed exits.
function potential(board){
 const parent=Array.from({length:196},(_,i)=>i),root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i},join=(a,b)=>{parent[root(a)]=root(b)};
 const open=[],exits=[];
 for(let i=0;i<49;i++){const t=board[i],x=i%7,y=(i/7)|0;if(!t){for(let d=0;d<4;d++){let type=exitAt(x,y,d);if(type!=='-')open.push({x,y,d,type,k:-1,exit:true})}continue;}
 const p=ports(t.id,t.rotation,t.flip);for(let d=0;d<4;d++){if(p[d]==='-')continue;for(let j=0;j<d;j++)if(p[j]!=='-'&&(t.id!=='overpass'||p[d]===p[j]))join(i*4+d,i*4+j);
 let nx=x+D[d][0],ny=y+D[d][1];if(nx<0||nx>6||ny<0||ny>6){if(exitAt(x,y,d)===p[d])exits.push(i*4+d);continue;}let j=ny*7+nx,n=board[j];if(!n)open.push({x:nx,y:ny,d:(d+2)%4,type:p[d],k:i*4+d});else if(ports(n.id,n.rotation,n.flip)[(d+2)%4]===p[d])join(i*4+d,j*4+(d+2)%4);
 }}
 const counts=new Map();for(const k of exits){let z=root(k);counts.set(z,(counts.get(z)||0)+1)}
 let merit=0;const best=new Map();
 for(const a of open){if(a.exit)continue;const k=root(a.k),n=counts.get(k)||0;if(!n)continue;for(const b of open){if(a===b||a.type!==b.type||!b.exit&&root(b.k)===k||!b.exit&&!counts.get(root(b.k)))continue;const dist=Math.abs(a.x-b.x)+Math.abs(a.y-b.y);if(dist>4||dist===0&&a.d===b.d)continue;let v=1/(1+dist);best.set(k,Math.max(best.get(k)||0,v));}}
 for(const v of best.values())merit+=v;
 return {merit,exits:exits.length};
}
function value(board,round,w){const s=score(board),o=opportunities(board),remaining=(7-round)/6;
 if(w.expert){const p=potential(board);return s.total+(7-round)/6*(p.merit*6+p.exits*.8+o.free*.75-o.clashes*.6+.20*(s.network*(w.network-1.3)+(s.highway+s.railway)*(w.long-1)+s.center*(w.center-1)-s.errors*(w.error-.65)));}
 return s.network*w.network+(s.highway+s.railway)*w.long+s.center*w.center-s.errors*w.error+remaining*(o.free*w.frontier+o.exitDistance*.18-o.clashes*.6);
}
export function chooseMove(s,{style='balanced',rng=Math.random,traits={},competitive=false}={}){
 if(s.finished)return null;
 const baseStyle=STYLES[style]||STYLES.balanced;
 const norm=(v,d=5)=>Number.isFinite(v)?Math.max(0,Math.min(10,v)):d;
 const risk=(norm(traits.risk)-5)/5,patience=(norm(traits.patience)-5)/5,skill=(norm(traits.skill)-5)/5;
 const w={...baseStyle,expert:competitive&&skill>=.4,network:baseStyle.network*(1+.10*patience),long:baseStyle.long*(1+.12*risk),frontier:baseStyle.frontier*(1+.20*patience),error:baseStyle.error*(1-.22*risk),noise:baseStyle.noise*(1-.45*skill)};
 if(traits.random===true){const legal=[];for(let die=0;die<4;die++)if(!s.used[die])for(const c of candidates(s.board,s.dice[die]))legal.push({die,...c});if(legal.length)return legal[Math.floor(rng()*legal.length)];return null;}
 let best=null,top=-Infinity;
 const base=value(s.board,s.round,w);
 function consider(move,cost=0){const ns=place(s,move);if(!ns)return;const v=value(ns.board,s.round,w)-base-cost+rng()*w.noise;if(v>top){top=v;best=move;}}
 for(let die=0;die<4;die++)if(!s.used[die])for(const c of candidates(s.board,s.dice[die]))consider({die,...c});
 // A special is optional. Save it unless it gives substantial benefit or unblocks mandatory dice.
 const remaining=3-s.specials.length,roundsLeft=8-s.round;
 const threshold=Math.max(0,2.5*(roundsLeft-remaining)/7*(1+.30*patience-.25*risk));
 for(const special of SPECIAL)if(availableSpecial(s,special))for(const c of candidates(s.board,special)){
 const ns=place(s,{special,...c});const gain=value(ns.board,s.round,w)-base;
 if(gain>threshold)consider({special,...c},threshold+1.2);
 }
 return best;
}
export function playRound(s,options){
 const moves=[];let state=s;
 for(let i=0;i<5;i++){const m=chooseMove(state,options);if(!m)break;const next=place(state,m);if(!next)throw Error('AI illegal move');state=next;moves.push(m);}
 if(!canEnd(state))throw Error('AI failed to complete mandatory placements');
 return {state,moves};
}
