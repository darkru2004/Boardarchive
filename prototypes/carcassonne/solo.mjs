// Official 2020 solo challenge: three colors, mandatory claims, balanced score.
// Source: https://cdn.svc.asmodee.net/production-zman/uploads/2024/09/carc_solo_en.pdf
import {TILES,START} from './tiles.mjs';
import {placements,analyze,points,winners} from './engine.mjs';
const clone=s=>JSON.parse(JSON.stringify(s));
function shuffle(a,rng){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function draw(s){for(let i=0;i<3;i++){const p=s.piles[s.seat];while(p.length){const id=p.pop();if(placements(s.board,id).length){s.draw=id;s.phase='place';return;}s.discard.push(id);}s.seat=(s.seat+1)%3;}final(s);}
export function newSolo({rng=Math.random,meeples=4}={}){
 if(!Number.isInteger(meeples)||meeples<3||meeples>7)throw Error('meeples');
 const deck=[];for(const t of Object.values(TILES))for(let i=0;i<t.count-(t.id===START?1:0);i++)deck.push(t.id);shuffle(deck,rng);
 const s={mode:'solo',players:3,board:{'0,0':{id:START,r:0}},piles:[deck.slice(0,24),deck.slice(24,48),deck.slice(48)],discard:[],draw:null,phase:'place',seat:0,scores:[1,2,3],stock:[meeples,meeples,meeples],meeples,farmers:false,turn:0,last:null,events:[],endReason:null};draw(s);return s;
}
function claims(s){const a=analyze(s.board),t=TILES[s.board[s.last].id];return t.groups.flatMap((g,i)=>g.type!=='field'&&!a.component(s.last,i).owners.size?[{type:'meeple',g:i}]:[]);}
function completed(s){return analyze(s.board).groups.filter(c=>c.type!=='field'&&c.open===0&&c.owners.size);}
function final(s,reason='tiles'){s.draw=null;s.phase='final-score';s.endReason=reason;if(!Object.values(s.board).some(t=>t.m))s.phase='over';}
export function soloMoves(s){
 if(s.phase==='over')return [];
 if(s.phase==='place')return placements(s.board,s.draw).map(m=>({type:'place',...m}));
 if(s.phase==='meeple'){const free=claims(s);return free.length?(s.stock[s.seat]?free:[{type:'exhausted'}]):[{type:'skip'}];}
 if(s.phase==='score')return completed(s).map(c=>({type:'score',k:c.nodes[0].k,g:c.nodes[0].i}));
 if(s.phase==='final-score')return Object.entries(s.board).filter(([,t])=>t.m).map(([k])=>({type:'final-score',k}));
 throw Error('phase');
}
const eq=(a,b)=>a?.type===b?.type&&a.k===b.k&&a.r===b.r&&a.g===b.g;
function nextTurn(s){s.turn++;s.seat=(s.seat+1)%3;draw(s);}
function resolveClaims(s,exhausted){
 if(exhausted||s.piles.every(p=>!p.length)){s.turn++;final(s,exhausted?'meeples':'tiles');return;}
 if(completed(s).length)s.phase='score';else nextTurn(s);
}
export function soloApply(state,m){
 if(!soloMoves(state).some(x=>eq(x,m)))throw Error('illegal solo move');
 const s=clone(state);s.events=[];
 if(m.type==='place'){s.board[m.k]={id:s.draw,r:m.r};s.draw=null;s.last=m.k;s.phase='meeple';return s;}
 if(m.type==='meeple'){s.board[s.last].m={seat:s.seat,g:m.g};s.stock[s.seat]--;resolveClaims(s,false);return s;}
 if(m.type==='skip'||m.type==='exhausted'){resolveClaims(s,m.type==='exhausted');return s;}
 if(m.type==='score'){
  const c=analyze(s.board).component(m.k,m.g),seats=winners(c),p=seats.some(i=>s.scores[i]===Math.min(...s.scores))?points(c):0;
  for(const i of seats)s.scores[i]+=p;
  for(const n of c.nodes)if(n.meeple!==null){s.stock[n.meeple]++;delete s.board[n.k].m;}
  s.events.push({type:c.type,points:p,seats,final:false});if(!completed(s).length)nextTurn(s);return s;
 }
 const t=s.board[m.k],i=t.m.seat,p=s.scores[i]===Math.min(...s.scores)?2:0;
 s.scores[i]+=p;s.stock[i]++;delete t.m;s.events.push({type:'final',points:p,seats:[i],final:true});
 if(!Object.values(s.board).some(t=>t.m))s.phase='over';return s;
}
export function soloResult(s){return Math.min(...s.scores);}
