import {rules} from './cascadia-rules.mjs';
export const profiles={
  "rapi": [
    "bear",
    "forest",
    0.85,
    0.8,
    0.8,
    0.15
  ],
  "edel": [
    "elk",
    "mountain",
    0.75,
    0.9,
    0.45,
    0.9
  ],
  "yuno": [
    "fox",
    "forest",
    0.95,
    0.5,
    0.15,
    0.9
  ],
  "yukiteru": [
    "hawk",
    "river",
    0.45,
    0.6,
    0.85,
    0.05
  ],
  "scarlet": [
    "salmon",
    "river",
    0.7,
    0.5,
    0.2,
    0.35
  ],
  "frieren": [
    "hawk",
    "mountain",
    0.9,
    0.9,
    0.85,
    0.1
  ],
  "fern": [
    "bear",
    "wetland",
    0.75,
    0.95,
    0.75,
    0.25
  ],
  "stark": [
    "elk",
    "prairie",
    0.8,
    0.4,
    0.35,
    0.2
  ],
  "levi": [
    "hawk",
    "mountain",
    0.65,
    0.95,
    0.6,
    0.65
  ],
  "eren": [
    "salmon",
    "prairie",
    0.9,
    0.4,
    0.1,
    0.75
  ],
  "mikasa": [
    "bear",
    "forest",
    0.75,
    0.8,
    0.5,
    0.45
  ],
  "erwin": [
    "elk",
    "mountain",
    0.45,
    1,
    0.8,
    0.85
  ],
  "shinchan": [
    "fox",
    "prairie",
    1,
    0.15,
    0.1,
    0.3
  ],
  "chiikawa": [
    "bear",
    "forest",
    0.9,
    0.4,
    0.95,
    0.05
  ],
  "hachiware": [
    "salmon",
    "river",
    0.75,
    0.55,
    0.7,
    0.1
  ],
  "usagi": [
    "fox",
    "wetland",
    1,
    0.2,
    0.05,
    0.4
  ],
  "yunseo": [
    "elk",
    "wetland",
    0.65,
    0.75,
    0.5,
    0.25
  ],
  "hitori": [
    "hawk",
    "forest",
    0.85,
    0.55,
    0.9,
    0.05
  ],
  "ryo": [
    "salmon",
    "river",
    0.85,
    0.7,
    0.8,
    0.2
  ],
  "kita": [
    "fox",
    "prairie",
    0.8,
    0.65,
    0.35,
    0.15
  ]
};
function createAI(rules,profiles){
 const neutral=["bear","forest",.5,.55,.5,.2],sum=o=>Object.values(o).reduce((a,b)=>a+b,0),clamp=x=>Math.max(0,Math.min(1,x)),animals=["bear","elk","salmon","hawk","fox"];
 const shuffled=(a,rng)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng.next()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a};
 const profile=id=>profiles[id]||neutral;
 function botChoose(s,traits={},rng,context={}){
 // S4: competitive strategy bands only; solo scenarios and restrictions retain their policy.
 if(!s.over&&s.seats.length>=2&&!s.restriction&&!s.scenario){
  if(traits.random){const legal=rules.legalMoves(s);return {move:legal[Math.floor(rng.next()*legal.length)],reason:"random",candidates:legal.length};}
  const raw=traits.skill??5;if(raw>1)traits={...traits,skill:raw<=3?2:raw<=6?5:raw<=8?8:10};
 }
 if(s.over)throw Error("game ended");const i=s.active,b=s.boards[i],id=context.characterId??s.players?.[i]?.characterId, [fav,hab,focus,plan,saving,deny]=profile(id);
 const skill=clamp((traits.skill??5)/10),risk=clamp((traits.risk??5)/10),patience=clamp((traits.patience??5)/10),remaining=(s.rounds??20)-Math.floor(s.turn/s.seats.length),early=remaining/(s.rounds??20);
 const oldH=rules.habitatScore(b,s.restriction),oldW=rules.wildlifeFor(s,b,i,true),front=rules.frontier(b),cost=s.restriction===8?2:1,canPay=s.nature[i]>=cost;
 const opp=s.boards[(i+1)%s.seats.length],needs=Object.fromEntries(animals.map(a=>[a,Object.values(opp).filter(t=>!t.animal&&rules.defs[t.id].wildlife.includes(a)).length]));
 // No deck, bag, unseen future draws, or private random state access.
 const positions=shuffled(front,rng).slice(0,Math.min(front.length,5+Math.floor(skill*10+plan*3)));
 const draftPairs=[];for(let t=0;t<s.marketTiles.length;t++)for(let w=0;w<s.marketTiles.length;w++)if(t===w||canPay)draftPairs.push([t,w]);
 const oldEdges=Object.fromEntries(Object.entries(b).map(([k,t])=>[k,rules.edges(t.id,t.rotation)])),placements=new Map();
 for(let t=0;t<s.marketTiles.length;t++){
  const tileId=s.marketTiles[t],def=rules.defs[tileId],rots=def.habitats.length===1?[0]:[0,1,2,3,4,5],candidates=[];
  for(const pos of (s.restriction===1||s.restriction===2?front:positions))for(const rot of rots){if(!rules.tileAllowed(s,t,pos,rot))continue;const edges=rules.edges(tileId,rot),adj=rules.near(pos),matched=adj.filter((n,d)=>oldEdges[n]?.[(d+3)%6]===edges[d]).length,open=adj.filter(n=>!Object.hasOwn(b,n)).length;
    const value=matched*(.85+plan*.35)+Number(def.habitats.includes(hab))*focus*.75+(def.keystone?.25:0)+early*(open*.09+def.wildlife.length*.11)+(rng.next()-.5)*(.35+(1-skill)*.65);
    candidates.push({pos,rot,value});}
  candidates.sort((a,b)=>b.value-a.value);placements.set(t,candidates.slice(0,2+Math.floor(skill*3)));
 }
 const out=[];
 for(const [t,w] of draftPairs){const a=s.marketWildlife[w],tileId=s.marketTiles[t],paid=t!==w?cost:0;
  for(const {pos,rot,value} of placements.get(t)){const cell={id:tileId,rotation:rot,animal:null},board={...b,[pos]:cell},newH=rules.habitatScore(board,s.restriction);
   const legal=rules.placements(s,t,w,pos,rot),ranked=legal.map(m=>{if(m.target===null)return {m,local:-2};const k=m.target,adj=rules.near(k),same=adj.filter(n=>board[n]?.animal===a).length,others=adj.filter(n=>board[n]?.animal&&board[n].animal!==a).length,free=adj.filter(n=>!board[n]?.animal).length;
      return {m,local:Number(rules.defs[board[k].id].keystone)*.8+(a==="hawk"?-same*2:a==="fox"?others*.45:same*.35)+free*.15+(rng.next()-.5)*(1-skill)*.65};}).sort((a,b)=>b.local-a.local);
   const limited=ranked.slice(0,2+Math.floor(skill*3));if(!limited.some(x=>x.m.target===null))limited.push({m:legal.find(m=>m.target===null),local:-2});
   for(const {m,local} of limited){const k=m.target,withAnimal=k===null?board:{...board,[k]:{...board[k],animal:a}},newW=rules.wildlifeFor(s,withAnimal,i,true);
    let wildlife=sum(newW)-sum(oldW),terrain=sum(newH)-sum(oldH);
    const natureGain=k!==null&&rules.defs[board[k].id].keystone?1:0;
    const favored=k!==null&&a===fav?focus*(1.0+early*.9):0;
    const denyValue=s.seats.length>1?Math.min(3,needs[a])*(deny+(traits.aggression??5)/10*.2)*.22:0;
    // Limited lookahead: reward unfinished useful spaces, not future tile predictions.
    const potential=k===null?0:early*plan*(.35+Math.max(0,local)*.25);
    const balance=early*plan*(Object.values(withAnimal).filter(x=>x.animal===a).length<=3?.4:0);
    const noise=(rng.next()-.5)*(.45+1.0*(1-skill)**1.4)*(1+risk*.25);
    const utility=wildlife*(.72+.28*skill)+terrain*(.8+.5*plan)+(newH[hab]-oldH[hab])*focus*.55+favored+potential+balance+denyValue+natureGain*(1.1+saving*early)-(paid*(1+saving*early*1.4+patience*.2))+noise+(k===null?-.9:0)+value*.13;
    out.push({move:m,utility,reason:paid?"nature":natureGain?"keystone":favored?"favorite":terrain>wildlife?"habitat":"wildlife"});
   }
  }
 }
 out.sort((a,b)=>b.utility-a.utility);
 if(!out.length){const move=rules.legalMoves(s).find(m=>m.t==="place"||m.t==="abortRestriction");if(move)return {move,reason:"habitat",candidates:0};throw Error("no candidate");}
 const best=out[0],window=out.filter(x=>x.utility>=best.utility-(.18+.3*risk+.2*(1-skill))).slice(0,1+Math.floor((1-skill)*4+risk*1.5));let chosen=window[Math.floor(rng.next()*window.length)];
 // A free overpopulation wipe is an actual turn choice, not a hidden reroll.
 const repeated=s.marketWildlife.find(a=>s.marketWildlife.filter(x=>x===a).length===3);
 if(repeated&&!s.freeWipe&&remaining>1&&best.utility<1.8+early&&rng.next()<.45+plan*.25){const m={t:"wipe",free:true,indices:s.marketWildlife.map((_,i)=>i).filter(j=>s.marketWildlife[j]===repeated)};if(rules.validate(s,m))return{move:m,reason:"refresh",candidates:out.length};}
 if(!rules.validate(s,chosen.move))throw Error("AI proposed illegal move");return{move:chosen.move,reason:chosen.reason,candidates:out.length};
 }
 return {botChoose,profile};
}
export const ai=createAI(rules,profiles);
export const botChoose=ai.botChoose;
