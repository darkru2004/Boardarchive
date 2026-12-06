// Highway expansion: 72 tiles, centered lateral rows, per-runner settlement.
const H=n=>13-2*Math.abs(n-7);
const key=(n,p)=>n+':'+p;
export function highwayTiles(){
 const t=[];const add=(kind,value,count)=>{for(let i=0;i<count;i++)t.push({id:kind+'-'+value+'-'+i,kind,value,faceUp:false});};
 for(let n=1;n<=6;n++)add('interstate',n,4);
 for(const [v,c] of [['accident',4],['flat',2],['fuel',2],['flood',2],['light',2],['work',1]])add('hazard',v,c);
 add('detour',-1,5);add('detour',1,5);add('fast',1,4);add('fast',2,3);add('delay',-1,4);add('delay',-2,3);add('map',1,3);add('roundabout',1,5);add('lost',-1,3);return t;
}
export function highwaySetup(n,rng,options){
 const deck=rng.shuffle(highwayTiles()),tiles={};
 for(let col=2;col<=12;col++)for(let p=1;p<H(col);p++)tiles[key(col,p)]=deck.shift();
 return {tiles,items:Array.from({length:n},()=>[]),reminders:Array.from({length:n},()=>[]),limit:3,used:0,onePerRoll:!!options.onePerRoll,discardRoundabout:!!options.discardRoundabout,pending:null};
}
export function nextHighwayTurn(s){
 const h=s.highway;if(!h)return;
 const r=h.reminders[s.seat];h.limit=r.includes(-1)?2:r.includes(1)?4:3;h.reminders[s.seat]=[];h.used=0;h.pending=null;
}
export function lateral(n,p,dir){const to=2+(n-2+dir+11)%11;return {n:to,p:p+(H(to)-H(n))/2};}
export function directions(n,p){return [{n,p:p+1},{n,p:p-1},lateral(n,p,-1),lateral(n,p,1)];}
export function itemMoves(s){
 const h=s.highway;if(!h||h.onePerRoll&&h.used)return [];
 return h.items[s.seat].flatMap(t=>s.dice.flatMap((d,i)=>d===t.value?[]:[{type:'interstate',id:t.id,index:i}]));
}
export function useItem(s,m){const h=s.highway,items=h.items[s.seat],i=items.findIndex(t=>t.id===m.id);if(i<0)throw Error('Unknown interstate');s.dice[m.index]=items[i].value;items.splice(i,1);h.used++;}
export function beginSettlement(s){
 s.highway.pending={queue:Object.entries(s.active).map(([n,p])=>({n:+n,p})),current:null,visited:[],resolved:[],earned:[],reminders:[]};s.phase='resolve';
}
function complete(s,keep){
 const p=s.highway.pending;if(keep)p.resolved.push(p.current);
 p.current=null;p.visited=[];s.phase='resolve';
}
function advance(s){
 const h=s.highway,p=h.pending;
 for(let i=0;i<100;i++){
  const c=p.current,k=key(c.n,c.p);
  if(c.p<=0||s.claimed[c.n]!==null){complete(s,false);return;}
  if(c.p>=H(c.n)){c.p=H(c.n);complete(s,true);return;}
  if(p.visited.includes(k)){complete(s,true);return;}
  p.visited.push(k);
  const t=h.tiles[k];if(!t){complete(s,true);return;}
  t.faceUp=true;
  switch(t.kind){
   case 'interstate':p.earned.push(t);delete h.tiles[k];complete(s,true);return;
   case 'map':case 'lost':p.reminders.push(t.value);delete h.tiles[k];complete(s,true);return;
   case 'hazard':s.phase='hazard-roll';return;
   case 'roundabout':s.phase='roundabout';return;
   case 'detour':p.current=lateral(c.n,c.p,t.value);break;
   case 'fast':case 'delay':p.current={n:c.n,p:c.p+t.value};break;
   default:throw Error('Unknown tile');
  }
 }
 throw Error('Resolution overflow');
}
export function settlementMoves(s){
 const h=s.highway,p=h.pending;
 if(s.phase==='resolve')return p.queue.length?p.queue.map((c,i)=>({type:'resolve',index:i})):[{type:'bank'}];
 if(s.phase==='roundabout')return directions(p.current.n,p.current.p).map((_,index)=>({type:'direction',index}));
 if(s.phase==='hazard-roll')return [{type:'hazard-roll'}];
 if(s.phase==='hazard-check')return [{type:'hazard-check'},...itemMoves(s)];
 return null;
}
export function resolveMove(s,m,rng,pairings){
 const h=s.highway,p=h.pending;
 if(m.type==='resolve'){p.current=p.queue.splice(m.index,1)[0];p.visited=[];advance(s);}
 else if(m.type==='direction'){const c=p.current;if(h.discardRoundabout)delete h.tiles[key(c.n,c.p)];p.current=directions(c.n,c.p)[m.index];advance(s);}
 else if(m.type==='hazard-roll'){s.dice=Array.from({length:4},()=>1+rng.int(6));h.used=0;s.phase='hazard-check';}
 else if(m.type==='hazard-check'){const c=p.current,success=pairings(s.dice).some(a=>a.includes(c.n));if(success)delete h.tiles[key(c.n,c.p)];complete(s,success);}
 else if(m.type==='interstate')useItem(s,m);
 else throw Error('Invalid resolution action');
}
export function settlementPositions(s){
 const h=s.highway,p=h.pending,a={};for(const c of p.resolved)a[c.n]=Math.max(a[c.n]??0,c.p);
 h.items[s.seat].push(...p.earned);h.reminders[s.seat].push(...p.reminders);h.pending=null;return a;
}
export function publicHighway(s){for(const [k,t] of Object.entries(s.highway.tiles))if(!t.faceUp)s.highway.tiles[k]={faceUp:false};return s;}
