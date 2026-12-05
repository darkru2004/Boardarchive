// AI operates only on projected seat view.
const makeAI=()=>{
 function choose(view,seat,difficulty='normal',traits={}){
  const opts=view.choices;if(!opts.length)return null;
  const p=view.parks[seat],areas=p.areas,sp=id=>Number(String(id).split(':')[0]),own=Object.values(areas).flat().filter(Boolean),remaining=(view.mode.marina?14:12)-p.placed;
  const hash=(s)=>{let h=2166136261;for(const x of s)h=Math.imul(h^x.charCodeAt(0),16777619);return (h>>>0)/4294967296};
  const cnt=(a,t)=>a.filter(x=>x&&sp(x)===t).length;
  const easy=difficulty==='easy',hard=['hard','expert'].includes(difficulty),expert=difficulty==='expert';
  const bias=Number(traits.greed??traits.risk??0.5);const noise=easy?5:difficulty==='normal'?1.15:expert?.12:.5;
  function value(a){
   if(a.pass)return 0;const t=sp(a.id),k=a.area,ar=(areas[k]||[]).filter(Boolean),n=ar.length, same=[0,2,4,8,12,18,24];
   let v=0;
   if(k==='river')v=1;
   if(k==='same'||k==='alternate')v=same[n+1]-same[n]+(remaining>4?.55:0);
   if(k==='different')v=n+1+(remaining>4?.55:0);
   if(k==='trio')v=n===2?7:n===1?(remaining>1?3.2:0):(remaining>2?2.2:0);
   if(k==='love')v=cnt(ar,t)%2?5:(remaining>1?1.8:.1);
   if(k==='king'){const mx=Math.max(...view.parks.filter((_,i)=>i!==seat).map(o=>cnt(Object.values(o.areas).flat(),t)));v=cnt(own,t)+1>=mx?4.8:remaining>3?2:0;}
   if(k==='solitary')v=cnt(own,t)===0?5.5:0;
   if(k==='bridgeL'||k==='bridgeR'){const other=areas[k==='bridgeL'?'bridgeR':'bridgeL'];v=cnt(other,t)>cnt(ar,t)?6:remaining>1?2:0}
   if(k==='pyramid')v=a.slot<3?2:a.slot<5?4:7;
   if(k==='lookout'){const r=view.parks[(seat+view.n-1)%view.n];v=2*cnt(Object.values(r.areas).flat(),t)+(remaining>2?1:0)}
   if(k==='quarantine')v=remaining>2?2.8:1.5;
   if(k.startsWith('m:'))v=4+(a.hatch?2.5:0);
   if(t===0&&k!=='river'&&k!=='quarantine'&&!cnt(ar,0))v+=1;
   if(k!=='solitary'&&areas.solitary?.some(x=>sp(x)===t)&&cnt(own,t)===1)v-=5;
   v+=(a.moves||[]).length*1.35;
   if(hard&&a.discard){let nxt=view.parks[(seat+1)%view.n],dt=sp(a.discard);v+=.35*cnt(nxt.areas.same||[],dt)+.3*cnt(nxt.areas.alternate||[],dt)}
   if(hard&&remaining>1&&k==='different')v+=.3*(bias||.5);
   return v+noise*hash(JSON.stringify([view.turn,seat,a.id,k,a.slot,a.discard,a.hatch,a.moves]));
  }
  let best=opts[0],b=-Infinity;for(const a of opts){const v=value(a);if(v>b){best=a;b=v}}return best;
 }
 return {choose};
};
export const draftosaurusAI=makeAI();
export default draftosaurusAI;
