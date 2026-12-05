// Draftosaurus pure rules; expansion board geometry provisional. No DOM or SDK imports.
const makeCore=()=>{
 const species=['trex','stegosaurus','triceratops','parasaurolophus','spinosaurus','diplodocus'];
 const types=[...species,'plesiosaur','pterodactyl'];
 const names=['티라노사우루스','스테고사우루스','트리케라톱스','파라사우롤로푸스','스피노사우루스','디플로도쿠스','플레시오사우루스','프테로닥틸루스'];
 const faces=['wood','grass','left','right','empty','no-trex'];
 const faceNames=['숲','초원','왼쪽','오른쪽','빈 우리','티라노 없는 우리'];
 const summer=[['same','동일종 숲','wood','left',6],['king','정글의 왕','wood','right',1],['trio','세 마리 숲','wood','left',3],['different','다양성 초원','grass','right',6],['love','사랑의 초원','grass','left',99],['solitary','고독한 섬','grass','right',1]];
 const winter=[['alternate','교차 배열 숲','wood','left',6],['lookout','전망대','wood','right',1],['bridgeL','사랑의 다리 L','wood','left',99],['bridgeR','사랑의 다리 R','grass','right',99],['quarantine','격리구역','grass','left',1],['pyramid','피라미드','grass','right',6]];
 const rows=[[0,1,2],[3,4],[5]],adj=[[1,3],[0,2,3,4],[1,4],[0,1,4,5],[1,2,3,5],[3,4]];
 // Canonical photographed board variants; exact five physical board color permutations remain unverified.
 const marinaEdges={fork:[[0,1,'trex'],[1,2,'diplodocus'],[1,3,'spinosaurus'],[3,4,'stegosaurus'],[4,5,'parasaurolophus'],[5,6,'triceratops']],straight:[[0,1,['trex','diplodocus']],[1,3,['spinosaurus','stegosaurus']],[3,4,'parasaurolophus'],[4,5,'triceratops']]};
 const marinaPoints=[1,2,4,3,4,5,8];
 const marineScore=(side,pos)=>side==='straight'&&pos===5?6:marinaPoints[pos];
 const aviaries={a:[['3','species:diplodocus'],['egg0','egg1'],['free']],b:[['egg0'],['egg1','species:triceratops','neighbor'],['7']]};
 const aviaryPrereq={a:{'m:1:0':['m:0:0','m:0:1'],'m:1:1':['m:0:0','m:0:1'],'m:2:0':['m:1:0','m:1:1']},b:{'m:1:0':['m:0:0'],'m:1:1':['m:0:0'],'m:1:2':['m:0:0'],'m:2:0':['m:1:0','m:1:1']}};
 const clone=x=>JSON.parse(JSON.stringify(x));
 const defaultProfile=()=>({marinaMap:species.slice(),aerialSpecies:null});
 function boardProfile(raw){const p=raw??defaultProfile(),m=p.marinaMap??species;if(!Array.isArray(m)||m.length!==6||new Set(m).size!==6||m.some(t=>!species.includes(t))||(p.aerialSpecies!=null&&!species.includes(p.aerialSpecies)))throw Error('board profile');return {marinaMap:m.slice(),aerialSpecies:p.aerialSpecies??null};}
 function marinaEdgesFor(s,p){const map=s.parks[p]?.profile?.marinaMap??species;const convert=t=>map[species.indexOf(t)];return marinaEdges[s.mode.marinaSide].map(([from,to,t])=>[from,to,Array.isArray(t)?t.map(convert):convert(t)]);}
 const sp=id=>types[Number(String(id).split(':')[0])];
 const pens=s=>s.mode.side==='winter'?winter:summer;
 function random(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
 function shuffle(s,a){for(let i=a.length-1;i>0;i--){let j=Math.floor(random(s)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 function newGame({count=4,seed=1,side='summer',marina=false,aerial=false,marinaSide='fork',aerialSide='a',firstSeat=0,boardProfiles=null,series=false}={}){
  if(!Number.isInteger(count)||count<2||count>5||!['summer','winter'].includes(side)||!marinaEdges[marinaSide]||!aviaries[aerialSide])throw Error('options');
  if(series&&(side!=='summer'||marina||aerial))throw Error('series requires base summer');
  if(boardProfiles!==null&&(!Array.isArray(boardProfiles)||boardProfiles.length!==count))throw Error('board profiles');
  const s={schema:1,n:count,mode:{side,marina:!!marina,aerial:!!aerial,marinaSide,aerialSide},rng:seed>>>0,series:series?{summer:null}:null,round:0,step:0,turn:0,revision:0,roller:Number.isInteger(firstSeat)&&firstSeat>=0&&firstSeat<count?firstSeat:0,die:null,phase:'draft',bag:[],discard:[],hands:[],parks:[],pending:Array(count).fill(null),events:[]};
  const per=count===2?8:count*2;
  for(let t=0;t<6;t++)for(let i=0;i<per;i++)s.bag.push(t+':'+i);
  shuffle(s,s.bag);
  for(let p=0;p<count;p++){let park={areas:Object.fromEntries([...pens(s).map(x=>[x[0],[]]),['river',[]]]),eggs:aerial?s.bag.splice(0,2):[],mountains:{},marine:{},free:false,placed:0,profile:boardProfile(boardProfiles?.[p])};s.parks.push(park)}
  if(aerial)for(let i=0;i<count*2;i++)s.bag.push('7:'+i);
  if(marina)for(let i=0;i<(count===2?8:count*2);i++)s.bag.push('6:'+i);
  s.initialCount=s.bag.length+s.parks.reduce((n,p)=>n+p.eggs.length,0);
  shuffle(s,s.bag);deal(s);return s;
 }
 function deal(s){const n=s.n===2?(s.mode.marina&&s.round<2?8:6):(s.mode.marina?7:6);s.hands=Array.from({length:s.n},()=>s.bag.splice(0,n));s.step=0;roll(s)}
 function roll(s){s.die=faces[Math.floor(random(s)*6)]}
 function accepts(s,p,id,area,slot,ignore=false){
  const park=s.parks[p],t=sp(id),a=park.areas[area];
  if(!t||(!s.mode.marina&&t==='plesiosaur')||(!s.mode.aerial&&t==='pterodactyl'))return false;if(area==='river')return true;
  if(area.startsWith('m:')){if(!s.mode.aerial||t!=='pterodactyl')return false;const [,r,c]=area.split(':').map((x,i)=>i?Number(x):x),grid=aviaries[s.mode.aerialSide];return Number.isInteger(r)&&Number.isInteger(c)&&!!grid[r]?.[c]&&!park.mountains[area]&&(r===0||aviaryPrereq[s.mode.aerialSide][area]?.some(k=>!!park.mountains[k]))}
  if(!a||!species.includes(t))return false;
  const def=pens(s).find(x=>x[0]===area);if(!def||a.filter(Boolean).length>=def[4])return false;
  if(!ignore&&p!==s.roller&&!park.free){if(['wood','grass'].includes(s.die)&&def[2]!==s.die)return false;if(['left','right'].includes(s.die)&&def[3]!==s.die)return false;if(s.die==='empty'&&a.some(Boolean))return false;if(s.die==='no-trex'&&a.some(x=>sp(x)==='trex'))return false}
  if(area==='same'&&a.length&&sp(a[0])!==t)return false;
  if(area==='different'&&a.some(x=>sp(x)===t))return false;
  if(area==='alternate'&&a.length&&(a.length===1?sp(a[0])===t:sp(a[a.length-2])!==t))return false;
  if(area==='pyramid'){const row=rows.find(r=>r.some(i=>!a[i]));return !!row?.includes(slot)&&!a[slot]&&!adj[slot].some(i=>a[i]&&sp(a[i])===t)}
  return true;
 }
 function targets(s,p,id,ignore=false,skip=''){const a=[];for(const key of [...pens(s).map(x=>x[0]),'river',...(s.mode.aerial?aviaries[s.mode.aerialSide].flatMap((r,i)=>r.map((_,j)=>'m:'+i+':'+j)):[])]){if(key===skip)continue;for(const slot of key==='pyramid'?[0,1,2,3,4,5]:[null])if(accepts(s,p,id,key,slot,ignore))a.push({area:key,slot})}return a}
 function effect(s,area,p=0){if(!area.startsWith('m:'))return '';const [,r,c]=area.split(':');const e=aviaries[s.mode.aerialSide][r][c],t=s.parks[p]?.profile?.aerialSpecies;return t&&e.startsWith('species:')?'species:'+t:e}
 function place(s,p,id,a){const park=s.parks[p];if(a.area.startsWith('m:')){park.mountains[a.area]=id;if(effect(s,a.area,p)==='free')park.free=true}else if(a.area==='pyramid')park.areas.pyramid[a.slot]=id;else if(sp(id)==='plesiosaur'&&a.area==='river'&&s.mode.marina)park.marine[id]=0;else park.areas[a.area].push(id)}
 function bridgeChoices(s,p,t){if(!s.mode.marina)return [[]];const park=s.parks[p],eligible=marinaEdgesFor(s,p).filter(e=>Array.isArray(e[2])?e[2].includes(t):e[2]===t).flatMap(([from,to])=>Object.entries(park.marine).filter(([,pos])=>pos===from).map(([id])=>({id,to})));let opts=[[]];for(const m of eligible)opts=[...opts,...opts.filter(a=>!a.some(x=>x.id===m.id)).map(a=>[...a,m])];return opts}
 function choices(s,p){if(!Number.isInteger(p)||p<0||p>=s.n||s.phase==='done'||s.pending[p])return [];
  if(s.phase==='quarantine'){let id=s.parks[p].areas.quarantine?.[0];return id?targets(s,p,id,true,'quarantine').flatMap(a=>bridgeChoices(s,p,sp(id)).map(moves=>({id,...a,moves}))): [{pass:true}]}
  const out=[];
  for(const id of s.hands[p])for(const a of targets(s,p,id)){
   const ef=effect(s,a.area,p),ei=ef==='egg0'?0:ef==='egg1'?1:-1,egg=ei<0?null:s.parks[p].eggs[ei];
   const hs=egg?targets(s,p,egg,true):[null];
   for(const hatch of hs){
    // If placing a pterodactyl triggers hatch, only the hatched base species can open a bridge.
    const triggers=bridgeChoices(s,p,egg?sp(egg):sp(id));
    for(const moves of triggers)for(const discard of s.n===2?s.hands[p].filter(x=>x!==id):[null])out.push({id,...a,discard,hatch,moves})
   }
  }return out;
 }
 const sig=a=>JSON.stringify([a?.id,a?.area,a?.slot??null,a?.discard??null,a?.hatch?.area??null,a?.hatch?.slot??null,(a?.moves||[]).map(m=>m.id+':'+m.to).sort(),!!a?.pass]);
 function submit(s,p,action,turn=s.turn){
  if(turn!==s.turn||!action||typeof action!=='object')return false;let key;try{key=sig(action)}catch{return false}const a=choices(s,p).find(x=>sig(x)===key);if(!a)return false;s.pending[p]=a;s.revision++;if(s.pending.every(Boolean))resolve(s);return true;
 }
 function resolve(s){const q=s.phase==='quarantine';s.events=[];
  for(let p=0;p<s.n;p++){const a=s.pending[p],park=s.parks[p];if(a.pass)continue;
   if(q){park.areas.quarantine=[];place(s,p,a.id,a);for(const m of a.moves||[])park.marine[m.id]=m.to}else{s.hands[p]=s.hands[p].filter(x=>x!==a.id&&x!==a.discard);if(a.discard)s.discard.push(a.discard);place(s,p,a.id,a);park.placed++;const ef=effect(s,a.area,p);if(a.hatch){const i=ef==='egg0'?0:1;place(s,p,park.eggs[i],a.hatch);park.eggs[i]=null}for(const m of a.moves)park.marine[m.id]=m.to}
   const ids=park.areas[a.area]?.filter(Boolean)??[],kind=sp(a.id),paired=a.area==='love'?counts(ids,kind)%2===0:['bridgeL','bridgeR'].includes(a.area)?counts(ids,kind)<=counts(park.areas[a.area==='bridgeL'?'bridgeR':'bridgeL'],kind):false;
   s.events.push({seat:p,id:a.id,area:a.area,slot:a.slot,hatch:!!a.hatch,moves:(a.moves||[]).length,pair:paired});
  }
  s.pending.fill(null);s.turn++;s.revision++;
  if(q){finish(s);return}
  s.roller=(s.roller+1)%s.n;
  if(s.hands[0].length){s.hands=[s.hands[s.n-1],...s.hands.slice(0,-1)];s.step++;roll(s)}
  else if(++s.round<(s.n===2?4:2))deal(s);
  else if(s.mode.side==='winter'&&s.parks.some(p=>p.areas.quarantine.length)){s.phase='quarantine';s.pending=s.parks.map(p=>p.areas.quarantine.length?null:{pass:true})}
  else finish(s);
 }
 function finish(s){for(const p of s.parks){s.discard.push(...p.eggs.filter(Boolean));p.eggs=[]}if(s.series&&s.mode.side==='summer'){const summer=s.parks.map((_,i)=>score(s,i)),turn=s.turn,revision=s.revision,difficulty=s.difficulty,next=newGame({count:s.n,seed:s.rng,side:'winter',firstSeat:s.roller,boardProfiles:s.parks.map(p=>p.profile??defaultProfile())});Object.assign(s,next,{series:{summer},turn,revision,difficulty});return}s.phase='done'}
 const all=p=>[...Object.values(p.areas).flat().filter(Boolean),...Object.values(p.mountains),...Object.keys(p.marine)];
 const counts=(ids,t)=>ids.filter(x=>sp(x)===t).length;
 function score(s,i){const p=s.parks[i],a=p.areas,own=all(p),right=all(s.parks[(i+s.n-1)%s.n]),left=all(s.parks[(i+1)%s.n]),same=[0,2,4,8,12,18,24];let d={};
  for(const [k] of pens(s)){const ar=a[k].filter(Boolean),n=ar.length,t=sp(ar[0]);let v=0;
   if(k==='same'||k==='alternate')v=same[n];if(k==='different')v=n*(n+1)/2;if(k==='trio')v=n===3?7:0;if(k==='love')v=species.reduce((z,t)=>z+5*Math.floor(counts(ar,t)/2),0);
   if(k==='king'&&n)v=s.parks.every(o=>counts(all(o),t)<=counts(own,t))?7:0;if(k==='solitary'&&n)v=counts(own,t)===1?7:0;
   if(k==='bridgeL')v=species.reduce((z,t)=>z+6*Math.min(counts(ar,t),counts(a.bridgeR,t)),0);
   if(k==='pyramid')v=a[k].reduce((z,x,j)=>z+(x?(j<3?2:j<5?4:7):0),0);
   if(k==='lookout'&&n)v=2*counts(right,t);
   d[k]=v+(k!=='quarantine'&&counts(ar,'trex')?1:0);
  }
  d.river=a.river.length;d.marina=Object.values(p.marine).reduce((z,x)=>z+marineScore(s.mode.marinaSide,x),0);d.aerial=Object.keys(p.mountains).reduce((z,k)=>{const e=effect(s,k,i);return z+(e==='3'?3:e==='7'?7:e==='neighbor'?3*counts(left,'pterodactyl'):e.startsWith('species:')?pens(s).filter(([id])=>counts(a[id].filter(Boolean),e.slice(8))>0).length:0)},0);
  return {total:Object.values(d).reduce((a,b)=>a+b,0),trex:counts(own,'trex'),detail:d};
 }
 function combinedScore(s,i){const winter=score(s,i),summer=s.series?.summer?.[i];return summer?{total:summer.total+winter.total,trex:summer.trex+winter.trex,detail:{summer:summer.total,winter:winter.total}}:winter}
 function result(s){const scores=s.parks.map((_,i)=>combinedScore(s,i)),best=Math.max(...scores.map(x=>x.total)),t=Math.min(...scores.filter(x=>x.total===best).map(x=>x.trex));return {scores,winners:scores.flatMap((x,i)=>x.total===best&&x.trex===t?[i]:[])}}
 function viewFor(s,p){return {n:s.n,mode:clone(s.mode),turn:s.turn,round:s.round,step:s.step,revision:s.revision,roller:s.roller,die:s.die,phase:s.phase,series:clone(s.series??null),bagCount:s.bag.length,hand:s.hands[p].slice(),handCounts:s.hands.map(h=>h.length),parks:s.parks.map((x,i)=>({...clone(x),eggs:i===p?x.eggs.slice():x.eggs.map(e=>e?'species:'+sp(e):null)})),ready:s.pending.map(Boolean),choices:choices(s,p),events:clone(s.events),scores:s.parks.map((_,i)=>combinedScore(s,i)),result:s.phase==='done'?result(s):null}}
 function invariant(s){const ids=[...s.bag,...s.discard,...s.hands.flat(),...s.parks.flatMap(p=>[...all(p),...p.eggs.filter(Boolean)])];return ids.length===s.initialCount&&new Set(ids).size===ids.length}
 return {species,types,names,faces,faceNames,pens,aviaries,marinaEdges,marinaPoints,marineScore,aviaryPrereq,marinaEdgesFor,effect,boardProfile,sp,newGame,choices,submit,score,result,viewFor,invariant};
};
export const draftosaurus=makeCore();
export default draftosaurus;
