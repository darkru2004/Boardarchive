import assert from 'node:assert/strict';
import {createNetwork} from '../sdk/core/network-engine.js';
import {TTRCore,TTR_MAPS} from '../games/ticket-to-ride/ticket-to-ride.js';
import {scoreOf,SETS,cellsOf} from '../games/sprawlopolis/sprawlopolis.js';
function runNetworkParity(create,maps,legacyConnected,scoreOf,cards,cellsOf,assert){
 let seed=72461;const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n};
 let railBoards=0,railChecks=0,roadBoards=0;
 for(const m of Object.values(maps)){
   const cities=Object.keys(m.cities);if(!cities.length)continue;
   for(let trial=0;trial<25;trial++){
     const owners={};for(const r of m.routes){const p=random(4);if(p<2)owners[r.id]=p}
     const g=create();for(const id of cities){g.addNode({id});g.addPort({id,node:id})}
     for(const r of m.routes)if(owners[r.id]===0)g.connect({id:r.id,from:r.a,to:r.b,directed:false,cost:r.length});
     const comp=g.components(),index=new Map();comp.forEach((c,i)=>c.forEach(id=>index.set(id,i)));
     for(const a of cities)for(const b of cities){assert((index.get(a)===index.get(b))===legacyConnected(m,owners,0,a,b),'rail '+m.id+' '+a+' '+b);railChecks++}
     railBoards++;
   }
 }
 for(let trial=0;trial<200;trial++){
   const cells={};
   for(let i=0;i<1+trial%15;i++){
     const card=cards[random(cards.length)],x=random(10)-5,y=random(10)-5;
     for(const c of cellsOf(card,random(2)))cells[`${x+c.dx},${y+c.dy}`]=c.z*16+c.m;
   }
   const legacy=scoreOf({cells,goals:[],mode:'normal'}),g=create();
   for(const [id,v] of Object.entries(cells))if(v&15){g.addNode({id});g.addPort({id,node:id})}
   for(const [id,v] of Object.entries(cells)){
     const [x,y]=id.split(',').map(Number),m=v&15;if(!m)continue;
     for(const [dx,dy,bit,opp] of [[1,0,2,8],[0,1,4,1]]){
       const to=`${x+dx},${y+dy}`;if((m&bit)&&(cells[to]&opp))g.connect({id:id+'>'+to,from:id,to,directed:false});
     }
   }
   const lengths=g.components().map(c=>c.length).sort((a,b)=>b-a);
   assert(lengths.length===legacy.roads&&JSON.stringify(lengths)===JSON.stringify(legacy.a.roadLens),'road '+trial);
   roadBoards++;
 }
 return {railBoards,railChecks,roadBoards};
}
console.log('network parity',runNetworkParity(createNetwork,TTR_MAPS,TTRCore.connected,scoreOf,SETS.base.cards,cellsOf,assert));
