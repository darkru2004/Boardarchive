import {resolveLayoutPreset,applyPresetZones,LAYOUT_PRESETS,LAYOUT_MODES} from '../src/layout-presets.js';
import {planPanels} from '../core/layout-panel-plan.js';
function verifyPresets({resolveLayoutPreset,applyPresetZones,planPanels,LAYOUT_PRESETS,LAYOUT_MODES}){
 let n=0;const check=(v,label)=>{if(!v)throw Error(label);n++};
 const view={"compact-portrait":[360,640],"portrait":[390,844],"compact-landscape":[844,390],"tablet-portrait":[800,1280],"tablet-landscape":[1280,800],"desktop":[1600,900],"desktop-wide":[3840,2160]};
 const fixtures={board:["status","board","actions","inventory","objectives","log"],workbench:["status","board","market","inventory","actions","opponents","log"],market:["status","market","inventory","board","actions","opponents"],hand:["status","hand","deck","board","actions","opponents"],social:["status","opponents","dialogue","board","hand","actions"],puzzle:["status","board","objectives","hand","actions"],battle:["status","board","hand","deck","actions","inventory"],dice:["status","board","actions","inventory","opponents"]};
 const signatures=new Set();
 for(const id of LAYOUT_PRESETS)for(const mode of LAYOUT_MODES){
  const [width,height]=view[mode],p=resolveLayoutPreset(id,mode),zones=Object.fromEntries(fixtures[id].map(k=>[k,["status","actions",p.primary].includes(k)?{required:true}:k==="log"?{collapsible:true}:{}]));
  const z=applyPresetZones(id,mode,zones),a=planPanels({width,height,mode,zones:z,profile:p});
  check(a.boxes.length===fixtures[id].length,id+" missing");
  check(a.boxes.filter(b=>zones[b.id].required).every(b=>!b.collapsed),id+" required");
  check(a.boxes.every(b=>b.width>0&&b.height>0&&b.x>=0&&b.y>=0&&b.x+b.width<=width+.001&&b.y+b.height<=a.height+.001),id+" bounds");
  check(JSON.stringify(a)===JSON.stringify(planPanels({width,height,mode,zones:z,profile:p})),id+" deterministic");
  for(let i=0;i<a.boxes.length;i++)for(let j=i+1;j<a.boxes.length;j++){const x=a.boxes[i],y=a.boxes[j];check(!(x.x<y.x+y.width-.00001&&x.x+x.width>y.x+.00001&&x.y<y.y+y.height-.00001&&x.y+x.height>y.y+.00001),id+" overlap");}
  if(mode==="tablet-landscape")signatures.add(JSON.stringify([p.primary,p.main,p.bottom,p.mainRatio]));
  check(Object.isFrozen(p)&&Object.isFrozen(p.order),id+" immutable");
 }
 check(signatures.size===8,"distinct presets");
 check(resolveLayoutPreset("board","portrait").forceStack,"portrait");
 check(resolveLayoutPreset("board","tablet-portrait").allowPortraitSplit,"tablet portrait");
 check(resolveLayoutPreset("board","desktop",{mainRatio:.8}).mainRatio===.8,"override");
 const explicit=applyPresetZones("board","desktop",{board:{minWidth:50,minHeight:20,priority:7,required:false,maxWidth:80},log:{maxHeight:22}});
 check(explicit.board.minWidth===50&&explicit.board.minHeight===20&&explicit.board.priority===7&&explicit.board.required===false,"explicit");
 check(explicit.log.minHeight===22,"max wins");
 check(Object.keys(applyPresetZones("hand","portrait",{hand:{}})).length===1,"no implicit zones");
 for(const args of [["bad","desktop"],["board","bad"],["board","desktop",{mainRatio:1}],["board","desktop",{top:["status"],bottom:["status"]}]]){let failed=false;try{resolveLayoutPreset(...args)}catch{failed=true}check(failed,"invalid");}
 return n;
}
console.log('LAYOUT PRESETS PASS',verifyPresets({resolveLayoutPreset,applyPresetZones,planPanels,LAYOUT_PRESETS,LAYOUT_MODES}),'assertions');
