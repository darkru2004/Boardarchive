// Seat-projected information only. Character traits are normalized by the shared runner.
const makeAI=()=>{
 const hash=s=>{let h=2166136261;for(const x of s)h=Math.imul(h^x.charCodeAt(0),16777619);h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;return (h>>>0)/4294967296};
 const sp=id=>Number(String(id).split(':')[0]);
 const cnt=(a,t)=>a.filter(x=>x&&sp(x)===t).length;
 const all=p=>[...Object.values(p.areas).flat().filter(Boolean),...Object.values(p.mountains),...Object.keys(p.marine)];
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 function choose(view,seat,difficulty='normal',traits={}){
 // S4 competitive AI bands; character ratings and personality remain intact.
 const rawSkill=traits?.skill??5;if(rawSkill>1)traits={...traits,skill:rawSkill<=3?2:rawSkill<=6?5:rawSkill<=8?8:10};

  const opts=view.choices;if(!opts.length)return null;
  const p=view.parks[seat],areas=p.areas,own=all(p),remaining=Math.max(0,(view.mode.marina?14:12)-p.placed);
  const trait=k=>clamp(Number.isFinite(Number(traits[k]))?Number(traits[k]):5,0,10);
  const skill=clamp(trait('skill')+({easy:-3,normal:0,hard:1.5,expert:2.5}[difficulty]??0),1,10),risk=trait('risk')/10,patience=trait('patience')/10,aggression=trait('aggression')/10;
  const salt=JSON.stringify([seat,view.turn,view.mode.side,view.hand,own,view.die]);
  if(traits.random)return opts[Math.floor(hash(salt+'random')*opts.length)];
  const noise=(11-skill)*.095+(difficulty==='easy'?.2:0),future=clamp(remaining/5,0,1)*(.4+patience*.6);
  const rivals=view.parks.map((q,i)=>({q,i,score:view.scores[i].total})).filter(x=>x.i!==seat);
  const next=(seat+1)%view.n,threat=traits.targetMode==='human'?rivals.find(x=>x.i===0):traits.targetMode==='leader'?rivals.reduce((a,b)=>a.score>=b.score?a:b):null;
  const dinoNames=['trex','stegosaurus','triceratops','parasaurolophus','spinosaurus','diplodocus'];
  const seaScore=i=>view.mode.marinaSide==='straight'&&i===5?6:[1,2,4,3,4,5,8][i]??0;
  function pen(id,k,slot){
   const t=sp(id),ar=(areas[k]||[]).filter(Boolean),n=ar.length,same=[0,2,4,8,12,18,24];let v=0;
   const available=cnt(view.hand.filter(x=>x!==id),t);
   if(k==='river')v=t===6?1+future*(1.1+risk):1;
   if(k==='same'||k==='alternate')v=same[n+1]-same[n]+future*(.4+.4*available);
   if(k==='different')v=n+1+future*.6;
   if(k==='trio')v=n===2?7:n===1?future*(2.2+risk):future*(1.2+risk);
   if(k==='love')v=cnt(ar,t)%2?5:future*(1.5+.6*Math.min(available,2));
   if(k==='king'){const mx=Math.max(...rivals.map(x=>cnt(all(x.q),t)));v=cnt(own,t)+1>=mx?4.6+future*.8:future*(1+risk);}
   if(k==='solitary')v=cnt(own,t)===0?5.6-future*(.8+.5*available):0;
   if(k==='bridgeL'||k==='bridgeR'){const other=areas[k==='bridgeL'?'bridgeR':'bridgeL'];v=cnt(other,t)>cnt(ar,t)?6:future*(1.7+risk*.6)}
   if(k==='pyramid')v=(slot<3?2:slot<5?4:7)+future*(slot<3?1:slot<5?.5:0);
   if(k==='lookout'){v=2*cnt(all(view.parks[(seat+view.n-1)%view.n]),t)+future*(.8+risk*.4)}
   if(k==='quarantine')v=2+future*1.6;
   if(k.startsWith('m:')){
    const [,r,c]=k.split(':').map(Number),grid=view.mode.aerialSide==='a'?[['3','species'],['egg','egg'],['free']]:[['egg'],['egg','species','neighbor'],['7']];
    const effect=grid[r]?.[c],bs=p.profile?.aerialSpecies??(view.mode.aerialSide==='a'?'diplodocus':'triceratops');
    v=effect==='3'?3:effect==='7'?7:effect==='free'?future*4:effect==='species'?Object.values(areas).filter(a=>cnt(a,dinoNames.indexOf(bs))>0).length+future:effect==='neighbor'?3*cnt(all(view.parks[next]),7)+future*1.5:1;
    v+=future*1.3;
   }
   if(t===0&&k!=='river'&&k!=='quarantine'&&!k.startsWith('m:')&&!cnt(ar,0))v+=1;
   if(k!=='solitary'&&areas.solitary?.some(x=>sp(x)===t)&&cnt(own,t)===1)v-=5;
   if(k!=='king'&&areas.king?.some(x=>sp(x)===t))v+=.6;
   return v;
  }
  function value(a){
   if(a.pass)return 0;
   let v=pen(a.id,a.area,a.slot);
   if(a.hatch){const [,r,c]=a.area.split(':').map(Number),eggIndex=view.mode.aerialSide==='a'?(r===1?c:-1):(r===0?0:r===1&&c===0?1:-1),egg=p.eggs[eggIndex];if(egg)v+=pen(egg,a.hatch.area,a.hatch.slot)}
   for(const m of a.moves||[])v+=Math.max(0,seaScore(m.to)-seaScore(p.marine[m.id]))+future*.45;
   const deny=(q,t)=>cnt(q.areas.same||[],t)*.4+cnt(q.areas.alternate||[],t)*.35+Math.min(1,cnt(q.areas.love||[],t)%2)*.7;
   if(a.discard)v+=aggression*(.2+skill/10)*deny(view.parks[next],sp(a.discard));
   if(threat)v+=aggression*.32*deny(threat.q,sp(a.id));
   const habit=(a.area==='same'||a.area==='love'?patience-.5:a.area==='different'||a.area==='trio'?risk-.5:0)*.25;
   return v+habit+noise*hash(salt+JSON.stringify(a));
  }
  let best=opts[0],b=-Infinity;for(const a of opts){const v=value(a);if(v>b){best=a;b=v}}return best;
 }
 return {choose};
};
export const draftosaurusAI=makeAI();
export default draftosaurusAI;
