// Royale rule primitives; complete tile set remains gated on exact-bank settlement.
// Physical note identities remain authoritative. No public mode until bank and cross-tile QA.
export const PILOT_TILES=Object.freeze(['A1','A2','B1','B2','C1','C2','D1','D2','E1','E2','F1','F2','G1','G2','H1','H2']);
export const TILE_NAMES=Object.freeze({A1:'Lucky Punch',A2:'Jackpot',B1:'Prime Time',B2:'Fifty Fifty',C1:'High Five',C2:'Bad Luck',D1:'Pay Day',D2:'Power Play',E1:'No Entry',E2:'Knockout',F1:'Block It',F2:'Handicap',G1:'Black Box',G2:'Double Down',H1:'Nice Dice',H2:'My Choice'});
const sum=a=>a.reduce((v,b)=>v+b.value,0);
const weight=d=>d.big?2:1;
const d6=rng=>1+rng.int(6);
const two=rng=>[d6(rng),d6(rng)];
const total=a=>a[0]+a[1];
export const rewardSteps=[0,0,10000,30000,40000,60000];
// Printed track, clockwise from arrow (verified against component photograph).
export const ENTRY_TRACK=[0,20000,0,30000,0,10000];
export const BOX_VALUES=[0,0,0,20000,20000,60000];
export const closedFace=s=>s.tiles?.find(t=>t.id==='E1')?.closed??null;
export const openCasino=(s,face)=>closedFace(s)!==face;
export function randomTiles(rng){return rng.shuffle('ABCDEFGH'.split('')).slice(0,3).map(x=>x+(1+rng.int(2)));}
// Payout from actual banknotes, or exact net exchange against the recipient's wallet.
export function exactBankPayment(bank,value){
 if(value===0)return [];
 const direct=bank.findIndex(b=>b.value===value);if(direct>=0)return [direct];
 const order=bank.map((b,i)=>({value:b.value,i})).sort((a,b)=>b.value-a.value);
 const memo=new Set();
 function pick(from,left){if(left===0)return [];if(left<0||from>=order.length)return null;const key=from+':'+left;if(memo.has(key))return null;memo.add(key);for(let j=from;j<order.length;j++){const x=order[j];if(x.value>left)continue;const tail=pick(j+1,left-x.value);if(tail)return [x.i,...tail];}return null;}
 return pick(0,value);
}
function take(pool,indices){const notes=indices.map(i=>pool[i]);for(const i of indices.slice().sort((a,b)=>b-a))pool.splice(i,1);return notes;}
function exchange(from,to,amount){if(amount===0)return [];for(let change=0;change<=Math.min(sum(to),100000);change+=10000){const a=exactBankPayment(from,amount+change),b=exactBankPayment(to,change);if(a&&b){const paid=take(from,a),returned=take(to,b);from.push(...returned);to.push(...paid);return paid;}}return null;}

// Optional internal digital-change policy. Never used by the strict original-note mode.
// Every exchanged note is retired with provenance; monetary value stays constant.
function digitalExchange(s,from,to,amount,tile){
 if(amount===0)return [];if(sum(from)<amount)return null;
 const sorted=from.map((b,i)=>({i,value:b.value})).sort((a,b)=>a.value-b.value);
 let selected=[],value=0;for(const x of sorted){selected.push(x.i);value+=x.value;if(value>=amount)break;}
 const original=take(from,selected);s.changeLedger??=[];s.changeSerial??=0;
 const issue=v=>{const notes=[];while(v>0){const value=Math.min(100000,v);notes.push({id:'exchange-'+(++s.changeSerial),value});v-=value;}return notes;};
 const paid=issue(amount),change=issue(value-amount);to.push(...paid);from.push(...change);
 s.changeLedger.push({tile,round:s.round,serial:s.serial,retired:original,issued:[...paid,...change]});return paid;
}

function reward(s,seat,value,tile){
 if(!value)return;
 const notes=exchange(s.bank,s.wallets[seat],value)??(s.bankChange==='digital'?digitalExchange(s,s.bank,s.wallets[seat],value,tile):null);
 if(!notes){s.bankIssues.push({seat,tile,amount:value,round:s.round,serial:s.serial});return;}
 s.bonusAwards.push({seat,tile,bills:notes,amount:value});
}
function penalty(s,seat,value,tile){
 const wallet=s.wallets[seat],cash=sum(wallet),chips=s.chips[seat],due=Math.min(cash+chips*10000,value);
 // Official rule: chips only cover a cash shortfall; bank never gives chips as change.
 const k=Math.max(0,Math.ceil((due-cash)/10000)),money=due-k*10000;
 if(k<=chips){
  const paid=exchange(wallet,s.bank,money)??(s.bankChange==='digital'?digitalExchange(s,wallet,s.bank,money,tile):null);
  if(paid!==null){s.chips[seat]-=k;return;}
 }
 s.bankIssues.push({seat,tile,amount:-due,round:s.round,serial:s.serial});
}
const choice=(s,t,seat,step,extra={})=>{s.pendingTile={tile:t.id,face:t.face,seat,step,...extra};};
const end=s=>{s.pendingTile=null;};
function placeExtra(s,seat,face,d){const c=s.casinos[face-1];c.counts[seat]+=weight(d);c.pieces[seat].push({...d,face});}
function removePiece(s,c,seat,i){const d=c.pieces[seat].splice(i,1)[0];c.counts[seat]-=weight(d);return d;}
function firstWinner(counts){const eligible=counts.map((v,i)=>({v,i})).filter(x=>x.v>0&&counts.filter(v=>v===x.v).length===1).sort((a,b)=>b.v-a.v);return eligible[0]?.i??null;}
export function initTiles(s){
 const n=s.players.length;
 s.tiles=s.specialTiles.map((id,i)=>({id,face:i+1,jackpot:30000,highFiveOwner:null,clusters:[1,1,2,2,3],bar:Array.from({length:n},()=>[]),side:Array.from({length:n},()=>[]),powerOwner:null,usedSlots:[],nice:Array(6).fill(null),park:null,closed:null,track:0}));
 s.bonusAwards=[];s.bankIssues??=[];s.pendingTile=null;s.prePayoutDone=false;s.penaltiesDone=false;s.boxDone=false;s.activationContext=null;
 const h=s.tiles.find(t=>t.id==='F2');if(h)for(const c of s.casinos){const count=c.face<=3?1:2;for(let j=0;j<count;j++){c.counts[n+1]++;c.pieces[n+1].push({face:c.face,gray:true});}}
}
export function activateTile(s,face,seat,before,rng){
 const t=s.tiles.find(x=>x.face===face);if(!t||!openCasino(s,face))return;
 const c=s.casinos[face-1];
 if(t.id==='A1')choice(s,t,seat,'hide',{actor:seat});
 else if(t.id==='A2'){
  const dice=two(rng),hit=dice[0]===dice[1]||total(dice)===7;
  s.tileEvent={tile:t.id,face,seat,dice,hit,amount:hit?t.jackpot:0};
  if(hit){reward(s,seat,t.jackpot,t.id);t.jackpot=30000;}
  else t.jackpot=Math.min(80000,t.jackpot+10000);
 }else if(t.id==='B2'){choice(s,t,seat,'higher-lower',{dice:two(rng),level:1});}
 else if(t.id==='C1'){
  if(t.highFiveOwner===null&&before<5&&c.counts[seat]>=5){t.highFiveOwner=seat;s.tileEvent={tile:t.id,face,seat,token:true};}
 }else if(t.id==='D1'){
  const count=s.casinos.filter(x=>x.counts[seat]>0).length;
  s.tileEvent={tile:t.id,face,seat,amount:count*10000};
  if(count<=2)s.chips[seat]+=count;else reward(s,seat,count*10000,t.id);
 }else if(t.id==='D2'){refreshPower(s,seat);
 }else if(t.id==='E1'){choice(s,t,seat,'close');
 }else if(t.id==='E2'){
  for(const d of t.bar[seat])s.remaining[seat][d.big?'big':'own']++;t.bar[seat]=[];
  const targets=s.players.map((_,i)=>i).filter(i=>i!==seat&&t.bar[i].length<2&&(s.remaining[i].own+s.remaining[i].big)>0);
  if(targets.length)choice(s,t,targets[0],'knockout',{actor:seat,targets});
 }else if(t.id==='F1'){
  if(t.clusters.length)choice(s,t,seat,'block');
 }else if(t.id==='F2'){choice(s,t,seat,'handicap');
 }else if(t.id==='G2'){
  if(c.pieces[seat].length)choice(s,t,seat,'double');
 }else if(t.id==='H1'){if(s.activationContext?.seat===seat)choice(s,t,seat,'nice');
 }else if(t.id==='H2'){choice(s,t,seat,'my-choice',{dice:two(rng)});}

}

// Power Play only transfers to the activator when that player is the unique leader.
// Other effects can remove the current owner's entitlement.
export function refreshPower(s,activator=null){
 const t=s.tiles?.find(x=>x.id==='D2');if(!t)return;
 const c=s.casinos[t.face-1],max=Math.max(...c.counts),leaders=c.counts.flatMap((n,i)=>n===max&&n>0?[i]:[]);
 const leader=leaders.length===1&&leaders[0]<s.players.length?leaders[0]:null;
 if(leader===null||t.powerOwner!==leader)t.powerOwner=null;
 if(leader!==null&&activator===leader)t.powerOwner=leader;
}
export function powerMoves(s){
 const t=s.tiles?.find(x=>x.id==='D2'&&x.powerOwner===s.seat);
 if(!t)return [];
 return ['own','big'].filter(kind=>s.remaining[s.seat][kind]>0).flatMap(kind=>s.casinos.filter(c=>openCasino(s,c.face)).map(c=>({type:'power',kind,face:c.face})));
}
export function usePower(s,m,rng){
 const seat=s.seat,c=s.casinos[m.face-1],before=c.counts[seat];
 s.remaining[seat][m.kind]--;placeExtra(s,seat,m.face,{big:m.kind==='big'});
 s.activationContext=null;activateTile(s,m.face,seat,before,rng);refreshPower(s);
}
function maneuverMoves(s,seat,m){
 const out=[m('skip')];
 for(const c of s.casinos.filter(c=>openCasino(s,c.face))){
  for(const kind of ['own','big'])if(s.remaining[seat][kind]>0)out.push(m('rotate',{target:c.face,kind}));
  const pieces=c.pieces[seat];for(let i=0;i<pieces.length;i++)if(!pieces[i].extra)out.push(m('retrieve',{target:c.face,index:i}));
 }
 return out;
}
function niceMoves(s,t,seat,m){
 const ctx=s.activationContext;if(!ctx||ctx.seat!==seat)return [m('skip')];
 const out=[m('skip')],seen=new Set();
 for(const d of ctx.rolled){
  const kind=d.big?'big':'own',key=d.face+':'+kind;if(seen.has(key)||!openCasino(s,d.face))continue;seen.add(key);
  if(d.face===ctx.face&&ctx.face===t.face&&openCasino(s,t.face)){const c=s.casinos[t.face-1];if(c.pieces[seat].some(x=>!x.extra&&!!x.big===!!d.big))out.push(m('nice',{target:d.face,kind,source:'placed'}));}
  else if(d.face!==ctx.face&&s.remaining[seat][kind]>0)out.push(m('nice',{target:d.face,kind,source:'rolled'}));
 }
 return out;
}

export function tileMoves(s){
 const p=s.pendingTile;if(!p)return [];
 const t=s.tiles.find(x=>x.face===p.face),c=s.casinos[p.face-1],seat=p.seat;
 const m=(action,extra={})=>({type:'tile',action,...extra});
 switch(p.step){
 case 'hide':case 'guess':return [1,2,3].map(count=>m(p.step,{count}));
 case 'higher-lower':return [m('cash'),...(p.level<rewardSteps.length-1?[m('higher'),m('lower')]:[])];
 case 'knockout':return ['own','big'].filter(kind=>s.remaining[seat][kind]>0).map(kind=>m('knockout',{kind}));
 case 'block':return t.clusters.flatMap((count,i)=>s.casinos.filter(x=>openCasino(s,x.face)).map(x=>m('block',{cluster:i,target:x.face})));
 case 'double':{const dice=c.pieces[seat],own=dice.filter(d=>!d.big).length,big=dice.some(d=>d.big);return Array.from({length:own+1},(_,count)=>[m('double',{count,big:false}),...(big?[m('double',{count,big:true})]:[])]).flat();}
 case 'prime':return [0,1,2,3].filter(mask=>p.dice.every((face,i)=>!(mask&(1<<i))||openCasino(s,face))).map(mask=>m('prime',{mask}));
 case 'close':return [...(t.closed!==null?[m('skip')]:[]),...s.casinos.filter(c=>c.face!==t.face&&c.face!==t.closed).map(c=>m('close',{target:c.face}))];
 case 'box-split':return Array.from({length:62},(_,i)=>i+1).filter(mask=>(mask&1)===1).map(mask=>m('box-split',{mask}));
 case 'box-pick':return [0,1].map(pile=>m('box-pick',{pile}));
 case 'handicap':return [m('skip'),...s.casinos.filter(c=>openCasino(s,c.face)&&c.counts[s.players.length+1]>0).flatMap(c=>Array.from({length:9},(_,slot)=>slot).filter(slot=>!t.usedSlots.includes(slot)).map(slot=>m('handicap',{target:c.face,slot})))];
 case 'maneuver':return maneuverMoves(s,seat,m);
 case 'nice':return niceMoves(s,t,seat,m);
 case 'my-choice':return [...new Set(p.dice)].map(value=>m('my-choice',{value}));
 case 'activate-other':return [m('skip'),...s.tiles.filter(x=>x.id!==t.id&&openCasino(s,x.face)).map(x=>m('activate-other',{target:x.face}))];
 case 'park':return [m('skip'),...['own','big'].filter(kind=>s.remaining[seat][kind]>0).map(kind=>m('park',{kind}))];
 default:throw Error('Unsupported tile step '+p.step);
 }
}
export function applyTile(s,m,rng){
 const p=s.pendingTile,t=s.tiles.find(x=>x.face===p.face),seat=p.seat,c=s.casinos[p.face-1];
 if(!tileMoves(s).some(x=>Object.keys(x).every(k=>x[k]===m[k])&&Object.keys(x).length===Object.keys(m).length))throw Error('Illegal tile choice');
 if(p.step==='hide'){choice(s,t,(seat+1)%s.players.length,'guess',{actor:seat,secret:m.count});return;}
 if(p.step==='guess'){const hit=m.count===p.secret;s.tileEvent={tile:t.id,face:t.face,seat:p.actor,guess:m.count,secret:p.secret,hit};if(!hit){if(p.secret===1)s.chips[p.actor]+=2;else reward(s,p.actor,p.secret===2?30000:40000,t.id);}end(s);return;}
 if(p.step==='higher-lower'){
  if(m.action==='cash'){const v=rewardSteps[p.level];if(v===10000)s.chips[seat]++;else reward(s,seat,v,t.id);end(s);return;}
  const dice=two(rng),a=total(p.dice),b=total(dice),hit=m.action==='higher'?b>a:b<a;
  s.tileEvent={tile:t.id,face:t.face,seat,dice,previous:p.dice,hit};
  if(!hit)end(s);else choice(s,t,seat,'higher-lower',{dice,level:p.level+1});return;
 }
 if(p.step==='close'){
  if(m.action==='skip'){end(s);return;}t.closed=m.target;t.track=(t.track+1)%ENTRY_TRACK.length;const v=ENTRY_TRACK[t.track];if(v<=20000)s.chips[seat]+=v/10000;else reward(s,seat,v,t.id);end(s);return;
 }
 if(p.step==='box-split'){
  const a=BOX_VALUES.filter((_,i)=>m.mask&(1<<i)),b=BOX_VALUES.filter((_,i)=>!(m.mask&(1<<i)));
  // Randomize orientation so the winner cannot infer the contents from the mask.
  const piles=rng.int(2)?[b,a]:[a,b];choice(s,t,p.winner,'box-pick',{piles,sizes:piles.map(x=>x.length),splitter:seat});return;
 }
 if(p.step==='box-pick'){
  const v=p.piles[m.pile].reduce((a,value)=>a+value,0);if(v===20000)s.chips[seat]+=2;else reward(s,seat,v,t.id);
  s.tileEvent={tile:t.id,seat,amount:v};end(s);return;
 }
 if(p.step==='knockout'){
  s.remaining[seat][m.kind]--;t.bar[seat].push({big:m.kind==='big'});
  const targets=p.targets.slice(1);if(targets.length)choice(s,t,targets[0],'knockout',{actor:p.actor,targets});else end(s);return;
 }
 if(p.step==='block'){
  const count=t.clusters.splice(m.cluster,1)[0],gray=s.players.length+1,dst=s.casinos[m.target-1];
  for(let i=0;i<count;i++){dst.counts[gray]++;dst.pieces[gray].push({face:m.target,gray:true});}
  end(s);return;
 }
 if(p.step==='double'){
  for(let k=0;k<m.count;k++)t.side[seat].push(removePiece(s,c,seat,c.pieces[seat].findIndex(d=>!d.big)));
  if(m.big)t.side[seat].push(removePiece(s,c,seat,c.pieces[seat].findIndex(d=>d.big)));
  end(s);return;
 }
 if(p.step==='handicap'){
  if(m.action==='skip'){end(s);return;}const gray=s.players.length+1,dst=s.casinos[m.target-1];dst.counts[gray]--;dst.pieces[gray].pop();t.usedSlots.push(m.slot);
  if(m.slot<2){s.chips[seat]++;end(s);}else if(m.slot<5){reward(s,seat,30000,t.id);end(s);}else choice(s,t,seat,'maneuver');return;
 }
 if(p.step==='maneuver'){
  if(m.action==='rotate'){s.remaining[seat][m.kind]--;placeExtra(s,seat,m.target,{big:m.kind==='big'});}
  if(m.action==='retrieve'){const d=removePiece(s,s.casinos[m.target-1],seat,m.index);s.remaining[seat][d.big?'big':'own']++;}
  end(s);return;
 }
 if(p.step==='nice'){
  if(m.action==='skip'){end(s);return;}const i=m.target-1,prior=t.nice[i];
  const d={face:m.target,big:m.kind==='big'};
  if(m.source==='placed'){const src=s.casinos[t.face-1];removePiece(s,src,seat,src.pieces[seat].findIndex(x=>!x.extra&&!!x.big===d.big));}else s.remaining[seat][m.kind]--;
  if(prior)placeExtra(s,prior.seat,m.target,prior.die);
  t.nice[i]={seat,die:d};end(s);return;
 }
 if(p.step==='my-choice'){
  if(m.value===1||m.value===2){s.chips[seat]+=m.value;end(s);}
  else if(m.value===3){reward(s,seat,30000,t.id);end(s);}
  else if(m.value===4)choice(s,t,seat,'activate-other');
  else if(m.value===5)choice(s,t,seat,'maneuver');
  else choice(s,t,seat,'park');
  return;
 }
 if(p.step==='activate-other'){
  end(s);if(m.action!=='skip'){const dst=s.casinos[m.target-1];activateTile(s,m.target,seat,dst.counts[seat],rng);}return;
 }
 if(p.step==='park'){
  if(m.action!=='skip'){if(t.park)s.remaining[t.park.seat][t.park.kind]++;s.remaining[seat][m.kind]--;t.park={seat,kind:m.kind};}end(s);return;
 }
 if(p.step==='prime'){
  p.dice.forEach((face,i)=>{if(m.mask&(1<<i))placeExtra(s,seat,face,{big:false,extra:true});});end(s);return;
 }
}
export function beginPayoutTiles(s,rng){
 if(!s.prePayoutDone){s.prePayoutDone=true;const t=s.tiles.find(x=>x.id==='B1');if(t){const win=firstWinner(s.casinos[t.face-1].counts);if(win!==null&&win<s.players.length){choice(s,t,win,'prime',{dice:two(rng)});return;}}}
 settlePenalties(s);
 if(!s.boxDone){s.boxDone=true;const t=s.tiles.find(x=>x.id==='G1');if(t){const winner=firstWinner(s.casinos[t.face-1].counts);if(winner!==null&&winner<s.players.length)choice(s,t,(winner+1)%s.players.length,'box-split',{winner});}}
}
function settlePenalties(s){if(s.penaltiesDone)return;s.penaltiesDone=true;
 for(const t of s.tiles.filter(t=>t.id==='C2')){const counts=s.casinos[t.face-1].counts.slice(0,s.players.length),min=Math.min(...counts);counts.forEach((v,i)=>{if(v===min)penalty(s,i,50000,t.id);});}}
export function settleTiles(s){
 settlePenalties(s);
 for(const t of s.tiles){
  if(t.id==='C1'&&t.highFiveOwner!==null)reward(s,t.highFiveOwner,100000,t.id);
  if(t.id==='H1')t.nice.forEach((slot,i)=>{if(slot){if(i<2)s.chips[slot.seat]+=i+1;else reward(s,slot.seat,(i+1)*10000,t.id);}});
  if(t.id==='H2'&&t.park)reward(s,t.park.seat,60000,t.id);
  if(t.id==='G2'){const counts=t.side.map(ds=>ds.reduce((n,d)=>n+weight(d),0));const winners=counts.map((v,i)=>({v,i})).filter(x=>x.v>0&&counts.filter(v=>v===x.v).length===1).sort((a,b)=>b.v-a.v);if(winners[0])reward(s,winners[0].i,60000,t.id);if(winners[1])reward(s,winners[1].i,30000,t.id);}
 }
}
export function chooseTile(s,traits,rng){
 const p=s.pendingTile,ms=tileMoves(s),seat=p.seat;
 const risk=traits.risk??5;
 if(p.step==='higher-lower'){const v=total(p.dice);if(p.level>=2&&Math.abs(v-7)<(p.level+1)*(11-risk)/10)return ms[0];return ms.find(m=>m.action===(v<7?'higher':'lower'))??ms[0];}
 if(p.step==='knockout')return ms.find(m=>m.kind==='own')??ms[0];
 if(p.step==='double'){const c=s.casinos[p.face-1],max=Math.max(...c.counts.filter((_,i)=>i!==seat));return ms.filter(m=>c.counts[seat]-m.count-(m.big?2:0)>max).sort((a,b)=>(b.count+2*+b.big)-(a.count+2*+a.big))[0]??ms[0];}
 if(p.step==='prime')return ms.at(-1);
 if(p.step==='close')return ms.filter(m=>m.target).sort((a,b)=>s.casinos[b.target-1].counts[seat]-s.casinos[a.target-1].counts[seat])[0]??ms[0];
 if(p.step==='box-split'){return ms.reduce((best,m)=>{const a=BOX_VALUES.reduce((v,x,i)=>v+((m.mask&(1<<i))?x:0),0);const b=BOX_VALUES.reduce((v,x,i)=>v+((best.mask&(1<<i))?x:0),0);return Math.abs(a-50000)<Math.abs(b-50000)?m:best;},ms[0]);}
 if(p.step==='box-pick')return rng.pick(ms);
 if(p.step==='nice')return ms.filter(m=>m.action==='nice').sort((a,b)=>b.target-a.target)[0]??ms[0];
 if(p.step==='handicap')return ms.find(m=>m.slot>=2&&m.slot<5)??ms.find(m=>m.action==='handicap')??ms[0];
 if(p.step==='park')return ms.find(m=>m.kind==='own')??ms.find(m=>m.kind==='big')??ms[0];
 if(p.step==='my-choice')return ms.find(m=>m.value===3)??ms.find(m=>m.value===6)??ms[0];
 if(p.step==='maneuver')return ms.find(m=>m.action==='rotate')??ms[0];
 if(p.step==='block'){const ranked=ms.map(m=>({m,score:Math.max(...s.casinos[m.target-1].counts.slice(0,s.players.length).filter((_,i)=>i!==seat))-s.casinos[m.target-1].counts[seat]}));return ranked.sort((a,b)=>b.score-a.score)[0].m;}
 return rng.pick(ms);
}
