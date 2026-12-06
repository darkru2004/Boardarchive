// Palm Island solo rules foundation. Inject verified PNP V4 definitions; no provisional card values.
export const COUNTS = Object.freeze({canoe:3,logger:3,quarry:3,market:1,trade:1,tool:1,housing:2,temple:2});
export const TRACKER = 'round';
const KEYS=['wood','fish','stone'];
const zero=()=>({wood:0,fish:0,stone:0});
const copy=s=>JSON.parse(JSON.stringify(s));
const sum=(a,b)=>Object.fromEntries(KEYS.map(k=>[k,(a[k]||0)+(b[k]||0)]));
const covers=(a,b)=>KEYS.every(k=>(a[k]||0)>=(b[k]||0));
const validBundle=b=>b && typeof b==='object' && !Array.isArray(b) && Object.keys(b).every(k=>KEYS.includes(k)&&Number.isInteger(b[k])&&b[k]>=0);
const rotate=[1,0,3,2], flip=[3,2,1,0];
export function validateDefinitions(defs){
  if(!defs||Object.keys(defs).length!==8)throw Error('Expected eight building types');
  for(const key of Object.keys(COUNTS)){
    const faces=defs[key];
    if(!Array.isArray(faces)||faces.length!==4)throw Error('Four faces required: '+key);
    for(const f of faces){
      if(!f||!Number.isInteger(f.vp)||f.vp<0||!validBundle(f.resources))throw Error('Invalid face: '+key);
      for(const a of ['store','rotate','flip']){
        const c=f[a];
        if(c!==null&&(!Array.isArray(c)||!c.length||!c.every(validBundle)))throw Error('Invalid cost: '+key+' '+a);
      }
      if(f.store!==null&&!KEYS.some(k=>(f.resources[k]||0)>0))throw Error('Empty stored resource: '+key);
    }
  }
  return true;
}
const face=(defs,c)=>defs[c.type][c.face];
export function newState(defs,rng){
  validateDefinitions(defs);
  if(typeof rng!=='function')throw Error('Seeded RNG required');
  const deck=Object.entries(COUNTS).flatMap(([type,n])=>Array.from({length:n},(_,i)=>({id:type+'-'+(i+1),type,face:0,stored:false})));
  for(let i=deck.length-1;i>0;i--){const v=rng();if(!(v>=0&&v<1))throw Error('Invalid RNG');const j=Math.floor(v*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
  deck.push({id:TRACKER,type:TRACKER});
  return {round:1,over:false,phase:'setup',deck,turn:0,events:[]};
}
function normalize(s){
  while(!s.over){
    const c=s.deck[0];
    if(c.type===TRACKER){
      s.events.push({type:'roundEnd',round:s.round});
      if(s.round===8){s.over=true;s.phase='finished';break;}
      s.round++;s.deck.push(s.deck.shift());
    } else if(c.stored){
      c.stored=false;s.deck.push(s.deck.shift());s.events.push({type:'expire',id:c.id});
    } else break;
  }
  return s;
}
export function storedCards(s){return s.deck.filter(c=>c.stored);}
export function score(s,defs){return s.deck.filter(c=>c.type!==TRACKER).reduce((n,c)=>n+face(defs,c).vp,0);}
export function paymentOptions(s,defs,cost){
  const cards=storedCards(s), out=[];
  const free=KEYS.every(k=>!(cost[k]||0));
  if(free)return [[]];
  for(let mask=1;mask<(1<<cards.length);mask++){
    let total=zero();const ids=[];
    cards.forEach((c,i)=>{if(mask&(1<<i)){ids.push(c.id);total=sum(total,face(defs,c).resources);}});
    if(covers(total,cost))out.push(ids);
  }
  return out;
}
export function legalMoves(s,defs){
  if(s.over)return [];
  if(s.phase==='setup')return [{action:'begin'}];
  const moves=[{action:'pass',id:s.deck[0].id}];
  for(const c of s.deck.slice(0,2)){
    if(c.type===TRACKER||c.stored)continue;
    const f=face(defs,c);
    for(const action of ['store','rotate','flip']){
      if(f[action]===null)continue;
      for(let alternative=0;alternative<f[action].length;alternative++){
        for(const pay of paymentOptions(s,defs,f[action][alternative])){
          const remaining=storedCards(s).filter(x=>!pay.includes(x.id));
          if(action==='store'&&remaining.length===4){
            for(const release of remaining)moves.push({action,id:c.id,alternative,pay,release:release.id});
          }else moves.push({action,id:c.id,alternative,pay,release:null});
        }
      }
    }
  }
  return moves;
}
const canonical=m=>JSON.stringify([m.action,m.id??null,m.alternative??null,[...(m.pay??[])].sort(),m.release??null]);
export function applyMove(s,move,defs){
  const legal=legalMoves(s,defs).find(m=>canonical(m)===canonical(move));
  if(!legal)throw Error('Illegal move');
  const n=copy(s);n.events=[];
  if(legal.action==='begin'){n.phase='play';return normalize(n);}
  const i=n.deck.findIndex(c=>c.id===legal.id),c=n.deck[i];
  for(const id of legal.pay||[]){n.deck.find(x=>x.id===id).stored=false;n.events.push({type:'pay',id});}
  if(legal.release){n.deck.find(x=>x.id===legal.release).stored=false;n.events.push({type:'release',id:legal.release});}
  if(legal.action==='store')c.stored=true;
  if(legal.action==='rotate')c.face=rotate[c.face];
  if(legal.action==='flip')c.face=flip[c.face];
  n.deck.splice(i,1);n.deck.push(c);n.turn++;
  n.events.push({type:legal.action,id:c.id,face:c.face});
  return normalize(n);
}
// A UI projection intentionally excludes concealed future deck order during play.
export function project(s,defs){
  const describe=c=>c.type===TRACKER?{id:TRACKER,type:TRACKER,round:s.round}:({...c,active:copy(face(defs,c))});
  return {round:s.round,phase:s.phase,over:s.over,turn:s.turn,score:score(s,defs),top:s.deck.slice(0,3).map(describe),
    stored:storedCards(s).map(describe),remaining:Math.max(0,s.deck.findIndex(c=>c.type===TRACKER)),
    setup:s.phase==='setup'?s.deck.map(describe):null,final:s.over?s.deck.filter(c=>c.type!==TRACKER).map(describe):null,
    moves:legalMoves(s,defs),events:copy(s.events)};
}
