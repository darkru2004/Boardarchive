// Layout engine stage 03: isolated viewport observer; no host/game mutations.
import {measureAvailableRect,makeViewportSnapshot} from '../core/layout-geometry.js';
export function createViewport({root,win=root?.ownerDocument?.defaultView,doc=root?.ownerDocument,getHostRect,getSafeArea,onError=()=>{}}={}){
  if(!root||!win||!doc||typeof root.getBoundingClientRect!=="function")throw new TypeError("layout viewport requires a DOM root");
  let disposed=false,snapshot=null,pending=null,probe=null;
  const cleanups=[],listeners=new Set();
  const report=error=>{try{onError(error)}catch{}};
  const listen=(target,type,fn,options)=>{if(!target?.addEventListener)return;target.addEventListener(type,fn,options);cleanups.push(()=>target.removeEventListener(type,fn,options));};
  const queries={};
  for(const [key,query] of Object.entries({coarse:"(pointer: coarse)",fine:"(pointer: fine)",hover:"(hover: hover)",anyFine:"(any-pointer: fine)",anyCoarse:"(any-pointer: coarse)"})){
    const m=win.matchMedia?.(query);queries[key]=m;
    if(m?.addEventListener)listen(m,"change",schedule);
    else if(m?.addListener){m.addListener(schedule);cleanups.push(()=>m.removeListener(schedule));}
  }
  const px=value=>{const n=parseFloat(value);return Number.isFinite(n)?Math.max(0,n):0};
  function readSafeArea(){
    if(getSafeArea){const s=getSafeArea()??{};return Object.fromEntries(["top","right","bottom","left"].map(k=>[k,px(s[k])]));}
    if(!probe&&doc.body&&doc.createElement){
      probe=doc.createElement("div");
      probe.setAttribute("aria-hidden","true");
      probe.style.cssText="position:fixed;inset:0;visibility:hidden;pointer-events:none;width:0;height:0;overflow:hidden;box-sizing:content-box;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)";
      doc.body.appendChild(probe);
    }
    const s=probe?win.getComputedStyle(probe):{};
    return {top:px(s.paddingTop),right:px(s.paddingRight),bottom:px(s.paddingBottom),left:px(s.paddingLeft)};
  }
  function measure(){
    if(root.isConnected===false||root.getClientRects?.().length===0)return null;
    const r=root.getBoundingClientRect(),s=win.getComputedStyle(root);
    if(s.display==="none"||s.visibility==="hidden"||s.visibility==="collapse")return null;
    const left=r.left+px(s.borderLeftWidth)+px(s.paddingLeft),top=r.top+px(s.borderTopWidth)+px(s.paddingTop);
    const right=r.right-px(s.borderRightWidth)-px(s.paddingRight),bottom=r.bottom-px(s.borderBottomWidth)-px(s.paddingBottom);
    const lw=win.innerWidth,lh=win.innerHeight,v=win.visualViewport;
    const vw=v?.width??lw,vh=v?.height??lh,vl=v?.offsetLeft??0,vt=v?.offsetTop??0;
    const safeArea=readSafeArea();
    const rect=measureAvailableRect({left,top,right,bottom},{left:vl,top:vt,right:vl+vw,bottom:vt+vh},{left:safeArea.left,top:safeArea.top,right:lw-safeArea.right,bottom:lh-safeArea.bottom},getHostRect?.());
    if(!rect)return null;
    return {rect,safeArea,pointer:queries.coarse?.matches?"coarse":queries.fine?.matches?"fine":"none",hover:!!queries.hover?.matches,anyFine:!!queries.anyFine?.matches,anyCoarse:!!queries.anyCoarse?.matches,fullscreen:!!doc.fullscreenElement};
  }
  function refresh(){
    if(disposed)return snapshot;
    try{
      const next=makeViewportSnapshot(snapshot,measure());
      if(next!==snapshot){const previous=snapshot;snapshot=next;for(const fn of [...listeners]){if(disposed)break;try{fn(next,previous)}catch(error){report(error);}}}
    }catch(error){report(error);}
    return snapshot;
  }
  function schedule(){
    if(disposed||pending!==null)return;
    pending=win.requestAnimationFrame(()=>{pending=null;refresh();});
  }
  const ro=typeof win.ResizeObserver==="function"?new win.ResizeObserver(schedule):null;
  ro?.observe(root);
  if(ro)cleanups.push(()=>ro.disconnect());
  listen(win,"resize",schedule);
  listen(win,"orientationchange",schedule);
  listen(win,"scroll",schedule,{capture:true,passive:true});
  listen(win.visualViewport,"resize",schedule);
  listen(win.visualViewport,"scroll",schedule);
  listen(doc,"fullscreenchange",schedule);
  listen(doc,"visibilitychange",schedule);
  refresh();
  return Object.freeze({
    getSnapshot:()=>snapshot,
    subscribe(fn){if(typeof fn!=="function")throw new TypeError("subscriber must be a function");if(disposed)return ()=>{};listeners.add(fn);return ()=>listeners.delete(fn);},
    refresh:schedule,
    dispose(){if(disposed)return;disposed=true;if(pending!==null)win.cancelAnimationFrame(pending);pending=null;for(const cleanup of cleanups.splice(0)){try{cleanup()}catch(error){report(error)}}listeners.clear();probe?.remove();probe=null;}
  });
}
