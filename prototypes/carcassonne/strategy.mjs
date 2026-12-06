import {legalMoves,analyze,points,winners,messageChoices} from './engine.mjs';
import {TILES} from './tiles.mjs';
// Trait values are consumed from the shared roster, never rewritten. Style bonuses
// are deliberately modest; legal actions only; no private future tile identities.
const style={rapi:[.2,.35,.05,.4],edel:[.8,.1,-.15,0],yuno:[.4,.1,.05,0],yukiteru:[-.2,.6,-.2,.2],scarlet:[.2,.2,.6,0],frieren:[.1,0,.9,.25],fern:[.4,.2,.3,.25],stark:[-.2,.45,.1,0],levi:[.45,.4,0,.1],eren:[.85,.1,-.35,-.1],mikasa:[.25,.45,.05,.4],erwin:[.5,.1,.75,-.1],shinchan:[.2,.4,.45,-.1],chiikawa:[-.1,.45,.05,.6],hachiware:[.05,.4,.3,.1],usagi:[.7,.25,.3,-.3],hitori:[-.25,.3,.6,.45],ryo:[.15,.15,.8,-.15],kita:[.2,.4,.15,.25]};
const ix={city:0,road:1,field:2,monastery:3,garden:3};
function profile(c){const t=c?.traits||{};return {skill:Math.max(1,Math.min(10,Number(t.skill)||5)),aggression:Math.max(0,Math.min(10,t.aggression??5)),risk:Math.max(0,Math.min(10,t.risk??5)),patience:Math.max(0,Math.min(10,t.patience??5)),targetMode:t.targetMode||'none',random:t.random===true,style:style[c?.id]||[0,0,0,0]};}
const rand=(rng,list)=>list[Math.min(list.length-1,Math.floor(rng()*list.length))];
function chooseSample(moves,n,rng){const a=moves.slice();for(let i=0;i<Math.min(n,a.length);i++){const j=i+Math.floor(rng()*(a.length-i));[a[i],a[j]]=[a[j],a[i]];}return a.slice(0,n);}
function targetWeight(p,s,seat){let w=.45+p.aggression*.09;if(p.targetMode==='human'&&seat===0)w+=.3;if(p.targetMode==='leader'&&s.scores[seat]===Math.max(...s.scores))w+=.3;return w;}
function value(c,s,p){const n=s.deck.length,late=1-n/71,bonus=p.style[ix[c.type]]??0;
 if(c.type==='field')return Math.max(0,(c.cities.size*1.3+late*2.2+bonus*2)*(.5+p.patience*.07)-(1-late)*1.6);
 const base=points(c),open=c.open;if(open===0)return base+2.6+bonus;
 const achievable=1/(1+open*(.32+(10-p.risk)*.045));return (base+1.4+bonus)*achievable+Math.min(c.tiles.size,6)*p.risk*.035;
}
function reserve(s,p){const n=s.stock[s.seat];return n<=1?2.8:n<=2?1.8:n<=3?1.1:.6+(10-p.risk)*.035;}
function assessPlacement(s,m,p){
 const board={...s.board,[m.k]:{id:s.draw,r:m.r}},a=analyze(board);
 const cs=[...new Set(TILES[s.draw].groups.map((_,i)=>a.component(m.k,i)))];
 const [mx,my]=m.k.split(',').map(Number);for(const c of a.groups)if(['monastery','garden'].includes(c.type)&&c.owners.size&&c.nodes.some(n=>{const [x,y]=n.k.split(',').map(Number);return Math.abs(x-mx)<=1&&Math.abs(y-my)<=1;}))if(!cs.includes(c))cs.push(c);
 let score=0,claim=0;for(const c of cs){
  const own=c.owners.get(s.seat)||0;
  if(c.owners.size){const majority=winners(c),win=majority.includes(s.seat);
   const v=c.type==='field'?value(c,s,p):c.open===0?points(c)+1.7:value(c,s,p)*.55;
   if(win)score+=v*(c.open===0?1:.55);
   for(const other of majority)if(other!==s.seat)score-=v*targetWeight(p,s,other)*(c.open===0?.9:.34);
   if(own&&!win)score-=.45; if(own&&win&&majority.length>1)score+=p.aggression*.045;
  }else if((s.stock[s.seat]>0&&c.type!=='garden'&&(s.farmers||c.type!=='field'))||(s.abbot&&s.abbots[s.seat]&&['monastery','garden'].includes(c.type))){
   claim=Math.max(claim,value(c,s,p)-(c.open!==0||c.type==='field'?reserve(s,p):0));
  }
 }
 return score+claim*.92;
}
export function chooseCharacterMove(s,character,rng=Math.random){
 const moves=legalMoves(s);if(!moves.length)return null;const p=profile(character);
 if(p.random||moves.length===1||rng()<(11-p.skill)*.019)return rand(rng,moves);
 if(s.phase==='message-track'){const q=s.messages,n=q.pending[0].points,t=q.tracks[s.seat];if(s.seat===q.turnSeat){const hits=t.map(v=>(v+n)%5===0);if(hits[0]!==hits[1])return moves[hits[0]?0:1];}return moves[t[0]%5<=t[1]%5?0:1];}
 if(s.phase==='message-resolve'){const a=messageChoices(s).map(x=>({...x,v:x.points+(x.extra?(s.deck.length?3.5:0):0)+(x.move.type==='message-recall'?1.4:0)+rng()*(11-p.skill)*.15}));return a.sort((a,b)=>b.v-a.v)[0].move;}
 const noise=(11-p.skill)*.23;
 if(s.phase==='place'){
  // Sampled search rather than perfect exhaustive optimization. Weak bots
  // intentionally miss good locations; no hidden deck access other than count.
  const candidates=chooseSample(moves,3+Math.floor(p.skill*1.45),rng);
  let best=-Infinity,choice=candidates[0];for(const m of candidates){
   const v=assessPlacement(s,m,p)+rng()*noise;if(v>best){best=v;choice=m;}
  }return choice;
 }
 const a=analyze(s.board);let best=.35+(10-p.risk)*.045,choice=moves[0];
 for(const m of moves){if(!['meeple','large-meeple','abbot','recall-abbot'].includes(m.type))continue;const c=m.type==='recall-abbot'?a.component(m.k,s.board[m.k].m.g):a.component(s.last,m.g);
  const v=(m.type==='recall-abbot'?points(c,true)+1.2:m.type==='abbot'?value(c,s,p)-.4:m.type==='large-meeple'?value(c,s,p)+(c.type==='city'||c.type==='field'?.8:.1)-(c.open!==0||c.type==='field'?1.6:1.2):value(c,s,p)-(c.open!==0||c.type==='field'?reserve(s,p):0))+(rng()-.5)*noise;
  if(v>best){best=v;choice=m;}
 }return choice;
}
