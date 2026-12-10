const makeEngine = function makeEngine(){
 const rows=[
 ['sushi','초밥집','red',[1],2,5,'cup',3],['wheat','밀밭','blue',[1,2],1,5,'grain',1],['vineyard','포도밭','blue',[2],1,5,'fruit',2],['bakery','빵집','green',[2,3],1,5,'bread',2],['cafe','카페','red',[3],1,5,'cup',2],['flower','꽃밭','blue',[4],2,5,'flower',2],['store','편의점','green',[4],1,5,'bread',3],['forest','숲','blue',[5],3,5,'gear',2],['flower-shop','꽃집','green',[6],1,3,'combo',3,'flower'],['business','비즈니스 센터','purple',[6],3,3,'major',0],['corn','옥수수밭','blue',[7],2,5,'grain',3],['stadium','경기장','purple',[7],3,3,'major',3],['hamburger','햄버거 가게','red',[8],1,5,'cup',2],['furniture','가구 공장','green',[8],4,3,'combo',4,'gear'],['district','상업 지구','purple',[8,9],3,3,'major',0],['winery','와이너리','green',[9],3,3,'combo',3,'fruit'],['family','패밀리 레스토랑','red',[9,10],2,5,'cup',2],['apple','사과 과수원','blue',[10],1,5,'fruit',3],['warehouse','식품 창고','green',[10,11],2,3,'combo',2,'cup'],['mine','광산','blue',[11,12],4,5,'gear',6]];
 const lm=[
 ['airport','공항',[12,16,22],'all','건설하지 않은 자기 턴에 은행 +5'],['amusement','놀이공원',[12,16,22],'all','더블이면 추가 턴'],['charter','헌장관',[12,16,22],'all','두 주사위로 수입이 없으면 +3'],['exhibit','전시관',[12,16,22],'once','10코인 초과 상대의 코인 절반 징수'],['farmers','농산물 시장',[10,14,22],'all','밀 시설 발동마다 +1'],['forge','제련소',[12,16,22],'all','톱니 시설 발동마다 +1'],['french','프랑스 레스토랑',[10,14,22],'once','상대마다 2코인 징수'],['launch','발사대',[45,38,25],'once','즉시 승리'],['loan','대출 사무소',[10],'owner','혼자 랜드마크가 없을 때만 건설; 이후 내 랜드마크 비용 -2'],['moving','이삿짐 회사',[10,14,22],'all','더블이면 오른쪽 상대에게 시설 하나 양도'],['museum','박물관',[12,16,22],'once','상대 랜드마크당 3코인 징수'],['observatory','천문대',[10,14,22],'all','발사대 비용 -5'],['park','공원',[12,16,22],'once','모든 코인을 균등 분배; 부족분 은행 보충'],['publisher','출판사',[10,14,22],'once','상대 빵 시설당 1코인 징수'],['radio','라디오 타워',[12,16,22],'once','추가 턴'],['soda','탄산음료 공장',[12,16,22],'all','컵 시설 발동마다 +1'],['mall','쇼핑몰',[10,14,22],'all','빵 시설 발동마다 +1'],['tech','기술 스타트업',[10,14,22],'all','자기 턴 합계 12면 +8'],['temple','사원',[12,16,22],'all','더블이면 상대마다 2코인 징수'],['tv','방송국',[12,16,22],'once','상대 컵 시설당 1코인 징수'],['cityhall','시청',[10,14,22],'all','한 주사위로 수입이 없으면 +2'],['renovation','리모델링 회사',[10,14,22],'all','자기 턴 합계 6이면 컵 시설당 +1'],['club','프라이빗 클럽',[12,16,22],'once','랜드마크 2개인 상대마다 5코인 징수']];
 const cards=[...rows.map(([id,name,color,rolls,cost,count,icon,pay,combo],i)=>({id,name,color,rolls,cost,count,icon,pay,combo,slot:i+1,row:rolls[0]<=6?0:1,description:id==='business'?'내 시설과 상대 시설 하나씩 교환 (선택)':id==='stadium'?'상대마다 3코인 징수':id==='district'?'10코인 초과 상대의 코인 절반 징수':combo?`은행 +${pay} × ${combo==='flower'?'꽃':combo==='gear'?'톱니':combo==='fruit'?'과일':'컵'} 시설 수`:color==='red'?`굴린 상대에게서 ${pay}코인`:`은행 +${pay}`})),...lm.map(([id,name,cost,scope,description],i)=>({id,name,cost,scope,description,color:'landmark',count:1,slot:21+i,row:2,promo:i>=20}))];
 const C=Object.fromEntries(cards.map(c=>[c.id,c])), facilities=cards.filter(c=>c.row!==2);
 const count=(p,id)=>p.city[id]||0, iconCount=(p,icon)=>facilities.reduce((a,c)=>a+(c.icon===icon?count(p,c.id):0),0);
 const owns=(p,id)=>p.landmarks.includes(id), active=(s,id)=>s.players.some(p=>owns(p,id));
 const others=(s,i)=>Array.from({length:s.players.length-1},(_,j)=>(i+s.players.length-j-1)%s.players.length);
 const copies=(p)=>facilities.filter(c=>count(p,c.id)>0);
 const rand=(rng)=>typeof rng==='function'?rng():rng.next();
 const shuffle=(a,rng)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rand(rng)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 function refill(s,row){const m=s.market[row],d=s.decks[row];while(Object.keys(m).length<5&&d.length){const id=d.pop();m[id]=(m[id]||0)+1}}
 function newGame({players,options={},rng}){
   const promo=!!options.promo,n=players.length,start=Math.floor(rand(rng)*n);
   const s={players:players.map((_,seat)=>({seat,coins:5,city:{},landmarks:[]})),promo,start,seat:start,phase:'setup',setupTurns:0,turn:0,serial:0,market:[{},{},{}],decks:[[],[],[]],dice:[],last:[],extra:false,remainingSwaps:0,received:0,winner:null};
   for(const c of cards)if(!c.promo||promo)for(let i=0;i<c.count;i++)s.decks[c.row].push(c.id);
   for(let i=0;i<3;i++){shuffle(s.decks[i],rng);refill(s,i)}ensureStats(s);return s;
 }
 const currentSeat=s=>s.seat,isOver=s=>s.winner!==null;
 function price(s,id,seat=s.seat){const p=s.players[seat],c=C[id];if(c.row!==2)return c.cost;if(id==='loan'&&(p.landmarks.length||others(s,seat).some(i=>!s.players[i].landmarks.length)))return Infinity;return Math.max(0,c.cost[Math.min(p.landmarks.length,c.cost.length-1)]-(owns(p,'loan')?2:0)-(id==='launch'&&active(s,'observatory')?5:0))}
 function legalMoves(s){
   if(isOver(s))return [];const p=s.players[s.seat];
   if(s.phase==='roll')return [{type:'roll',dice:1},{type:'roll',dice:2}];
   if(s.phase==='swap'){const out=[{type:'skip-swap'}];for(const a of copies(p))for(const seat of others(s,s.seat))for(const b of copies(s.players[seat]))if(a.id!==b.id)out.push({type:'swap',give:a.id,take:b.id,target:seat});return out;}
   if(s.phase==='move-company')return copies(p).map(c=>({type:'give',id:c.id}));
   return [{type:'pass'},...s.market.flatMap((m,row)=>s.phase==='setup'&&row===2?[]:Object.keys(m).filter(id=>price(s,id)<=p.coins).map(id=>({type:'buy',id})))]
 }
 const eq=(a,b)=>a.type===b?.type&&a.id===b.id&&a.dice===b.dice&&a.give===b.give&&a.take===b.take&&a.target===b.target;
 // Public, bounded accounting only; never used by legality, RNG or AI.
 function ensureStats(s){
   if(s.stats)return s.stats;
   return s.stats={partial:s.serial>0,rolls:Array(13).fill(0),players:s.players.map(p=>({seat:p.seat,opening:p.coins,bank:0,charged:0,paid:0,facilityCost:0,landmarkCost:0,park:0,rolls:Array(13).fill(0),one:0,two:0,doubles:0,cards:{},receivedFrom:Array(s.players.length).fill(0),paidTo:Array(s.players.length).fill(0)}))};
 }
 function statsCard(p,id){return p.cards[id]??(p.cards[id]={income:0,spent:0,built:0,activations:0,received:0,given:0})}
 function activate(s,seat,id,n=1){if(n>0)statsCard(ensureStats(s).players[seat],id).activations+=n}
 function event(s,kind,id,from,to,amount=0){
   s.last.push({kind,id,from,to,amount});
   const st=ensureStats(s),a=st.players[from],b=st.players[to];
   if(kind==='coins'){statsCard(b,id).income+=amount;if(from==null)b.bank+=amount;else{b.charged+=amount;a.paid+=amount;b.receivedFrom[from]+=amount;a.paidTo[to]+=amount}}
   if(kind==='buy'){const q=statsCard(a,id);q.spent+=amount;q.built++;if(C[id].row===2)a.landmarkCost+=amount;else a.facilityCost+=amount}
   if(kind==='redistribute'){b.park+=amount;statsCard(b,id).income+=Math.max(0,amount)}
   if(kind==='transfer'){statsCard(a,id).given++;statsCard(b,id).received++}
   if(kind==='roll'){const total=s.dice.reduce((n,d)=>n+d,0);st.rolls[total]++;b.rolls[total]++;if(s.dice.length===1)b.one++;else{b.two++;if(s.dice[0]===s.dice[1])b.doubles++}}
 }
 function cash(s,to,n,id,from=null){if(n<=0)return 0;const a=from==null?n:Math.min(n,s.players[from].coins);if(a<=0)return 0;if(from!=null)s.players[from].coins-=a;s.players[to].coins+=a;if(to===s.seat)s.received+=a;event(s,'coins',id,from,to,a);return a}
 function bonus(s,c){const b={grain:'farmers',gear:'forge',bread:'mall',cup:'soda'}[c.icon];return b&&active(s,b)?1:0}
 function transfer(s,from,to,id){const a=s.players[from],b=s.players[to];if(!count(a,id))throw Error('missing facility');if(--a.city[id]===0)delete a.city[id];b.city[id]=count(b,id)+1;event(s,'transfer',id,from,to)}
 function startBuild(s){if(s.players[s.seat].coins===0)cash(s,s.seat,1,'relief');s.phase='build'}
 function ongoing(s){
   const i=s.seat,p=s.players[i],sum=s.dice.reduce((a,b)=>a+b,0),double=s.dice.length===2&&s.dice[0]===s.dice[1];
   if(active(s,'tech')&&sum===12){activate(s,i,'tech');cash(s,i,8,'tech')}
   if(active(s,'renovation')&&sum===6){activate(s,i,'renovation');cash(s,i,iconCount(p,'cup'),'renovation')}
   if(double&&active(s,'temple')){activate(s,i,'temple');for(const j of others(s,i))cash(s,i,2,'temple',j)}
   if(!s.received&&s.dice.length===2&&active(s,'charter')){activate(s,i,'charter');cash(s,i,3,'charter')}
   if(!s.received&&s.dice.length===1&&active(s,'cityhall')){activate(s,i,'cityhall');cash(s,i,2,'cityhall')}
   if(double&&active(s,'amusement')){activate(s,i,'amusement');s.extra=true}
   if(double&&active(s,'moving')&&copies(p).length){activate(s,i,'moving');s.phase='move-company';return}
   startBuild(s);
 }
 function income(s){
   const i=s.seat,p=s.players[i],sum=s.dice.reduce((a,b)=>a+b,0),hit=facilities.filter(c=>c.rolls.includes(sum));
   for(const j of others(s,i))for(const c of hit.filter(c=>c.color==='red')){const n=count(s.players[j],c.id);if(n){activate(s,j,c.id,n);cash(s,j,n*(c.pay+bonus(s,c)),c.id,i)}}
   for(const q of s.players)for(const c of hit)if(c.color==='blue'||c.color==='green'&&q.seat===i){const n=count(q,c.id);if(n){activate(s,q.seat,c.id,n);cash(s,q.seat,n*(c.pay*(c.combo?iconCount(q,c.combo):1)+bonus(s,c)),c.id)}}
   for(const c of hit.filter(c=>c.color==='purple')){
     const n=count(p,c.id);if(!n)continue;activate(s,i,c.id,n);
     if(c.id==='stadium')for(const j of others(s,i))cash(s,i,3*n,c.id,j);
     if(c.id==='district')for(let k=0;k<n;k++)for(const j of others(s,i))if(s.players[j].coins>10)cash(s,i,Math.floor(s.players[j].coins/2),c.id,j);
     if(c.id==='business')s.remainingSwaps=n;
   }
   if(s.remainingSwaps){s.phase='swap'}else ongoing(s)
 }
 function next(s,setup=false){
   if(setup){s.setupTurns++;s.seat=(s.seat+1)%s.players.length;if(s.setupTurns===3*s.players.length){s.phase='roll';s.turn=1;s.seat=s.start}return}
   if(!s.extra)s.seat=(s.seat+1)%s.players.length;
   s.extra=false;s.phase='roll';s.turn++;s.remainingSwaps=0;
 }
 function landmark(s,id){
   const i=s.seat,p=s.players[i];
   if(id==='launch'||p.landmarks.length===3){s.winner=i;s.phase='over';return}
   if(C[id].scope==='once')activate(s,i,id);if(id==='radio')s.extra=true;
   if(id==='park'){const n=Math.ceil(s.players.reduce((a,b)=>a+b.coins,0)/s.players.length);for(const q of s.players){event(s,'redistribute',id,null,q.seat,n-q.coins);q.coins=n}}
   for(const j of others(s,i)){const q=s.players[j];let n=0;
     if(id==='exhibit'&&q.coins>10)n=Math.floor(q.coins/2);
     if(id==='french')n=2;if(id==='museum')n=3*q.landmarks.length;if(id==='publisher')n=iconCount(q,'bread');if(id==='tv')n=iconCount(q,'cup');if(id==='club'&&q.landmarks.length===2)n=5;
     cash(s,i,n,id,j);
   }
 }
 function applyMove(s,m,rng){
   if(!legalMoves(s).some(a=>eq(a,m)))throw Error('illegal move '+JSON.stringify(m));
   ensureStats(s);const i=s.seat,p=s.players[i];s.serial++;s.last=[];
   if(m.type==='roll'){s.dice=Array.from({length:m.dice},()=>1+Math.floor(rand(rng)*6));s.received=0;s.extra=false;event(s,'roll',null,i,i);income(s);return}
   if(m.type==='swap'||m.type==='skip-swap'){
     if(m.type==='swap'){transfer(s,i,m.target,m.give);transfer(s,m.target,i,m.take)}
     if(--s.remainingSwaps===0)ongoing(s);return;
   }
   if(m.type==='give'){transfer(s,i,(i+s.players.length-1)%s.players.length,m.id);startBuild(s);return}
   const setup=s.phase==='setup';
   if(m.type==='buy'){const id=m.id,c=C[id],cost=price(s,id);p.coins-=cost;if(--s.market[c.row][id]===0)delete s.market[c.row][id];refill(s,c.row);event(s,'buy',id,i,i,cost);
     if(c.row===2){p.landmarks.push(id);landmark(s,id);if(isOver(s))return}else p.city[id]=count(p,id)+1;
   }else if(!setup&&active(s,'airport')){activate(s,i,'airport');cash(s,i,5,'airport')}
   next(s,setup)
 }
 const prob=(rolls,d)=>rolls.reduce((a,n)=>a+(d===1?(n>=1&&n<=6?1/6:0):(n>=2&&n<=12?(6-Math.abs(7-n))/36:0)),0);
 function rollValue(s,i,d){
   const p=s.players[i];let v=0;
   for(const c of facilities){const q=prob(c.rolls,d);if(!q)continue;const n=count(p,c.id);
     if(c.color==='blue'||c.color==='green')v+=q*n*(c.pay*(c.combo?iconCount(p,c.combo):1)+bonus(s,c));
     if(c.color==='purple')v+=q*n*(c.id==='stadium'?others(s,i).reduce((a,j)=>a+Math.min(s.players[j].coins,3),0):c.id==='district'?others(s,i).reduce((a,j)=>a+(s.players[j].coins>10?Math.floor(s.players[j].coins/2):0),0):2);
     if(c.color==='red')for(const j of others(s,i))v-=q*Math.min(p.coins,count(s.players[j],c.id)*(c.pay+bonus(s,c)));
     if(c.color==='blue')for(const j of others(s,i))v-=.18*q*count(s.players[j],c.id)*(c.pay+bonus(s,c));
   }
   if(d===2){if(active(s,'tech'))v+=8/36;if(active(s,'temple'))v+=(s.players.length-1)/3;if(active(s,'amusement'))v+=.7;if(active(s,'moving'))v-=.35}
   if(active(s,'renovation'))v+=prob([6],d)*iconCount(p,'cup');
   return v
 }
 function cardValue(s,i,c){const p=s.players[i],n=s.players.length,d= Math.max(rollValue(s,i,1),rollValue(s,i,2)),prefer=rollValue(s,i,2)>rollValue(s,i,1)?2:1;
   const q=prob(c.rolls,prefer)*.7+prob(c.rolls,3-prefer)*.3;
   if(c.color==='red')return (n-1)*Math.max(prob(c.rolls,1),prob(c.rolls,2))*(c.pay+bonus(s,c))*.75;
   if(c.color==='purple')return q*(c.id==='stadium'?3*(n-1):c.id==='district'?2.2*(n-1):2);
   let val=q*(c.pay*(c.combo?iconCount(p,c.combo):1)+bonus(s,c))*(c.color==='blue'?1+(n-1)*.7:1);
   if(c.icon!=='combo')for(const k of facilities.filter(k=>k.combo===c.icon))val+=count(p,k.id)*k.pay*Math.max(prob(k.rolls,1),prob(k.rolls,2))*.8;
   if(d<1&&c.rolls[0]>6)val*=.7;return val;
 }
 // Estimate marginal public income across an entire table rotation, including combo and dice changes.
 function economy(s,i){
 const p=s.players[i],d=rollValue(s,i,2)>rollValue(s,i,1)?2:1;let v=rollValue(s,i,d);
 for(const j of others(s,i)){const q=s.players[j],prefer=rollValue(s,j,2)>rollValue(s,j,1)?2:1;
 for(const c of facilities){const n=count(p,c.id);if(!n)continue;const chance=prob(c.rolls,prefer)*.85+prob(c.rolls,3-prefer)*.15;
 if(c.color==='blue')v+=chance*n*(c.pay+bonus(s,c));if(c.color==='red')v+=chance*Math.min(q.coins+2,n*(c.pay+bonus(s,c)));}}
 return v;
 }
 function marginal(s,i,c){const p=s.players[i],before=economy(s,i),city={...p.city,[c.id]:count(p,c.id)+1},ns={...s,players:s.players.map((q,j)=>j===i?{...q,city}:q)};return economy(ns,i)-before;}
 function botChoose(s,traits={},rng){
 // S4 competitive AI bands; character ratings and personality remain intact.
 const rawSkill=traits?.skill??5;if(rawSkill>1)traits={...traits,skill:rawSkill<=3?2:rawSkill<=6?5:rawSkill<=8?8:10};

   const moves=legalMoves(s),i=s.seat,p=s.players[i],skill=Math.max(1,Math.min(10,Number(traits.skill)||5)),noise=(11-skill)*.07;
   if(!moves.length)throw Error('no legal bot move');
   if(traits.random)return {move:moves[Math.floor(rand(rng)*moves.length)],reason:'무작위 선택'};
   const aggression=(Number(traits.aggression??5)-5)/5,risk=(Number(traits.risk??5)-5)/5,patience=(Number(traits.patience??5)-5)/5;
   function val(m){
     if(m.type==='roll')return rollValue(s,i,m.dice)+(m.dice===2?.03+risk*.35:0);
     if(m.type==='skip-swap')return .1;
     if(m.type==='swap')return cardValue(s,i,C[m.take])-cardValue(s,i,C[m.give])+.25*(cardValue(s,m.target,C[m.take])-cardValue(s,m.target,C[m.give]));
     if(m.type==='give')return -cardValue(s,i,C[m.id])-.2*cardValue(s,(i+s.players.length-1)%s.players.length,C[m.id]);
     if(m.type==='pass')return s.phase==='setup'?.12:active(s,'airport')?1.5:.45+p.landmarks.length*.4;
     const c=C[m.id],cost=price(s,c.id);
     if(c.row===2){if(c.id==='launch'||p.landmarks.length===2)return 1000;return 5.8+p.landmarks.length*2-patience*.35+ (c.id==='loan'?1.8:c.id==='radio'?1.4:c.id==='french'?1:0)-cost*.11}
     const power=skill>=9?marginal(s,i,c):cardValue(s,i,c),existing=Object.values(p.city).reduce((a,b)=>a+b,0);
     if(s.phase==='setup')return power*2.6-cost*.35+(c.rolls[0]<=6?.5:0);
     const urgency=others(s,i).some(j=>s.players[j].landmarks.length===2)?1:0;
     return power*(skill>=9?(existing<7?4.8:3.0):skill>=7?(existing<7?4.2:2.6):skill>=4?(existing<6?3.3:2.0):(existing<5?2.9:1.8))-cost*(.29+patience*.06)-existing*.15-p.landmarks.length*.8-urgency*.4+(c.color==='red'||c.color==='purple'?aggression*.38:0)+(c.rolls[0]>6?risk*.3:0);
   }
   let best=moves[0],score=-Infinity;
   for(const m of moves){const v=val(m)+rand(rng)*noise;if(v>score){best=m;score=v}}
   return {move:best,reason:best.type==='roll'?'수익과 징수 위험 비교':best.type==='buy'?'시설 수익과 승리 비용 비교':'현재 자산 유지 또는 교환'}
 }
 function settlement(s){
   if(!s.stats)return null;
   const st=s.stats;
   return {partial:st.partial,rolls:st.rolls.slice(),players:st.players.map((p,i)=>{
     const city=s.players[i],total=p.bank+p.charged+Math.max(0,p.park);
     const rows=Object.entries(p.cards).map(([id,r])=>({id,...r,owned:C[id]?.row===2?(city.landmarks.includes(id)?1:0):city.city[id]||0})).sort((a,b)=>b.income-a.income||b.spent-a.spent||a.id.localeCompare(b.id));
     // Park receipts and payments can occur in multiple parks only in future variants; current deck has one.
     return {...p,cards:rows,total,final:city.coins,landmarks:city.landmarks.length};
   })};
 }
 function result(s){const order=s.players.slice().sort((a,b)=>(b.seat===s.winner)-(a.seat===s.winner)||b.landmarks.length-a.landmarks.length||b.coins-a.coins);return {ranking:order.map((p,k)=>({seat:p.seat,rank:k+1,score:p.landmarks.length})),summary:'랜드마크 건설 경쟁',detail:{winner:s.winner,turn:s.turn,promo:s.promo,settlement:settlement(s)}}}
 function viewFor(s,seat){const v=JSON.parse(JSON.stringify(s));v.deckCounts=v.decks.map(d=>d.length);delete v.decks;if(!isOver(s))delete v.stats;return v}
 function remoteMoveOK(s,seat,m){return !!s&&!isOver(s)&&s.seat===seat&&Number.isInteger(m?.seq)&&m.seq===s.serial&&legalMoves(s).some(a=>eq(a,m))}
 return {settlement,viewFor,remoteMoveOK,cards,C,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,price,iconCount,rollValue};
};
const engine=makeEngine();
export const {settlement,viewFor,remoteMoveOK,cards,C,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,price,iconCount,rollValue}=engine;
