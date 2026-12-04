import {PILOTS,pilotProfile,pilotZones} from '../src/layout-pilot-adapter.js';
import {planPanels} from '../core/layout-panel-plan.js';
import {applyPresetZones,resolveLayoutPreset} from '../src/layout-presets.js';
import {classifyViewport} from '../core/layout-geometry.js';
function verifyPilot({PILOTS,pilotProfile,pilotZones,planPanels,applyPresetZones,resolveLayoutPreset,classifyViewport}){
 let n=0,scroll=0;const ok=(v,m)=>{if(!v)throw Error(m);n++};
 for(const id of Object.keys(PILOTS))for(const [width,height] of [[360,640],[390,844],[430,932],[640,360],[844,390],[800,1280],[1280,800],[1920,1080],[2560,1440],[3840,2160]]){
  // Model realistic host/header reservations separately from total device size.
  const w=width-8,h=Math.max(180,height-(id==="flash-point"?130:id==="azul"?104:68));
  const {mode,orientation}=classifyViewport(w,h,width>=1920?"fine":"coarse");
  const z=pilotZones(id),p=planPanels({width:w,height:h,mode,orientation,zones:applyPresetZones(PILOTS[id].preset,mode,z),profile:resolveLayoutPreset(PILOTS[id].preset,mode,pilotProfile(id,mode))});
  if(p.pageScroll)scroll++;
  ok(p.boxes.length===Object.keys(z).length,"missing zone "+id);ok(p.boxes.filter(b=>z[b.id].required).every(b=>!b.collapsed),"required "+id);
  for(const b of p.boxes)ok(b.x>=0&&b.y>=0&&b.x+b.width<=p.width+.001&&b.y+b.height<=p.height+.001,"bounds "+id);
  for(let i=0;i<p.boxes.length;i++)for(let j=i+1;j<p.boxes.length;j++){const a=p.boxes[i],b=p.boxes[j];ok(!(a.x<b.x+b.width-.001&&a.x+a.width>b.x+.001&&a.y<b.y+b.height-.001&&a.y+a.height>b.y+.001),"overlap "+id);}
 }
 return {assertions:n,combos:Object.keys(PILOTS).length*10,scroll};
}
console.log('LAYOUT PILOT PASS',verifyPilot({PILOTS,pilotProfile,pilotZones,planPanels,applyPresetZones,resolveLayoutPreset,classifyViewport}));
