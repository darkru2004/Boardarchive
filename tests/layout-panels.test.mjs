import {normalizeZone,planPanels} from '../core/layout-panel-plan.js';
function testPanels(){
 let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++};
 const zones={status:{required:true,minHeight:44},board:{required:true,minWidth:220,minHeight:220,priority:100},market:{required:true,minWidth:140,minHeight:100,priority:90},actions:{required:true,minHeight:44},log:{collapsible:true,minHeight:100,priority:5},opponents:{collapsible:true,minHeight:80,priority:20}};
 for(const [w,h] of [[360,640],[390,844],[430,932],[640,360],[844,390],[800,1280],[1280,800],[1920,1080],[2560,1440],[3840,2160]]){
  const p=planPanels({width:w,height:h,zones});
  ok(p.boxes.length===6,"zones");ok(p.boxes.every(b=>b.x>=0&&b.y>=0&&b.x+b.width<=w+.001&&b.y+b.height<=p.height+.001),"bounds");ok(p.boxes.filter(b=>zones[b.id].required).every(b=>!b.collapsed),"required");
  for(let i=0;i<p.boxes.length;i++)for(let j=i+1;j<p.boxes.length;j++){const a=p.boxes[i],b=p.boxes[j];ok(!(a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y),"overlap")}
  ok(Math.abs(p.columns.reduce((a,b)=>a+b,0)-w)<.01,"tracks");
 }
 const p=planPanels({width:844,height:340,zones,mode:"compact-landscape"});ok(p.kind==="split","split");ok(p.boxes.find(b=>b.id==="log").collapsed&&!p.boxes.find(b=>b.id==="opponents").collapsed,"low priority first");
 const roomy=planPanels({width:844,height:390,zones,mode:"compact-landscape"});ok(!roomy.boxes.find(b=>b.id==="log").collapsed,"no needless collapse");
 const q=planPanels({width:200,height:160,zones,panels:{log:"expanded",board:"collapsed"}});ok(q.pageScroll&&q.kind==="stack","scroll");ok(!q.boxes.find(b=>b.id==="log").collapsed,"explicit expanded");ok(!q.boxes.find(b=>b.id==="board").collapsed,"required cannot collapse");ok(q.boxes.find(b=>b.id==="board").constrained,"width diagnostic");
 const r=planPanels({width:1000,height:700,zones:{board:{minHeight:100,aspectRatio:1,maxWidth:300},overlay:{},log:{collapsible:true}},panels:{log:"collapsed"}});ok(r.overlay.length===1&&!r.boxes.some(b=>b.id==="overlay"),"overlay");ok(r.boxes.find(b=>b.id==="log").height===44,"reopen");ok(r.boxes.find(b=>b.id==="board").width<=300,"max");ok(r.boxes.find(b=>b.id==="board").width===r.boxes.find(b=>b.id==="board").height,"aspect");
 for(const s of [{priority:101},{required:true,collapsible:true},{minWidth:-1},{minHeight:80,maxHeight:20},{aspectRatio:0}]){let fail=false;try{normalizeZone("board",s)}catch{fail=true}ok(fail,"invalid")}
 ok(planPanels({width:0,height:1})===null,"zero");ok(planPanels({width:300,height:400,zones:{}}).boxes.length===0,"empty");return n;
}
console.log('LAYOUT PANELS PASS',testPanels(),'assertions');
