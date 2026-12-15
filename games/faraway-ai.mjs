// Public-information strategy. No opponent hands, offers, pending selections or deck order.
export function createFarawayAI(E,catalog){
 const R=Object.fromEntries(catalog.regions.map(c=>[c.number,c])),Z=Object.fromEntries(catalog.sanctuaries.map(c=>[c.tile,c])),icons=['stone','chimera','thistle'],colors=['red','green','blue','yellow'];
 const future={stone:.32,chimera:.25,thistle:.19,night:.34,clue:.29,red:.29,green:.29,blue:.29,yellow:.29,colorless:.25};
 function project(p,z,left,skill,risk){const exact=E.score(p,z).total;if(!left)return exact;const vis=z.map(id=>Z[id]);let gain=0;
 for(let j=p.length-1;j>=0;j--){const c=R[p[j]];vis.push(c);if(!c.fame)continue;const n=E.counts(vis),{points,missing}=E.evaluate(c,n),f=c.fame;let prob=Object.entries(missing).reduce((v,[k,m])=>v*Math.min(1,(future[k]*left+.14)/(m+.16)),1);if(skill<=3&&Object.keys(missing).length)prob*=.3;prob=Math.min(1,prob*(1+(risk-5)*.02));const term=k=>n[k]+(future[k]??0)*left;
 const base=typeof f==='number'?f:f.score*(typeof f.per==='object'?term(f.per.region1)+term(f.per.region2):f.per==='colorSet'?Math.min(...colors.map(term)):f.per==='wonderSet'?Math.min(...icons.map(term)):term(f.per));
 gain+=Math.max(0,base*prob-points);}
 return exact+gain*(skill<4?.35:skill<7?.65:.85)+E.counts(vis).clue*Math.min(left,4)*.33;}
 function utility(p,z,id,left,skill,risk,pat){const c=R[id],inc=p.length&&id>p.at(-1);let v=project([...p,id],z,left,skill,risk)-project(p,z,left,skill,risk);if(inc)v+=3+Math.min(3,E.counts([...p.map(x=>R[x]),c,...z.map(x=>Z[x])]).clue)*.45;
 if(left)v+=(76-id)/76*(skill<4?1:2.8)+(c.clue?Math.min(left,5)*.45:0)+Object.values(c.wonders).reduce((a,b)=>a+b,0)*.5+(pat-5)*.09*Number(!!inc);return v;}
 return function botChoose(s,t={},rng){const moves=E.legalMoves(s),i=s.next,skill=Math.max(1,Math.min(10,Math.round(t.skill??5))),risk=t.risk??5,pat=t.patience??5,ag=t.aggression??5,p=s.paths[i],z=s.shrines[i],h=s.hands[i],left=8-s.round;
 if(!moves.length)throw Error('No legal action');if(moves.length===1)return {move:moves[0],reason:'play'};if(s.phase==="setup")return {move:moves[0],reason:"start"};if(skill===1||t.random)return {move:moves[Math.floor(rng.next()*moves.length)],reason:'random'};
 if(s.phase==="opening"){const value=id=>utility([],[],id,7,skill,risk,pat);return {move:moves.reduce((a,b)=>value(a.id)<value(b.id)?a:b),reason:"plan"};}
 const seen=new Set([...s.paths.flat(),...s.market,...h]),unseen=catalog.regions.map(c=>c.number).filter(id=>(s.expansion||id>=1&&id<=68)&&!seen.has(id));const U=(p,z,id,l)=>utility(p,z,id,l,skill,risk,pat),P=(p,z,l)=>project(p,z,l,skill,risk);
 function forecast(path,hand,steps){if(skill<9||!steps)return 0;let v=0,sim=skill===10?8:4;for(let j=0;j<sim;j++){const pp=path.slice(),hh=hand.slice(),pool=unseen.filter(id=>!hh.includes(id)&&!pp.includes(id));for(let k=0;k<Math.min(steps,3);k++){if(pool.length&&hh.length<3)hh.push(pool.splice(Math.floor(rng.next()*pool.length),1)[0]);if(!hh.length)break;const b=hh.reduce((a,b)=>U(pp,z,b,steps-k-1)>U(pp,z,a,steps-k-1)?b:a);pp.push(b);hh.splice(hh.indexOf(b),1);}v+=P(pp,z,Math.max(0,steps-3))-P(path,z,steps);}return v/sim*.4;}
 let best=null;for(const m of moves){let v=0;if(m.type==='play'){v=U(p,z,m.id,left);if(skill>=5&&left){const hh=h.filter(x=>x!==m.id);v+=Math.max(0,...hh.map(id=>U([...p,m.id],z,id,left-1)))*(.14+(skill-5)*.04)+forecast([...p,m.id],hh,left);}}
 else if(m.type==='draft'){v=U(p,z,m.id,Math.max(0,left-1));if(skill>=4){const existing=Math.max(0,...h.map(id=>U(p,z,id,Math.max(0,left-1))));v=v*.65+Math.max(0,v-existing)*.35;}if(skill>=7){let deny=0;for(let j=0;j<s.paths.length;j++)if(j!==i)deny=Math.max(deny,U(s.paths[j],s.shrines[j],m.id,Math.max(0,left-1)));v+=Math.max(0,deny)*(.04+(skill-7)*.015)*ag/5;}v+=forecast(p,[...h,m.id],left);}
 else{const c=Z[m.id];v=P(p,[...z,m.id],left)-P(p,z,left);if(left)v+=Object.values(c.wonders).reduce((a,b)=>a+b,0)*.5+(c.clue?left*.28:0);}
 v+=(rng.next()-.5)*([0,0,5.5,3.8,2.4,1.5,.9,.55,.3,.15,.05][skill]??0);if(!best||v>best.v)best={move:m,v,reason:m.type==='sanctuary'?'good':m.type==='draft'?'plan':'play'};}return {move:best.move,reason:best.reason};};
}
