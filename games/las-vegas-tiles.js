// Pure rules for the first audited Royale tile subset. Not a full Royale mode.
// All cash rewards are actual banknote objects; no synthetic money.
export const PILOT_TILES=Object.freeze(['A2','C1','D1']);
export const TILE_NAMES=Object.freeze({A1:'Lucky Punch',A2:'Jackpot',B1:'Prime Time',B2:'Fifty Fifty',C1:'High Five',C2:'Bad Luck',D1:'Pay Day',D2:'Power Play',E1:'No Entry',E2:'Knockout',F1:'Block It',F2:'Handicap',G1:'Black Box',G2:'Double Down',H1:'Nice Dice',H2:'My Choice'});
// Prefer a single note. Search combinations in descending value order if necessary.
export function exactBankPayment(bank,value){
 if(value===0)return [];
 const direct=bank.findIndex(b=>b.value===value);if(direct>=0)return [direct];
 const order=bank.map((b,i)=>({value:b.value,i})).sort((a,b)=>b.value-a.value);
 const memo=new Set();
 function pick(from,left){if(left===0)return [];if(left<0||from>=order.length)return null;const key=from+':'+left;if(memo.has(key))return null;memo.add(key);for(let j=from;j<order.length;j++){const x=order[j];if(x.value>left)continue;const tail=pick(j+1,left-x.value);if(tail)return [x.i,...tail];}return null;}
 return pick(0,value);
}
function reward(s,seat,value,tile){
 const indices=exactBankPayment(s.bank,value);
 if(!indices)throw Error('Bank cannot make exact reward: '+value);
 const notes=indices.map(i=>s.bank[i]);for(const i of indices.slice().sort((a,b)=>b-a))s.bank.splice(i,1);
 s.wallets[seat].push(...notes);s.bonusAwards.push({seat,tile,bills:notes});
}
export function initTiles(s){
 s.tiles=s.specialTiles.map((id,i)=>({id,face:i+1,jackpot:30000,highFiveOwner:null}));
 s.bonusAwards=[];
}
export function activateTile(s,face,seat,before,rng){
 const t=s.tiles.find(x=>x.face===face);if(!t)return;
 const c=s.casinos[face-1];
 if(t.id==='A2'){
  const dice=[1+rng.int(6),1+rng.int(6)],hit=dice[0]===dice[1]||dice[0]+dice[1]===7;
  s.tileEvent={tile:t.id,face,seat,dice,hit,amount:hit?t.jackpot:0};
  if(hit){reward(s,seat,t.jackpot,t.id);t.jackpot=30000;}
  else t.jackpot=Math.min(80000,t.jackpot+10000);
 }else if(t.id==='C1'){
  if(t.highFiveOwner===null&&before<5&&c.counts[seat]>=5){t.highFiveOwner=seat;s.tileEvent={tile:t.id,face,seat,token:true};}
 }else if(t.id==='D1'){
  const count=s.casinos.filter(x=>x.counts[seat]>0).length;
  s.tileEvent={tile:t.id,face,seat,amount:count*10000};
  if(count<=2)s.chips[seat]+=count;else reward(s,seat,count*10000,t.id);
 }
}
export function settleTiles(s){for(const t of s.tiles)if(t.id==='C1'&&t.highFiveOwner!==null)reward(s,t.highFiveOwner,100000,t.id);}
