// Exact existing Mint Delivery core, mirrored from the standalone frame.
// The adapter below owns network setup and action authorization. No replacement AI.
export function createMintEngine(){
/* ENGINE */
'use strict';
const T=['G','R','B','O'], names={G:'스피어민트 스프링스',R:'시나몬 센터',B:'페퍼민트 파인스',O:'프레시니스 폴스',M:'민토피아',N:'북부 창고',S:'남부 창고',W:'서부 창고',E:'동부 창고',D:'배차실',L:'서부 상차장',H:'동부 상차장',A:'AI 전용 상차장',J:'중앙 교차로',JL:'서쪽 교차로',JR:'동쪽 교차로'};
const profiles={Derek:{limit:1,pref:['R','B','G','O'],color:'#2876bd',desc:'한 종류씩 최대 4개 상차'},Justin:{limit:2,pref:['G','B','O','R'],color:'#249752',desc:'벨트 전체에서 상차'},Auri:{limit:1,pref:['O','G','R','B'],color:'#333b40',desc:'필요한 민트를 플레이어 상차 시 함께 상차'},Mel:{limit:2,pref:['B','R','G','O'],color:'#c9474c',desc:'플레이어 배송마다 1점 획득'},Sonic:{limit:1,pref:['B','O','R','G'],color:'#8b56b6',desc:'이동 1회에 최대 2칸'}};
const abilities={plan:['Plan Ahead',1,'미완료 주문 4장'],frills:['No Frills',2,'상차 시 클래식 대신 무설탕 선택'],network:['Networking',1,'현재 마을 주문 위 민트 무료 상차'],kick:['Kickbacks',2,'배송 후 클래식 또는 무설탕 1개'],phone:['Phone Order',3,'마을에서 다른 마을 주문 수주'],packing:['Creative Packing',2,'적재 한도 +1'],extra:['Extra Work',2,'턴당 1회 현재 마을 무료 수주'],hurry:['In a Hurry',2,'민트 소비로 무료 이동 (1/2/3칸)'],upgrades:['Upgrades',2,'배송 시 민트 교환'],invasive:['Invasive Fulfillment',2,'배송 후 공개 주문을 해당 덱 아래로'],swap:['Work Swap',2,'현재 마을 주문과 무료 교환'],resource:['Resourceful',3,'창고에서도 시나몬 교환'],travel:['Well Traveled',1,'4개 마을 배송 완료 시 +2점']};
const roadNames={closed:'도로 폐쇄',jam:'정체',toll:'통행료',speed:'고속도로',loading:'상차',tunnel:'터널'};
const has=(p,k)=>p.abilities?.includes(k),cap=p=>has(p,'packing')?5:4, orderCap=p=>has(p,'plan')?4:3;
const pattern=[[2,0,0,2],[3,0,0,3],[4,0,0,4],[0,1,0,2],[0,2,0,4],[0,0,1,3],[0,0,2,5],[1,1,0,3],[2,1,0,4],[1,0,1,4]];
const allOrders=()=>T.flatMap(t=>pattern.map(([w,g,r,points],i)=>({id:t+(i+1),town:t,need:[w,g,r],points,bonus:0})));
const normalNodes={"G":[96,130],"gN":[403,70],"N":[808,94],"rN":[1106,126],"R":[1420,73],"gW":[341,212],"nM":[782,221],"rE":[1361,209],"W":[246,442],"wM":[431,382],"M":[811,434],"eM":[1102,419],"E":[1412,447],"bW":[153,723],"sM":[909,535],"oE":[1421,683],"B":[245,838],"bS":[403,693],"S":[793,758],"oS":[1084,727],"O":[1243,834]};
const normalPaths=[['G','gN','N','rN','R'],['G','gW','W','bW','B'],['R','rE','E','oE','O'],['B','bS','S','oS','O'],['N','nM','M','sM','S'],['W','wM','M','eM','E']];
const soloNodes={"B":[140,112],"G":[362,112],"D":[750,155],"R":[1136,112],"O":[1359,112],"JL":[129,403],"J":[750,450],"JR":[1370,400],"L":[250,545],"A":[750,755],"H":[1250,536]};
const soloPaths=[['B','JL','G'],['R','JR','O'],['L','JL','J','JR','H'],['D','J','A']];
const total=a=>a.reduce((x,y)=>x+y,0), enough=(a,b)=>b.every((n,i)=>a[i]>=n), plus=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]);
const shuffle=(a,r=Math.random)=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function graph(paths){let g={};for(let path of paths)for(let i=1;i<path.length;i++){let a=path[i-1],b=path[i];(g[a]??=[]).push(b);(g[b]??=[]).push(a)}return g}
const graphs={normal:graph(normalPaths),solo:graph(soloPaths)};
function neighbors(s,p,pos=p.pos){let ns=[...graphs[s.mode][pos]];if(s.mode==='normal'){if(s.roads[pos]==='tunnel')ns.push('M');if(pos==='M')ns.push(...Object.keys(s.roads).filter(n=>s.roads[n]==='tunnel'));ns=ns.filter(n=>s.roads[n]!=='closed'&&(s.roads[n]!=='toll'||total(p.cargo)>0));}return [...new Set(ns)].filter(n=>s.mode!=='solo'||p.bot||n!=='A')}
function speedExit(s,from,to){if(s.roads[to]!=='speed')return to;let n=graphs.normal[to].find(x=>x!==from);return n||to}
function path(s,p,target){let q=[[p.pos]],seen=new Set([p.pos]);while(q.length){let a=q.shift(),v=a.at(-1);if(v===target)return a.slice(1);for(let n of neighbors(s,p,v))if(!seen.has(n)){seen.add(n);q.push([...a,n])}}return []}
function player(name,bot,color,pos){return {name,bot,color,pos,cargo:[0,0,0],orders:[],done:[],score:0,ap:2,abilities:[],spent:[],extraUsed:false,travelAward:false,canInvasive:false}}
function create(mode='solo',count=2,profile='Derek',rng=Math.random,opts={}){let solo=mode==='solo',p=[player('나',false,'#e9aa39',solo?'D':'M')];for(let i=1;i<(solo?2:count);i++)p.push(player(solo?profile:'AI '+i,true,solo?profiles[profile].color:['','#437cce','#ca4c56','#9870c0','#2b9b72'][i],solo?'D':'M'));let deck=shuffle(allOrders(),rng),s={mode,p,turn:0,round:1,phase:solo?'play':'setup',profile,stock:[20,10,8],belts:[],stacks:[],offers:[],pending:false,ended:false,log:[],rng,unused:[],hands:[],setupIndex:0,abilityPool:[],roads:{}};if(!solo){if(opts.abilities)s.abilityPool=shuffle(Object.keys(abilities),rng).slice(0,3);if(opts.roads){let towns=shuffle(T,rng),types=shuffle(Object.keys(roadNames),rng),near={G:['gN','gW'],R:['rN','rE'],B:['bS','bW'],O:['oS','oE']};towns.slice(0,Math.min(4,opts.roads)).forEach((t,i)=>s.roads[near[t][Math.floor(rng()*2)]]=types[i]);}}if(solo){let m=shuffle([...Array(20).fill(0),...Array(10).fill(1),...Array(8).fill(2)],rng);s.belts=[m.slice(0,10),m.slice(10,20)];s.stock=[0,0,0];s.stacks=Array.from({length:4},()=>deck.splice(0,5));s.unused=deck;s.initialMint=[0,0,0];s.belts.flat().forEach(t=>s.initialMint[t]++);}else{s.hands=p.map(()=>deck.splice(0,3));s.unused=deck;p.forEach(x=>{x.cargo=[4,0,0];s.stock[0]-=4});}return s}
function log(s,msg){s.log.unshift(msg);if(s.log.length>100)s.log.pop()}
function setup(s,ids){if(s.phase!=='setup')return false;let hand=s.hands[0],selected=hand.filter(c=>ids.includes(c.id));if(total(selected.map(c=>c.points))>6)return false;s.p[0].orders=selected;s.unused.push(...hand.filter(c=>!selected.includes(c)));for(let i=1;i<s.p.length;i++){let chosen=[],pts=0;for(let c of [...s.hands[i]].sort((a,b)=>a.need[1]+a.need[2]-b.need[1]-b.need[2]||b.points-a.points))if(pts+c.points<=6&&s.p.slice(0,i).reduce((n,x)=>n+x.orders.length,0)+chosen.length<12){chosen.push(c);pts+=c.points} s.p[i].orders=chosen;s.unused.push(...s.hands[i].filter(c=>!chosen.includes(c)))}let deck=shuffle(s.unused,s.rng);s.stacks=T.map(()=>deck.splice(0,7));s.offers=s.stacks.map(d=>d.splice(0,2));s.unused=deck;s.hands=[];s.phase='play';log(s,'배송 경쟁 시작');return true}
function checkEnd(s){if(s.mode==='solo'){if(s.stacks.filter(d=>!d.length).length>=3)s.pending=true}else if(s.offers.filter(d=>!d.length).length>=2||s.stacks.every(d=>!d.length))s.pending=true}
function end(s){s.ended=true;log(s,'게임 종료')}
function act(s,a){if(s.ended||s.phase!=='play')return false;let p=s.p[s.turn],solo=s.mode==='solo',prof=solo&&p.bot?profiles[s.profile]:null;let spend=!['deliver','network','swap','hurry','invasive'].includes(a.k)&&!(a.k==='take'&&a.free&&has(p,'extra')&&!p.extraUsed);if(spend&&p.ap<=0)return false;let label='';switch(a.k){case 'move':{let d=path(s,p,a.to);if(!d.length||d.length>(prof&&s.profile==='Sonic'?2:1))return false;if(!solo){if(d.length!==1)return false;let dest=speedExit(s,p.pos,a.to),road=s.roads[a.to];if(road==='toll'){let t=a.t??p.cargo.findIndex(n=>n>0);if(!p.cargo[t])return false;p.cargo[t]--;s.stock[t]++;}p.pos=dest;if(road==='loading'&&a.load!==false&&s.stock[0]&&total(p.cargo)<cap(p)){s.stock[0]--;p.cargo[0]++;}if(road==='jam'){p.ap=1;p.forceEnd=true;}}else p.pos=a.to;label='이동 → '+(names[p.pos]||'도로');break}
case 'take':{if(a.free&&(!has(p,'extra')||p.extraUsed||T[a.i]!==p.pos))return false;if(p.orders.length>=(prof?prof.limit:orderCap(p)))return false;let i=a.i,j=a.j??0;if(solo){if(p.pos!=='D'||!s.stacks[i]?.length)return false;p.orders.push(s.stacks[i].shift());}else{if((T[i]!==p.pos&&!(has(p,'phone')&&T.includes(p.pos)&&!a.free))||!s.offers[i]?.[j])return false;let c=s.offers[i].splice(j,1)[0],n=Math.max(0,Math.min(a.bonus??c.bonus,c.bonus,cap(p)-total(p.cargo)));p.cargo[0]+=n;s.stock[0]+=c.bonus-n;c.bonus=0;p.orders.push(c);if(s.offers[i].length&&s.stock[0]>0){s.offers[i][0].bonus++;s.stock[0]--}if(s.stacks[i].length)s.offers[i].splice(j,0,s.stacks[i].shift());}if(a.free)p.extraUsed=true;label='수주';checkEnd(s);break}
case 'load':{if(solo){let b=a.b,t=a.t,n=a.n,limit=prof&&s.profile==='Derek'?4:[4,2,1][t];if(![0,1,2].includes(t)||!Number.isInteger(n)||n<1||n>limit||!s.belts[b])return false;if(prof?(p.pos!=='A'||s.profile==='Auri'):(p.pos!==(b===0?'L':'H')||total(p.cargo)+n>4))return false;let avail=s.belts[b].slice(0,prof&&s.profile==='Justin'?10:4).filter(x=>x===t).length;if(n>avail)return false;for(let i=0;i<n;i++)s.belts[b].splice(s.belts[b].indexOf(t),1);p.cargo[t]+=n;if(!p.bot&&s.profile==='Auri'){let ai=s.p[1],needed=ai.orders.reduce((v,c)=>plus(v,c.need),[0,0,0]);if(needed[t]>ai.cargo[t]){let m=Math.min(needed[t]-ai.cargo[t],s.belts[b].filter(x=>x===t).length);for(let i=0;i<m;i++)s.belts[b].splice(s.belts[b].indexOf(t),1);ai.cargo[t]+=m;}}label='상차 '+n;}else{if(!['M','N','S','W','E'].includes(p.pos)||total(p.cargo)>=cap(p))return false;let t=a.t??0;if(t!==0&&!(t===1&&has(p,'frills')))return false;let n=Math.min(p.pos==='M'?4:2,cap(p)-total(p.cargo),s.stock[t]);p.cargo[t]+=n;s.stock[t]-=n;label='상차 '+n;}break}
case 'shift':{if(!solo)return false;let bs=p.bot?[0,1]:[a.b];if(p.bot?(p.pos!=='A'||s.profile==='Auri'):p.pos!==(a.b===0?'L':'H'))return false;for(let b of bs)for(let k=0;k<(p.bot?1:Math.min(2,Math.max(1,a.n||1)));k++)if(s.belts[b].length)s.belts[b].push(s.belts[b].shift());label='벨트 회전';break}
case 'upgrade':{if(solo||!['M','N','S','W','E'].includes(p.pos)||![1,2].includes(a.t)||a.t===2&&p.pos!=='M'&&!has(p,'resource')||p.cargo[0]<a.t+1)return false;if(s.stock[a.t]>0){p.cargo[0]-=a.t+1;s.stock[0]+=a.t+1;p.cargo[a.t]++;s.stock[a.t]--}label='민트 교환';break}
case 'unload':{if(solo||!['M','N','S','W','E'].includes(p.pos)||!a.qty||a.qty.some((n,i)=>!Number.isInteger(n)||n<0||n>p.cargo[i])||!total(a.qty))return false;p.cargo=sub(p.cargo,a.qty);s.stock=plus(s.stock,a.qty);label='하차';break}
case 'buy':{let ab=abilities[a.id];if(solo||!ab||!s.abilityPool.includes(a.id)||has(p,a.id))return false;let eligible=p.done.filter(c=>!p.spent.includes(c.id));if(eligible.length<ab[1])return false;p.spent.push(...eligible.slice(0,ab[1]).map(c=>c.id));p.abilities.push(a.id);if(a.id==='travel'&&!p.travelAward&&T.every(t=>p.done.some(c=>c.town===t))){p.score+=2;p.travelAward=true;}label='능력 획득 '+ab[0];break}
case 'network':{if(solo||!has(p,'network')||!T.includes(p.pos))return false;let c=s.offers[T.indexOf(p.pos)]?.[a.j];let n=Math.min(c?.bonus||0,cap(p)-total(p.cargo));if(!n)return false;c.bonus-=n;p.cargo[0]+=n;label='주문 민트 상차';break}
case 'swap':{if(solo||!has(p,'swap')||!T.includes(p.pos))return false;let d=s.offers[T.indexOf(p.pos)],i=p.orders.findIndex(c=>c.id===a.id);if(i<0||!d[a.j])return false;let c=d[a.j],old=p.orders[i];old.bonus=c.bonus;c.bonus=0;d[a.j]=old;p.orders[i]=c;label='주문 교환';break}
case 'hurry':{if(solo||!has(p,'hurry')||!p.cargo[a.t])return false;let d=path(s,p,a.to);if(d.length!==a.t+1||d.some(n=>s.roads[n]&&s.roads[n]!=='tunnel'))return false;p.cargo[a.t]--;s.stock[a.t]++;p.pos=a.to;label='급행 이동';break}
case 'invasive':{if(solo||!has(p,'invasive')||!p.canInvasive||!s.offers[a.i]?.[a.j])return false;let d=s.offers[a.i],c=d.splice(a.j,1)[0];s.stock[0]+=c.bonus;c.bonus=0;s.stacks[a.i].push(c);d.splice(a.j,0,s.stacks[a.i].shift());p.canInvasive=false;label='공개 주문 교체';break}
case 'deliver':{let idx=p.orders.findIndex(c=>c.id===a.id),c=p.orders[idx];if(!c||p.pos!==c.town)return false;let conversion=[0,0,0];if(!enough(p.cargo,c.need)){if(solo||!has(p,'upgrades'))return false;for(let t=1;t<=2;t++)conversion[t]=Math.max(0,c.need[t]-p.cargo[t]);conversion[0]=-2*conversion[1]-3*conversion[2];if(!enough(plus(p.cargo,conversion),c.need)||!enough(s.stock,[0,conversion[1],conversion[2]]))return false;}if(!solo&&s.p.length===2&&s.offers.some(d=>d.length)&&!s.offers[a.i]?.[a.j])return false;p.cargo=plus(p.cargo,conversion);s.stock=sub(s.stock,conversion);if(solo){let items=a.items||c.need.flatMap((n,t)=>Array(n).fill(t)),b=a.split??Math.max(0,Math.min(items.length,10-s.belts[0].length,Math.ceil((s.belts[1].length+items.length-s.belts[0].length)/2)));let counts=[0,0,0];for(let t of items)if([0,1,2].includes(t))counts[t]++;else return false;if(!enough(counts,c.need)||total(counts)!==total(c.need)||!Number.isInteger(b)||b<0||b>items.length||s.belts[0].length+b>10||s.belts[1].length+items.length-b>10)return false;s.belts[0].push(...items.slice(0,b));s.belts[1].push(...items.slice(b));if(!p.bot&&s.profile==='Mel')s.p[1].score++;}else{if(s.p.length===2&&s.offers.some(d=>d.length)&&!s.offers[a.i]?.[a.j])return false;s.stock=plus(s.stock,c.need);if(s.p.length===2){let i=a.i,j=a.j;if(!s.offers[i]?.[j]){if(s.offers.some(d=>d.length))return false;}else{let removed=s.offers[i].splice(j,1)[0];s.stock[0]+=removed.bonus;removed.bonus=0;s.unused.push(removed);if(s.stacks[i].length)s.offers[i].splice(j,0,s.stacks[i].shift());checkEnd(s)}}}p.cargo=sub(p.cargo,c.need);p.orders.splice(idx,1);p.done.push(c);p.score+=c.points;if(!solo){if(has(p,'kick')&&a.kick!==false&&total(p.cargo)<cap(p)){let t=a.kick??(s.stock[0]?0:1);if([0,1].includes(t)&&s.stock[t]){p.cargo[t]++;s.stock[t]--;}}if(has(p,'travel')&&!p.travelAward&&T.every(t=>p.done.some(x=>x.town===t))){p.score+=2;p.travelAward=true;}p.canInvasive=has(p,'invasive');}label='배송 완료 +'+c.points+'점';break}
default:return false}if(spend)p.ap--;if(a.k!=='deliver'&&a.k!=='invasive')p.canInvasive=false;log(s,p.name+' · '+label);return true}
function finishTurn(s){if(s.ended||s.phase!=='play')return;if(s.turn===s.p.length-1){if(s.pending){end(s);return}s.round++;}s.turn=(s.turn+1)%s.p.length;s.p[s.turn].ap=2;s.p[s.turn].extraUsed=false;s.p[s.turn].forceEnd=false;s.p[s.turn].canInvasive=false;}
function nearest(s,p,targets){return targets.map(to=>({to,d:path(s,p,to)})).sort((a,b)=>a.d.length-b.d.length)[0]}
function go(s,p,to){let d=path(s,p,to);return d.length?{k:'move',to:d[Math.min(d.length,s.mode==='solo'&&p.bot&&s.profile==='Sonic'?2:1)-1]}:null}
function deliverAction(s,p,c){let a={k:'deliver',id:c.id};if(s.mode==='normal'&&s.p.length===2){let choices=s.offers.flatMap((d,i)=>d.map((c,j)=>({i,j,c})));choices.sort((a,b)=>b.c.points-a.c.points);if(choices.length)Object.assign(a,{i:choices[0].i,j:choices[0].j})}return a}
function soloBot(s,p){let pr=profiles[s.profile],need=p.orders.reduce((v,c)=>plus(v,c.need),[0,0,0]),missing=need.map((v,i)=>Math.max(0,v-p.cargo[i]));if(p.orders.length&&enough(p.cargo,need)){let c=p.orders[0];if(p.pos===c.town)return deliverAction(s,p,c);return go(s,p,c.town)}if(p.orders.length<pr.limit&&s.stacks.some(d=>d.length)){if(p.pos!=='D')return go(s,p,'D');let i=s.stacks.map((d,i)=>({c:d[0],i})).filter(x=>x.c).sort((a,b)=>pr.pref.indexOf(a.c.town)-pr.pref.indexOf(b.c.town)||b.c.points-a.c.points||a.i-b.i)[0].i;return {k:'take',i}}if(!total(missing)||s.profile==='Auri')return null;if(p.pos!=='A')return go(s,p,'A');let oldest=p.orders[0],orderTypes=[2,1,0].filter(t=>missing[t]>0);if(oldest)orderTypes.sort((a,b)=>Number(oldest.need[b]>0)-Number(oldest.need[a]>0));for(let t of orderTypes)for(let b=0;b<2;b++){let n=Math.min(missing[t],s.profile==='Derek'?4:[4,2,1][t],s.belts[b].slice(0,s.profile==='Justin'?10:4).filter(x=>x===t).length);if(n)return {k:'load',b,t,n}}return {k:'shift'} }
// Search short legal normal-mode paths for a single delivery; inventory and location are state.
function planNormal(s,p,c){let q=[{pos:p.pos,cargo:p.cargo,stock:s.stock,seq:[]}],seen=new Set([p.pos+'|'+p.cargo.join('')+'|'+s.stock.join(',')]);for(let i=0;i<q.length&&i<9000;i++){let v=q[i];if(v.pos===c.town&&enough(v.cargo,c.need))return v.seq;if(v.seq.length>=15)continue;let add=(a,pos,cargo,stock)=>{let k=pos+'|'+cargo.join('')+'|'+stock.join(',');if(!seen.has(k)){seen.add(k);q.push({pos,cargo,stock,seq:[...v.seq,a]})}};for(let n of neighbors(s,{...p,cargo:v.cargo},v.pos)){let pos=speedExit(s,v.pos,n),cargo=[...v.cargo],stock=[...v.stock],t; if(s.roads[n]==='toll'){t=cargo.findIndex(n=>n>0);if(t<0)continue;cargo[t]--;stock[t]++}if(s.roads[n]==='loading'&&stock[0]&&total(cargo)<cap(p)){cargo[0]++;stock[0]--}add({k:'move',to:n,t},pos,cargo,stock)}if(['M','N','S','W','E'].includes(v.pos)){let n=Math.min(v.pos==='M'?4:2,cap(p)-total(v.cargo),v.stock[0]);if(n>0){let a=[n,0,0];add({k:'load'},v.pos,plus(v.cargo,a),sub(v.stock,a))}for(let t=1;t<=2;t++)if((t===1||v.pos==='M'||has(p,'resource'))&&v.cargo[0]>=t+1&&v.stock[t]>0){let a=[-(t+1),0,0];a[t]=1;add({k:'upgrade',t},v.pos,plus(v.cargo,a),sub(v.stock,a))}let excess=v.cargo.map((n,i)=>Math.max(0,n-c.need[i]));if(total(excess))add({k:'unload',qty:excess},v.pos,sub(v.cargo,excess),plus(v.stock,excess));}}
return null}
function normalBot(s,p){let valid=p.orders.filter(c=>c.town===p.pos&&enough(p.cargo,c.need));if(valid.length)return deliverAction(s,p,valid[0]);let buy=s.abilityPool.filter(k=>!has(p,k)&&p.done.filter(c=>!p.spent.includes(c.id)).length>=abilities[k][1]).sort((a,b)=>['packing','resource','travel','plan','kick','frills','phone','extra','network','upgrades','hurry','swap','invasive'].indexOf(a)-['packing','resource','travel','plan','kick','frills','phone','extra','network','upgrades','hurry','swap','invasive'].indexOf(b));if(buy.length&&p.done.length>=2&&!s.pending)return {k:'buy',id:buy[0]};let plans=p.orders.map(c=>({c,seq:planNormal(s,p,c)})).filter(x=>x.seq?.length).sort((a,b)=>b.c.points/(b.seq.length+1)-a.c.points/(a.seq.length+1));if(plans.length&&((p.traits?.skill??5)<7||plans[0].seq.length<=2||p.orders.length>=orderCap(p)))return plans[0].seq[0];if(p.orders.length<orderCap(p)){let options=s.offers.flatMap((d,i)=>d.map((c,j)=>({c,i,j,dist:path(s,p,T[i]).length}))).map(x=>{let p2={...p,pos:T[x.i],cargo:[...p.cargo]};p2.cargo[0]+=Math.min(x.c.bonus,cap(p2)-total(p2.cargo));let plan=planNormal(s,p2,x.c);return {...x,value:plan===null?-1:x.c.points/(x.dist+1+plan.length)}}).sort((a,b)=>b.value-a.value);if(options.length){if(plans.length&&plans[0].c.points/(plans[0].seq.length+1)>=options[0].value*.7)return plans[0].seq[0];let x=options[0];if(p.traits){let skill=Math.max(0,Math.min(10,Number(p.traits.skill??5))),risk=Math.max(0,Math.min(10,Number(p.traits.risk??5)));let valid=options.filter(o=>o.value>0&&o.value>=options[0].value*(.66+.034*skill));valid.sort((a,b)=>(b.value*(1+(risk-5)*.018*(b.c.points-3)))-(a.value*(1+(risk-5)*.018*(a.c.points-3))));x=valid[0]||x;}return p.pos===T[x.i]?{k:'take',i:x.i,j:x.j}:go(s,p,T[x.i])}}return plans[0]?.seq[0]||null}
function botStep(s){let p=s.p[s.turn];if(!p.bot||s.ended)return false;let a=p.ap===0?(s.mode==='solo'?(p.orders.length&&enough(p.cargo,p.orders.reduce((v,c)=>plus(v,c.need),[0,0,0]))&&p.pos===p.orders[0].town?deliverAction(s,p,p.orders[0]):null):(p.orders.find(c=>c.town===p.pos&&enough(p.cargo,c.need))?deliverAction(s,p,p.orders.find(c=>c.town===p.pos&&enough(p.cargo,c.need))):null)):(s.mode==='solo'?soloBot(s,p):normalBot(s,p));if(a&&(p.ap>0||a.k==='deliver')&&act(s,a)){if(p.forceEnd)finishTurn(s);return true;}finishTurn(s);return false}
function standings(s){return [...s.p].sort((a,b)=>b.score-a.score||b.done.length-a.done.length||total(b.cargo.map((n,i)=>n*(i+1)))-total(a.cargo.map((n,i)=>n*(i+1))))}
function invariant(s){let m=[...s.stock];s.p.forEach(p=>{m=plus(m,p.cargo);if(p.ap<0||p.ap>2||p.orders.length>orderCap(p)||(!p.bot||s.mode==='normal')&&total(p.cargo)>cap(p))throw Error('player invariant')});if(s.mode==='solo')s.belts.flat().forEach(t=>m[t]++);else s.offers.flat().forEach(c=>m[0]+=c.bonus);if(m.join()!= (s.mode==='solo'?s.initialMint:[20,10,8]).join())throw Error('mint conservation '+m);let cards=[...s.unused,...s.stacks.flat(),...s.offers.flat(),...s.p.flatMap(p=>[...p.orders,...p.done]),...s.hands.flat()];if(cards.length!==40||new Set(cards.map(c=>c.id)).size!==40)throw Error('order conservation');return true}

return {T,names,profiles,abilities,roadNames,cap,orderCap,neighbors,normalNodes,create,setup,act,finishTurn,botStep,standings,invariant,normalBot,soloBot,path,total,enough,deliverAction,shuffle};
}
const E=createMintEngine();
const clone=s=>JSON.parse(JSON.stringify(s));
const canonical=a=>JSON.stringify(a,Object.keys(a).sort());
const own=(a,k)=>Object.prototype.hasOwnProperty.call(a,k);
export function newGame({players,options={},rng}){
 const s=E.create('normal',players.length,'Derek',()=>rng.next(),{abilities:!!options.abilities,roads:[0,2,3,4].includes(options.roads)?options.roads:0});
 delete s.rng;s.p.forEach((p,i)=>{p.name=players[i].name||'P'+i;p.bot=!players[i].human&&!players[i].remote;p.traits=players[i].traits||null;});
 s.setupIndex=0;return s;
}
export const currentSeat=s=>s.ended?-1:s.phase==='setup'?s.setupIndex:s.turn;
export const isOver=s=>!!s.ended;
function setupLegal(s,ids){
 const h=s.hands[s.setupIndex];
 return Array.isArray(ids)&&ids.length<=3&&new Set(ids).size===ids.length&&ids.every(id=>typeof id==='string'&&h.some(c=>c.id===id))&&h.filter(c=>ids.includes(c.id)).reduce((n,c)=>n+c.points,0)<=6&&s.p.reduce((n,p)=>n+p.orders.length,0)+ids.length<=12;
}
function advanceSetup(s,ids,rng){
 const i=s.setupIndex,h=s.hands[i];s.p[i].orders=h.filter(c=>ids.includes(c.id));s.unused.push(...h.filter(c=>!ids.includes(c.id)));s.hands[i]=[];s.setupIndex++;
 if(s.setupIndex===s.p.length){let deck=E.shuffle(s.unused,()=>rng.next());s.stacks=E.T.map(()=>deck.splice(0,7));s.offers=s.stacks.map(d=>d.splice(0,2));s.unused=deck;s.hands=[];s.phase='play';s.log.unshift('배송 경쟁 시작');}
}
function trial(s,a){
 if(!a||typeof a!=='object'||Array.isArray(a)||typeof a.k!=='string'||s.ended||s.phase!=='play')return null;
 const d=clone(s);
 try{
  if(a.k==='end')E.finishTurn(d);
  else {if(!E.act(d,a))return null;if(d.p[s.turn].forceEnd)E.finishTurn(d);}
  E.invariant(d);if(d.p.some(p=>p.cargo.length!==3||p.cargo.some(n=>!Number.isSafeInteger(n)||n<0))||d.stock.some(n=>!Number.isSafeInteger(n)||n<0))return null;return d;
 }catch{return null;}
}
function candidates(s){
 const p=s.p[s.turn],a=[{k:'end'}];
 for(const to of E.neighbors(s,p)){if(s.roads[to]==='toll'){a.push({k:'move',to});for(let t=0;t<3;t++)if(p.cargo[t])a.push({k:'move',to,t});}else if(s.roads[to]==='loading')a.push({k:'move',to},{k:'move',to,load:true},{k:'move',to,load:false});else a.push({k:'move',to});}
 for(let i=0;i<4;i++)for(let j=0;j<s.offers[i].length;j++){
  let c=s.offers[i][j];a.push({k:'take',i,j},{k:'take',i,j,free:true},{k:'invasive',i,j});
  for(let bonus=0;bonus<=Math.min(c.bonus,E.cap(p)-E.total(p.cargo));bonus++)a.push({k:'take',i,j,bonus});
 }
 a.push({k:'load'},{k:'load',t:1},{k:'upgrade',t:1},{k:'upgrade',t:2});
 for(let x=0;x<=p.cargo[0];x++)for(let y=0;y<=p.cargo[1];y++)for(let z=0;z<=p.cargo[2];z++)if(x+y+z)a.push({k:'unload',qty:[x,y,z]});
 for(const id of s.abilityPool)a.push({k:'buy',id});
 const i=E.T.indexOf(p.pos);if(i>=0)for(let j=0;j<s.offers[i].length;j++){a.push({k:'network',j});for(const c of p.orders)a.push({k:'swap',id:c.id,j});}
 if(p.abilities.includes('hurry'))for(let t=0;t<3;t++)if(p.cargo[t])for(const to of Object.keys(E.normalNodes))a.push({k:'hurry',t,to});
 for(const c of p.orders)if(c.town===p.pos){
  const choices=s.p.length===2&&s.offers.some(d=>d.length)?s.offers.flatMap((d,i)=>d.map((_,j)=>({i,j}))):[{}];
  for(const choice of choices)for(const kick of [undefined,false,0,1])a.push({k:'deliver',id:c.id,...choice,...(kick===undefined?{}:{kick})});
 }
 return a;
}
export function legalMoves(s){
 if(s.ended)return [];
 if(s.phase==='setup'){const h=s.hands[s.setupIndex];return Array.from({length:1<<h.length},(_,mask)=>({k:'setup',ids:h.filter((_,i)=>mask&(1<<i)).map(c=>c.id)})).filter(a=>setupLegal(s,a.ids));}
 return candidates(s).filter(a=>trial(s,a));
}
function sanitize(a){if(!a||typeof a!=='object'||Array.isArray(a))return null;const keys=Object.keys(a);if(keys.length>8||keys.some(k=>!['k','to','t','load','i','j','bonus','free','qty','id','kick','ids'].includes(k)))return null;return JSON.parse(JSON.stringify(a));}
export function remoteMoveOK(s,seat,m){if(currentSeat(s)!==seat)return false;const a=sanitize(m);if(!a)return false;if(s.phase==='setup')return a.k==='setup'&&setupLegal(s,a.ids);
 return candidates(s).some(x=>canonical(x)===canonical(a))&&!!trial(s,a);
}
export function applyMove(s,m,rng){if(!remoteMoveOK(s,currentSeat(s),m))return false;const a=sanitize(m);if(s.phase==='setup'){advanceSetup(s,a.ids,rng);E.invariant(s);}else Object.assign(s,trial(s,a));return true;}
export function botChoose(s,traits,rng){
 if(s.phase==='setup'){
  const h=s.hands[s.setupIndex],ids=[];let pts=0;
  for(const c of [...h].sort((a,b)=>a.need[1]+a.need[2]-b.need[1]-b.need[2]||b.points-a.points))if(pts+c.points<=6&&setupLegal(s,[...ids,c.id])){ids.push(c.id);pts+=c.points;}
  return {move:{k:'setup',ids:h.filter(c=>ids.includes(c.id)).map(c=>c.id)}};
 }
 const source=traits||s.p[s.turn].traits,raw=source?.skill??5;const p={...s.p[s.turn],traits:source&&raw>1?{...source,skill:raw<=3?2:raw<=6?5:raw<=8?8:10}:source};let a=p.ap===0?(p.orders.find(c=>c.town===p.pos&&E.enough(p.cargo,c.need))?E.deliverAction(s,p,p.orders.find(c=>c.town===p.pos&&E.enough(p.cargo,c.need))):null):E.normalBot(s,p);
 if(a){a=JSON.parse(JSON.stringify(a));if(remoteMoveOK(s,s.turn,a))return {move:a};}return {move:{k:'end'}};
}
export function viewFor(s,seat){
 const v=clone(s);delete v.rng;v.stacks=v.stacks.map(d=>d.map(()=>null));v.unused=v.unused.map(()=>null);v.hands=v.hands.map((h,i)=>i===seat?h:h.map(()=>null));
 v.p.forEach((p,i)=>{delete p.traits;if(i!==seat&&!s.ended){p.done=p.done.map(()=>null);p.spent=p.spent.map(()=>null);p.score=null;}});
 return v;
}
export function result(s){const ranking=E.standings(s).map((p,i)=>({seat:s.p.indexOf(p),rank:i+1,score:p.score}));return {ranking,summary:'민트 딜리버리 · '+E.standings(s)[0].name+' 승리',detail:{mode:'normal',round:s.round}};}
