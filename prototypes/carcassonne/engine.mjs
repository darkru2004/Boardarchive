import {TILES,START,DIR,rotated,GARDEN_IDS} from './tiles.mjs';
const key=(x,y)=>`${x},${y}`, copy=s=>JSON.parse(JSON.stringify(s));
const around=(x,y)=>DIR.map(([dx,dy])=>key(x+dx,y+dy));
const pos=k=>k.split(',').map(Number);
const rotCache=Object.fromEntries(Object.keys(TILES).map(id=>[id,[0,1,2,3].map(r=>rotated(id,r))]));
const tile=t=>rotCache[t.id][t.r];
export function placements(board,id){const candidates=new Set();for(const k of Object.keys(board)){for(const q of around(...pos(k)))if(!board[q])candidates.add(q);}const out=[];for(const k of candidates){const ns=around(...pos(k)).map(q=>board[q]);for(let r=0;r<4;r++){const e=rotCache[id][r].edges;if(ns.every((n,d)=>!n||tile(n).edges[(d+2)%4]===e[d]))out.push({k,r});}}return out;}
// Component graph includes every local feature, with distinct road endpoints and field halves.
export function analyze(board){const nodes=[],index=new Map(),byTile=new Map();for(const [k,t] of Object.entries(board)){const a=tile(t).groups.map((g,i)=>{const n={...g,k,i,meeple:t.m?.g===i?t.m.seat:null,kind:t.m?.g===i?(t.m.kind||'normal'):null};index.set(`${k}:${i}`,nodes.length);nodes.push(n);return n;});byTile.set(k,a);}
 const parent=nodes.map((_,i)=>i),root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
 function join(a,b){const x=root(a),y=root(b);if(x!==y)parent[y]=x;}
 const nodeId=n=>index.get(`${n.k}:${n.i}`);
 for(const n of nodes){const ns=around(...pos(n.k));n.open=0;if((n.type==='monastery'||n.type==='garden')){const [x,y]=pos(n.k);for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(!board[key(x+dx,y+dy)])n.open++;continue;}for(const p of n.ports){const d=n.type==='field'?Math.floor(p/2):p,q=ns[d];if(!board[q]){n.open++;continue;}const opposite=n.type==='field'?((d+2)%4)*2+1-p%2:(d+2)%4;const b=byTile.get(q).find(g=>g.type===n.type&&g.ports.includes(opposite));if(!b)throw Error('topology mismatch '+n.k);join(nodeId(n),nodeId(b));}}
 const groups=new Map();for(let i=0;i<nodes.length;i++){const r=root(i),n=nodes[i];if(!groups.has(r))groups.set(r,{id:r,type:n.type,nodes:[],tiles:new Set(),open:0,shield:0,inn:false,cathedral:false,owners:new Map(),cities:new Set()});const c=groups.get(r);c.nodes.push(n);c.tiles.add(n.k);c.open+=n.open;c.shield+=n.shield||0;c.inn ||= n.type==='road'&&!!n.inn;c.cathedral ||= n.type==='city'&&!!n.cathedral;if(n.meeple!==null)c.owners.set(n.meeple,(c.owners.get(n.meeple)||0)+(n.kind==='large'?2:1));}
 const component=(k,i)=>groups.get(root(index.get(`${k}:${i}`)));for(const c of groups.values())if(c.type==='field')for(const n of c.nodes)for(const i of n.cities){const city=component(n.k,i);if(city.open===0)c.cities.add(city.id);}
 return {groups:[...groups.values()],component};}
export function points(c,final=false){// C3.1 (2025): unfinished inn/cathedral features retain ordinary endgame points.
 if(c.type==='city')return (c.tiles.size+c.shield)*(c.open===0?(c.cathedral?3:2):1);if(c.type==='road')return c.tiles.size*(c.open===0&&c.inn?2:1);if((c.type==='monastery'||c.type==='garden'))return 9-c.open;if(c.type==='field')return final?3*c.cities.size:0;return 0;}
export function winners(c){const max=Math.max(0,...c.owners.values());return [...c.owners].filter(([s,n])=>n===max).map(([s])=>s);}
function settle(s,final=false){for(const c of analyze(s.board).groups){if(!c.owners.size||(!final&&(c.type==='field'||c.open!==0)))continue;const p=points(c,final);for(const seat of winners(c))s.scores[seat]+=p;for(const n of c.nodes)if(n.meeple!==null){if(n.kind==='abbot')s.abbots[n.meeple]++;else if(n.kind==='large')s.largeMeeples[n.meeple]++;else s.stock[n.meeple]++;delete s.board[n.k].m;}s.events.push({type:c.type,points:p,seats:winners(c),final});}}
function draw(s){while(s.deck.length){const id=s.deck.pop();if(placements(s.board,id).length){s.draw=id;s.phase='place';return;}s.discard.push(id);}s.draw=null;s.phase='over';settle(s,true);}
export function newGame({players=2,rng=Math.random,farmers=true,abbot=false}={}){if(!Number.isInteger(players)||players<2||players>5)throw Error('players');const deck=[];for(const t of Object.values(TILES))for(let i=0;i<t.count-(t.id===START?1:0);i++)deck.push(t.id);if(abbot)for(const id of GARDEN_IDS){const i=deck.indexOf(id);if(i<0)throw Error('garden inventory');deck[i]=id+'-g';}for(let i=deck.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}const s={board:{'0,0':{id:START,r:0}},deck,discard:[],draw:null,phase:'place',seat:0,players,farmers,abbot,abbots:Array(players).fill(abbot?1:0),scores:Array(players).fill(0),stock:Array(players).fill(7),events:[],turn:0,last:null};draw(s);return s;}
export function legalMoves(s){
 if(s.phase==='over')return [];
 if(s.phase==='place')return placements(s.board,s.draw).map(p=>({type:'place',...p}));
 const a=analyze(s.board),g=tile(s.board[s.last]).groups,out=[{type:'skip'}];
 for(const [i,f] of g.entries()){
  if(a.component(s.last,i).owners.size)continue;
  if(s.stock[s.seat]&&f.type!=='garden'&&(s.farmers||f.type!=='field'))out.push({type:'meeple',g:i});
  if(s.largeMeeples?.[s.seat]&&f.type!=='garden'&&(s.farmers||f.type!=='field'))out.push({type:'large-meeple',g:i});
  if(s.abbot&&s.abbots[s.seat]&&['monastery','garden'].includes(f.type))out.push({type:'abbot',g:i});
 }
 if(s.abbot)for(const [k,t] of Object.entries(s.board))if(t.m?.seat===s.seat&&t.m.kind==='abbot'&&a.component(k,t.m.g).open>0)out.push({type:'recall-abbot',k});
 return out;
}
export function applyMove(state,m){
 if(!legalMoves(state).some(x=>x.type===m?.type&&x.k===m.k&&x.r===m.r&&x.g===m.g))throw Error('illegal move');
 const s=copy(state);s.events=[];
 if(m.type==='place'){s.board[m.k]={id:s.draw,r:m.r};s.last=m.k;s.phase='meeple';return s;}
 if(m.type==='meeple'||m.type==='abbot'||m.type==='large-meeple'){s.board[s.last].m={seat:s.seat,g:m.g,...(m.type==='abbot'?{kind:'abbot'}:m.type==='large-meeple'?{kind:'large'}:{})};if(m.type==='abbot')s.abbots[s.seat]--;else if(m.type==='large-meeple')s.largeMeeples[s.seat]--;else s.stock[s.seat]--;}
 if(m.type==='recall-abbot'){const t=s.board[m.k],c=analyze(s.board).component(m.k,t.m.g),p=points(c,true);s.scores[s.seat]+=p;s.abbots[s.seat]++;delete t.m;s.events.push({type:c.type,points:p,seats:[s.seat],final:false,recall:true});}
 settle(s);s.turn++;s.seat=(s.seat+1)%s.players;draw(s);return s;
}
// Bounded reference bot: no hidden deck inspection; character strategies not yet implemented.
export function botChoose(s,rng=Math.random){const moves=legalMoves(s);if(!moves.length)return null;if(s.phase==='place'){let best=-Infinity,choice=moves[0];for(const m of moves){const ns=around(...pos(m.k)).filter(k=>s.board[k]).length;let v=ns*.5+rng();if(v>best){best=v;choice=m;}}return choice;}const a=analyze(s.board);let best=0.7,choice=moves[0];for(const m of moves.filter(m=>m.type==='meeple'||m.type==='abbot'||m.type==='recall-abbot')){const c=m.type==='recall-abbot'?a.component(m.k,s.board[m.k].m.g):a.component(s.last,m.g);let v=m.type==='recall-abbot'?points(c,true)+1:c.type==='field'?(s.deck.length<20?c.cities.size*1.5:0.2):c.open===0?points(c)+3:(points(c)+1)/(1+c.open*.7);v-=s.stock[s.seat]<=2&&c.open?2:0;v+=rng()*.2;if(v>best){best=v;choice=m;}}return choice;}
