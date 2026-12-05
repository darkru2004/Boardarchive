// Royale rule primitives; only explicitly selected internal pilot tiles are supported.
// Physical note identities remain authoritative. No public mode until bank and cross-tile QA.
export const PILOT_TILES=Object.freeze(['A1','A2','B1','B2','C1','C2','D1','E2','F1','G2']);
export const TILE_NAMES=Object.freeze({A1:'Lucky Punch',A2:'Jackpot',B1:'Prime Time',B2:'Fifty Fifty',C1:'High Five',C2:'Bad Luck',D1:'Pay Day',D2:'Power Play',E1:'No Entry',E2:'Knockout',F1:'Block It',F2:'Handicap',G1:'Black Box',G2:'Double Down',H1:'Nice Dice',H2:'My Choice'});
const sum=a=>a.reduce((v,b)=>v+b.value,0);
const weight=d=>d.big?2:1;
const d6=rng=>1+rng.int(6);
const two=rng=>[d6(rng),d6(rng)];
const total=a=>a[0]+a[1];
const rewardSteps=[0,0,20000,30000,40000,50000,60000];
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
function reward(s,seat,value,tile){
 if(!value)return;
 const notes=exchange(s.bank,s.wallets[seat],value);
 if(!notes){s.bankIssues.push({seat,tile,amount:value});return;}
 s.bonusAwards.push({seat,tile,bills:notes,amount:value});
}
function penalty(s,seat,value,tile){
 const wallet=s.wallets[seat],chips=s.chips[seat],available=sum(wallet)+chips*10000;
 const due=Math.min(available,value);
 for(let k=0;k<=Math.min(chips,due/10000);k++){if(exchange(wallet,s.bank,due-k*10000)){s.chips[seat]-=k;return;}}
 s.bankIssues.push({seat,tile,amount:-due});
}
const choice=(s,t,seat,step,extra={})=>{s.pendingTile={tile:t.id,face:t.face,seat,step,...extra};};
const end=s=>{s.pendingTile=null;};
function placeExtra(s,seat,face,d){const c=s.casinos[face-1];c.counts[seat]+=weight(d);c.pieces[seat].push({...d,face});}
function removePiece(s,c,seat,i){const d=c.pieces[seat].splice(i,1)[0];c.counts[seat]-=weight(d);return d;}
function firstWinner(counts){const eligible=counts.map((v,i)=>({v,i})).filter(x=>x.v>0&&counts.filter(v=>v===x.v).length===1).sort((a,b)=>b.v-a.v);return eligible[0]?.i??null;}
export function initTiles(s){
 const n=s.players.length;
 s.tiles=s.specialTiles.map((id,i)=>({id,face:i+1,jackpot:30000,highFiveOwner:null,clusters:[1,1,2,2,3],bar:Array.from({length:n},()=>[]),side:Array.from({length:n},()=>[])}));
 s.bonusAwards=[];s.bankIssues??=[];s.pendingTile=null;s.prePayoutDone=false;
}
export function activateTile(s,face,seat,before,rng){
 const t=s.tiles.find(x=>x.face===face);if(!t)return;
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
 }else if(t.id==='E2'){
  for(const d of t.bar[seat])s.remaining[seat][d.big?'big':'own']++;t.bar[seat]=[];
  const targets=s.players.map((_,i)=>i).filter(i=>i!==seat&&t.bar[i].length<2&&(s.remaining[i].own+s.remaining[i].big)>0);
  if(targets.length)choice(s,t,targets[0],'knockout',{actor:seat,targets});
 }else if(t.id==='F1'){
  if(t.clusters.length)choice(s,t,seat,'block');
 }else if(t.id==='G2'){
  if(c.pieces[seat].length)choice(s,t,seat,'double');
 }
}
export function tileMoves(s){
 const p=s.pendingTile;if(!p)return [];
 const t=s.tiles.find(x=>x.face===p.face),c=s.casinos[p.face-1],seat=p.seat;
 const m=(action,extra={})=>({type:'tile',action,...extra});
 switch(p.step){
 case 'hide':case 'guess':return [1,2,3].map(count=>m(p.step,{count}));
 case 'higher-lower':return [m('cash'),...(p.level<6?[m('higher'),m('lower')]:[])];
 case 'knockout':return ['own','big'].filter(kind=>s.remaining[seat][kind]>0).map(kind=>m('knockout',{kind}));
 case 'block':return t.clusters.flatMap((count,i)=>s.casinos.map(x=>m('block',{cluster:i,target:x.face})));
 case 'double':{const dice=c.pieces[seat],own=dice.filter(d=>!d.big).length,big=dice.some(d=>d.big);return Array.from({length:own+1},(_,count)=>[m('double',{count,big:false}),...(big?[m('double',{count,big:true})]:[])]).flat();}
 case 'prime':return [0,1,2,3].map(mask=>m('prime',{mask}));
 default:throw Error('Unsupported tile step '+p.step);
 }
}
export function applyTile(s,m,rng){
 const p=s.pendingTile,t=s.tiles.find(x=>x.face===p.face),seat=p.seat,c=s.casinos[p.face-1];
 if(!tileMoves(s).some(x=>Object.keys(x).every(k=>x[k]===m[k])&&Object.keys(x).length===Object.keys(m).length))throw Error('Illegal tile choice');
 if(p.step==='hide'){choice(s,t,(seat+1)%s.players.length,'guess',{actor:seat,secret:m.count});return;}
 if(p.step==='guess'){const hit=m.count===p.secret;s.tileEvent={tile:t.id,face:t.face,seat:p.actor,guess:m.count,secret:p.secret,hit};if(!hit){if(p.secret===1)s.chips[p.actor]+=2;else reward(s,p.actor,p.secret===2?30000:40000,t.id);}end(s);return;}
 if(p.step==='higher-lower'){
  if(m.action==='cash'){const v=rewardSteps[p.level];if(v===20000)s.chips[seat]+=2;else reward(s,seat,v,t.id);end(s);return;}
  const dice=two(rng),a=total(p.dice),b=total(dice),hit=m.action==='higher'?b>a:b<a;
  s.tileEvent={tile:t.id,face:t.face,seat,dice,previous:p.dice,hit};
  if(!hit)end(s);else choice(s,t,seat,'higher-lower',{dice,level:p.level+1});return;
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
 if(p.step==='prime'){
  p.dice.forEach((face,i)=>{if(m.mask&(1<<i))placeExtra(s,seat,face,{big:false,extra:true});});end(s);return;
 }
}
export function beginPayoutTiles(s,rng){
 if(s.prePayoutDone)return;s.prePayoutDone=true;
 const t=s.tiles.find(x=>x.id==='B1');if(t){const win=firstWinner(s.casinos[t.face-1].counts);if(win!==null&&win<s.players.length)choice(s,t,win,'prime',{dice:two(rng)});}
}
export function settleTiles(s){
 for(const t of s.tiles){
  if(t.id==='C1'&&t.highFiveOwner!==null)reward(s,t.highFiveOwner,100000,t.id);
  if(t.id==='C2'){const counts=s.casinos[t.face-1].counts.slice(0,s.players.length),min=Math.min(...counts);counts.forEach((v,i)=>{if(v===min)penalty(s,i,50000,t.id);});}
  if(t.id==='G2'){const counts=t.side.map(ds=>ds.reduce((n,d)=>n+weight(d),0));const winners=counts.map((v,i)=>({v,i})).filter(x=>x.v>0&&counts.filter(v=>v===x.v).length===1).sort((a,b)=>b.v-a.v);if(winners[0])reward(s,winners[0].i,60000,t.id);if(winners[1])reward(s,winners[1].i,30000,t.id);}
 }
}
export function chooseTile(s,traits,rng){
 const p=s.pendingTile,ms=tileMoves(s),seat=p.seat;
 const risk=traits.risk??5;
 if(p.step==='higher-lower'){const v=total(p.dice);if(p.level>=2&&Math.abs(v-7)<(p.level+1)*(11-risk)/10)return ms[0];return ms.find(m=>m.action===(v<7?'higher':'lower'))??ms[0];}
 if(p.step==='knockout')return ms.find(m=>m.kind==='own')??ms[0];
 if(p.step==='double'){const c=s.casinos[p.face-1],max=Math.max(...c.counts.filter((_,i)=>i!==seat));return ms.filter(m=>c.counts[seat]-m.count-(m.big?2:0)>max).sort((a,b)=>(b.count+2*+b.big)-(a.count+2*+a.big))[0]??ms[0];}
 if(p.step==='prime')return ms.find(m=>m.mask===3);
 if(p.step==='block'){const ranked=ms.map(m=>({m,score:Math.max(...s.casinos[m.target-1].counts.slice(0,s.players.length).filter((_,i)=>i!==seat))-s.casinos[m.target-1].counts[seat]}));return ranked.sort((a,b)=>b.score-a.score)[0].m;}
 return rng.pick(ms);
}
