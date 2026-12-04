import {runLabMatrix,createLabViewport,fixtureZones,inspectPlan} from '../src/layout-lab.js';
import {LAYOUT_PRESETS} from '../src/layout-presets.js';

function verifyLab({runLabMatrix,createLabViewport,fixtureZones,inspectPlan,LAYOUT_PRESETS}){
 let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++};
 const results=runLabMatrix();ok(results.length===80,"matrix size");
 for(const r of results)ok(r.faults.length===0,r.preset+"/"+r.name);
 ok(results.filter(r=>r.pageScroll).length===11,"scroll fallback");
 for(const id of LAYOUT_PRESETS){const z=fixtureZones(id);ok(Object.values(z).every(x=>!(x.required&&x.collapsible)),"required");}
 const v=createLabViewport(844,390);let changes=0;const off=v.subscribe(()=>changes++);const prev=v.getSnapshot();
 v.set(844,390,"coarse");ok(v.getSnapshot()===prev&&changes===0,"dedupe");
 v.set(390,844,"coarse");ok(v.getSnapshot().mode==="portrait"&&changes===1,"rotation");
 v.set(1920,1080,"fine");ok(v.getSnapshot().mode==="desktop-wide"&&changes===2,"desktop");
 off();v.set(1280,800,"coarse");ok(changes===2,"unsubscribe");v.dispose();const last=v.getSnapshot();v.set(360,640);ok(v.getSnapshot()===last,"dispose");
 const faults=inspectPlan({width:100,height:100,boxes:[{id:"board",x:0,y:0,width:100,height:100,collapsed:true}]},{board:{required:true},hand:{required:true}});
 ok(faults.length===2,"diagnostic detects required and missing");
 return n;
}

console.log('LAYOUT LAB PASS',verifyLab({runLabMatrix,createLabViewport,fixtureZones,inspectPlan,LAYOUT_PRESETS}),'assertions');
