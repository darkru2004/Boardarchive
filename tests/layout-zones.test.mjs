import {planHand,revealHandCard,planOpponentSeats,placeDialogue,createZoneLayouts} from '../src/layout-zones.js';
function verifyZones({planHand,revealHandCard,planOpponentSeats,placeDialogue,createZoneLayouts}){
 let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++};
 for(const [width,height] of [[48,40],[130,84],[240,80],[360,110],[640,150],[1280,200],[3840,300]])for(const count of [0,1,2,5,10,20,50,104])for(const aspectRatio of [5/7,1,2/3,1.4]){
  const p=planHand({width,height,count,aspectRatio});
  ok(p.cards.length===count,"count");ok(Math.abs(p.cardWidth/p.cardHeight-aspectRatio)<1e-8,"ratio");
  ok(p.cards.every(b=>b.x>=-1e-7&&b.y>=-1e-7&&b.x+b.width<=p.contentWidth+1e-7&&b.y+b.height<=p.contentHeight+1e-7),"hand bounds");
  ok(p.cards.every(b=>b.visibleWidth>=Math.min(28,b.width)-1e-7),"exposure");
  ok(p.cardWidth>=48,"minimum");
  for(const i of count?[0,count-1]:[]){const pos=revealHandCard(p,i),b=p.cards[i];ok(pos.left>=0&&pos.left<=p.contentWidth-width+1e-7,"scroll range");ok(b.x>=pos.left-1e-7&&b.x+Math.min(b.width,width)<=pos.left+width+1e-7,"card reachable");}
 }
 const no=planHand({width:200,height:100,count:8,overlap:false});ok(!no.overlap&&no.scrollX,"no overlap option");
 for(const [width,height] of [[40,30],[120,48],[300,60],[360,140],[844,100],[1280,300],[3840,600]])for(let count=1;count<=10;count++){
  const ids=Array.from({length:count},(_,i)=>i),p=planOpponentSeats({width,height,seats:ids,localSeat:0});
  ok(p.seats.length===count-1,"opponents");ok(p.seats.map(b=>b.id).join(",")===ids.slice(1).join(","),"stable order");
  ok(p.seats.every(b=>b.width>=84&&b.height>=48&&b.x>=-1e-7&&b.y>=-1e-7&&b.x+b.width<=p.contentWidth+1e-7&&b.y+b.height<=p.contentHeight+1e-7),"seat bounds");
  for(let i=0;i<p.seats.length;i++)for(let j=i+1;j<p.seats.length;j++){const a=p.seats[i],b=p.seats[j];ok(!(a.x<b.x+b.width-1e-7&&a.x+a.width>b.x+1e-7&&a.y<b.y+b.height-1e-7&&a.y+a.height>b.y+1e-7),"seat collision");}
  ok(JSON.stringify(p)===JSON.stringify(planOpponentSeats({width,height,seats:ids,localSeat:0})),"deterministic");
 }
 const all=planOpponentSeats({width:400,height:200,seats:["c","a","b"],localSeat:"a",includeLocal:true});ok(all.seats.map(s=>s.id).join("")==="cab","explicit local");
 const bounds={x:12,y:30,width:360,height:280};
 for(const x of [12,100,320,370])for(const y of [30,80,230,300])for(const preferred of ["top","bottom","left","right"]){
  const p=placeDialogue({bounds,anchor:{x,y,width:50,height:40},width:200,height:100,preferred});
  ok(p.x>=12&&p.y>=30&&p.x+p.width<=372+1e-7&&p.y+p.height<=310+1e-7,"bubble bounds");
 }
 ok(placeDialogue({bounds,anchor:{x:-200,y:0,width:20,height:20},width:100,height:40})===null,"offscreen");
 const large=placeDialogue({bounds,anchor:{x:40,y:40,width:40,height:40},width:1000,height:1000});ok(large.constrained&&large.scrollY,"oversize");
 let rect={x:10,y:20,width:300,height:110},listeners=new Set();
 const layout={getZoneRect:()=>rect,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)}};
 const a=createZoneLayouts({layout});ok(a.hand({count:3}).width===300,"adapter hand");
 const p=a.opponents({seats:[0,1,2],localSeat:0});const anchor=a.seatAnchor(p,1,{scrollLeft:5});ok(anchor.x===10+Math.max(0,p.seats[0].x-5),"anchor translate");ok(a.seatAnchor(p,1,{scrollLeft:10000})===null,"scrolled-off seat");const clipped=a.seatAnchor(p,1,{scrollLeft:p.seats[0].x+10});ok(clipped.x===10&&clipped.width===p.seats[0].width-10,"partial anchor clipped");
 let calls=0;const off=a.subscribe(()=>calls++);for(const fn of listeners){fn({type:"before-layout"});fn({type:"after-layout"});}ok(calls===1,"after only");off();ok(!listeners.size,"unsubscribe");rect=null;ok(a.hand({count:3})===null,"missing zone");
 for(const f of [()=>planHand({width:100,height:100,count:-1}),()=>planOpponentSeats({width:100,height:100,seats:[0,0],localSeat:0}),()=>planOpponentSeats({width:100,height:100,seats:[0],localSeat:1})]){let fail=false;try{f()}catch{fail=true}ok(fail,"validation")}
 return n;
}
console.log('LAYOUT ZONES PASS',verifyZones({planHand,revealHandCard,planOpponentSeats,placeDialogue,createZoneLayouts}),'assertions');
