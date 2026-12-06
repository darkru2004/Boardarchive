export const enabledCards={
  "bear": [
    "A",
    "B",
    "C",
    "D",
    "E",
    "F",
    "G",
    "KS",
    "EC"
  ],
  "elk": [
    "A",
    "B",
    "C",
    "D",
    "E",
    "F",
    "G",
    "KS"
  ],
  "salmon": [
    "A",
    "B",
    "C",
    "D",
    "E",
    "F",
    "G",
    "KS"
  ],
  "hawk": [
    "A",
    "B",
    "C",
    "D",
    "E",
    "F",
    "G",
    "KS",
    "EC"
  ],
  "fox": [
    "A",
    "B",
    "C",
    "D",
    "E",
    "F",
    "G",
    "KS"
  ]
};
function makeScoring(enabled){
 const dirs=[[1,-1],[1,0],[0,1],[-1,1],[-1,0],[0,-1]],animals=Object.keys(enabled);
 const xy=k=>k.split(",").map(Number), key=(q,r)=>`${q},${r}`, add=(k,d)=>{const [q,r]=xy(k),[a,b]=dirs[d];return key(q+a,r+b)},near=k=>dirs.map((_,d)=>add(k,d));
 const uniq=a=>[...new Set(a)],sum=a=>a.reduce((x,y)=>x+y,0),cap=(a,n)=>a[Math.min(a.length-1,n)];
 function groups(keys){const left=new Set(keys),out=[];while(left.size){const k=left.values().next().value,g=[k];left.delete(k);for(let i=0;i<g.length;i++)for(const n of near(g[i]))if(left.delete(n))g.push(n);out.push(g);}return out;}
 // Exact maximum-weight disjoint set packing; an unused token is legal.
 function pack(keys,candidates){const ids=new Map(keys.map((k,i)=>[k,i])), choices=keys.map(()=>[]),seen=new Map();for(const [ks,v] of candidates){if(v<=0||ks.some(k=>!ids.has(k)))continue;const mask=ks.reduce((m,k)=>m|(1<<ids.get(k)),0);if(!mask)continue;seen.set(mask,Math.max(seen.get(mask)||0,v));}for(const [mask,v] of seen)for(let i=0;i<keys.length;i++)if(mask&(1<<i))choices[i].push([mask,v]);const memo=new Map([[0,0]]);function best(m){if(memo.has(m))return memo.get(m);const bit=m&-m,i=31-Math.clz32(bit);let v=best(m^bit);for(const [mask,w] of choices[i])if((m&mask)===mask)v=Math.max(v,w+best(m^mask));memo.set(m,v);return v;}if(keys.length>23)throw Error("too many wildlife");return best((1<<keys.length)-1);}
 function shapes(keys,patterns,score){const set=new Set(keys),out=[];for(const k of keys)for(const p of patterns)for(let d=0;d<6;d++){let points=p.map(([x,y])=>{for(let t=0;t<d;t++)[x,y]=[-y,x+y];const [q,r]=xy(k);return key(q+x,r+y);});if(points.every(k=>set.has(k)))out.push([points,score(points,p)]);}return out;}
 const linePatterns=Array.from({length:4},(_,i)=>Array.from({length:i+1},(_,j)=>[j,0]));
 const clusterPatterns=[[[0,0]],[[0,0],[1,0]],[[0,0],[1,0],[0,1]],[[0,0],[1,0],[0,1],[1,1]]];
 const ring=dirs.map(x=>x.slice()),ringPatterns=Array.from({length:6},(_,i)=>{const p=ring.slice(0,i+1),[q,r]=p[0];return p.map(([x,y])=>[x-q,y-r]);});
 const patternsFor={A:linePatterns,B:clusterPatterns,D:ringPatterns,F:[clusterPatterns[2]],G:clusterPatterns};
 // Alternating straight directions, rotated or mirrored. Entire connected run must match.
 function zigzag(g){if(g.length<=2)return true;const target=new Set(g);for(const k of g)for(let d=0;d<6;d++)for(const mirror of [-1,1]){let p=k;const seen=new Set([p]);for(let i=1;i<g.length;i++){p=add(p,(d+(i%2===0?mirror:0)+6)%6);if(!target.has(p)||seen.has(p))break;seen.add(p);}if(seen.size===g.length)return true;}return false;}
 function normalize(mode){if(mode==="family"||mode==="intermediate")return mode;const m=typeof mode==="string"?Object.fromEntries(animals.map(a=>[a,mode])):mode;if(!m||animals.some(a=>!enabled[a].includes(m[a])))throw Error("unsupported wildlife card selection");return Object.fromEntries(animals.map(a=>[a,m[a]]));}
 function score(b,mode,defs,edges){const selection=normalize(mode??"A"),at=k=>b[k]?.animal,ak=a=>Object.keys(b).filter(k=>at(k)===a),ag=a=>groups(ak(a)),around=g=>uniq(g.flatMap(near)).filter(k=>!g.includes(k)),adjAnimals=g=>around(g).filter(k=>at(k)),types=ks=>uniq(ks.map(at).filter(Boolean)),has=(k,h)=>defs[b[k]?.id]?.habitats.includes(h),counts=ks=>animals.map(a=>ks.filter(k=>at(k)===a).length),nonfox=ks=>counts(ks).slice(0,4),pairs=ks=>nonfox(ks).filter(n=>n>=2).length;
 if(typeof selection==="string")return Object.fromEntries(animals.map(a=>[a,sum(ag(a).map(g=>cap(selection==="family"?[0,2,5,9]:[0,0,5,8,12],g.length)))]));
 const bears=ag("bear"),elks=ak("elk"),salmon=ag("salmon").filter(g=>g.every(k=>near(k).filter(n=>at(n)==="salmon").length<=2)),hawks=ak("hawk"),foxes=ak("fox");
 // Walk straight rays across empty positions as well as tiles; intervening hawks block.
 const bound=Math.max(1,...Object.keys(b).flatMap(k=>xy(k).map(Math.abs)))*2+2;
 function rays(k,target){const out=[];for(let d=0;d<6;d++){let p=k,between=[];for(let step=1;step<=bound;step++){p=add(p,d);const a=at(p);if(a===target){if(step>=2)out.push({from:k,to:p,between:between.slice()});break;}if(a==="hawk")break;between.push(p);}}return out;}
 const sight=hawks.flatMap(k=>rays(k,"hawk")),lines=sight.filter(x=>x.from<x.to),isolated=k=>near(k).every(n=>at(n)!=="hawk"),eco=[0,3,6,9,13,17,22,27];
 const bf={
 A:()=>cap([0,4,11,19,27],bears.filter(g=>g.length===2).length),
 B:()=>10*bears.filter(g=>g.length===3).length,
 C:()=>sum(bears.map(g=>[0,2,5,8][g.length]||0))+([1,2,3].every(n=>bears.some(g=>g.length===n))?3:0),
 D:()=>sum(bears.map(g=>[0,0,5,8,13][g.length]||0)),
 E:()=>3*bears.filter(g=>g.length===1&&near(g[0]).some(k=>!Object.hasOwn(b,k))).length,
 F:()=>12*bears.filter(g=>g.length>=3&&["elk","salmon","hawk","fox"].every(a=>types(adjAnimals(g)).includes(a))).length,
 G:()=>cap([0,5,12,20,29],bears.filter(g=>g.length===2&&g.some(k=>has(k,"forest"))).length),
 KS:()=>Math.max(...[1,2,3,4].map(n=>bears.filter(g=>g.length===n).length*[0,2,5,9,13][n])),
 EC:()=>cap(eco,bears.filter(g=>g.length===1&&near(g[0]).some(k=>at(k)==="salmon")).length)};
 const ef={
 A:()=>pack(elks,shapes(elks,patternsFor.A,g=>[0,2,5,9,13][g.length])),
 B:()=>pack(elks,shapes(elks,patternsFor.B,g=>[0,2,5,9,13][g.length])),
 C:()=>sum(ag("elk").map(g=>cap([0,2,4,7,10,14,18,23,28],g.length))),
 D:()=>pack(elks,shapes(elks,patternsFor.D,g=>[0,2,5,8,12,16,21][g.length])),
 E:()=>cap([0,8,17,27],pack(elks,shapes(elks,[ringPatterns[2]],()=>1))),
 F:()=>pack(elks,shapes(elks,patternsFor.F,g=>13-adjAnimals(g).length)),
 G:()=>pack(elks,shapes(elks,patternsFor.G,g=>g.some(k=>has(k,"prairie"))?[0,3,6,10,14][g.length]:0)),
 KS:()=>Math.max(...[0,1,2].map(d=>cap([0,5,12,20,29],pack(elks,elks.filter(k=>at(add(k,d))==="elk").map(k=>[[k,add(k,d)],1])))))};
 const sf={
 A:()=>sum(salmon.map(g=>cap([0,2,5,8,12,16,20,25],g.length))),
 B:()=>sum(salmon.map(g=>cap([0,2,4,9,11,17],g.length))),
 C:()=>sum(salmon.map(g=>cap([0,0,0,10,12,15],g.length))),
 D:()=>sum(salmon.filter(g=>g.length>=3).map(g=>g.length+adjAnimals(g).length)),
 E:()=>sum(salmon.filter(zigzag).map(g=>cap([0,2,5,9,13,17,21],g.length))),
 KS:()=>sum(salmon.filter(g=>g.length>=3).map(g=>sum(animals.filter(a=>a!=="salmon").flatMap(a=>groups(adjAnimals(g).filter(k=>at(k)===a)).map(group=>cap([0,1,3,5],group.length)))))),
 F:()=>sum(salmon.map(g=>cap([0,1,3,7,10,13,17,22],g.length)+adjAnimals(g).filter(k=>at(k)==="bear").length)),
 G:()=>sum(salmon.map(g=>cap([0,2,4,7,10,14],g.length)+g.filter(k=>has(k,"river")).length))};
 const hf={
 A:()=>cap([0,2,5,8,11,14,18,22,26],hawks.filter(isolated).length),
 B:()=>cap([0,0,5,9,12,16,20,24,28],hawks.filter(k=>isolated(k)&&sight.some(x=>x.from===k)).length),
 C:()=>3*lines.length,
 D:()=>pack(hawks,lines.map(x=>[[x.from,x.to],cap([0,4,7,9],types(x.between).filter(a=>a!=="hawk").length)])),
 E:()=>7*lines.filter(x=>sight.filter(y=>y.from===x.from).length===1&&sight.filter(y=>y.from===x.to).length===1).length,
 F:()=>cap([0,2,5,10,13,18,25],hawks.filter(k=>rays(k,"fox").length).length),
 G:()=>cap([0,7,14,22,31],pack(hawks,lines.filter(x=>uniq(x.between.flatMap(k=>defs[b[k]?.id]?.habitats||[])).length>=3).map(x=>[[x.from,x.to],1]))),
 KS:()=>{const n=uniq(hawks.flatMap(near)).filter(k=>!Object.hasOwn(b,k)).length;return [3,6,9,12,16,20,25,30].reduce((v,t,i)=>n>=t?[2,4,7,10,14,18,22,27][i]:v,0)},
 EC:()=>cap(eco,hawks.filter(k=>rays(k,"elk").length&&rays(k,"fox").length).length)};
 const ff={
 A:()=>sum(foxes.map(k=>types(near(k)).length)),
 B:()=>sum(foxes.map(k=>cap([0,3,5,7],pairs(near(k))))),
 C:()=>sum(foxes.map(k=>Math.max(0,...nonfox(near(k))))),
 D:()=>pack(foxes,foxes.flatMap(k=>near(k).filter(n=>at(n)==="fox"&&k<n).map(n=>[[k,n],cap([0,5,7,9,11],pairs(around([k,n])))]))),
 E:()=>sum(foxes.map(k=>{const n=near(k).filter(n=>at(n)).length;return n===6?4:n>=4?2:0})),
 F:()=>4*foxes.filter(k=>types(near(k)).length===2).length,
 G:()=>sum(foxes.map(k=>uniq(near(k).map((n,d)=>b[n]?edges(b[n].id,b[n].rotation)[(d+3)%6]:null).filter(Boolean)).length)),
 KS:()=>sum(foxes.map(k=>sum(uniq(nonfox(near(k)).filter(n=>n>=1&&n<=3)).map(n=>[0,1,2,2][n]))))};
 return {bear:bf[selection.bear](),elk:ef[selection.elk](),salmon:sf[selection.salmon](),hawk:hf[selection.hawk](),fox:ff[selection.fox]()};
 }
 return {normalize,score,pack,near,groups,shapes,zigzag};
}
export const scoring=makeScoring(enabledCards);
