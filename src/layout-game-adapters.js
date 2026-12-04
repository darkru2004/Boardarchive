// Stage09: opt-in adapters around exact original game snapshots. No game-rule mutation.
import {createLayout} from './layout-engine.js';
import {makeViewportSnapshot} from '../core/layout-geometry.js';
import {createLayoutMenu,createLayoutPreferences} from './layout-panels.js';

export const PILOTS=Object.freeze({
 'ticket-to-ride':{name:'티켓 투 라이드',preset:'board',root:'.g-ticket-to-ride .layout',zones:{
  status:['#status',{required:true,minHeight:34}],opponents:['#players',{required:true,minHeight:48}],board:['.mapwrap',{required:true,minWidth:240,minHeight:240,scroll:'none'}],hand:['.desk',{required:true,minWidth:190,minHeight:165}],objectives:['.sidebar',{required:true,minWidth:155,minHeight:100}]
 },profile:{main:['board'],top:['status'],bottom:[],growSide:'hand',mainRatio:.62}},
 splendor:{name:'스플렌더',preset:'market',root:'.g-splendor',zones:{
  status:['.sp-top',{required:true,minHeight:36}],opponents:['.sp-l',{required:true,minWidth:140,minHeight:125}],market:['.sp-c',{required:true,minWidth:240,minHeight:290}],inventory:['.sp-r',{required:true,minWidth:180,minHeight:140}]
 },profile:{main:['market'],top:['status'],bottom:[],growSide:'inventory',mainRatio:.62}},
 'project-l':{name:'프로젝트 L',preset:'workbench',root:'.g-project-l main',zones:{
  market:['.pl-marketpanel',{required:true,minWidth:220,minHeight:240}],board:['.pl-workpanel',{required:true,minWidth:220,minHeight:260}]
 },profile:{main:['board'],top:[],bottom:[],growSide:'market',mainRatio:.53}},
 'six-nimmt':{name:'젝스님트',preset:'hand',root:'.g-six-nimmt',zones:{
  status:['.sn-header',{required:true,minHeight:36}],opponents:['.sn-seats',{required:true,minHeight:65,minWidth:140}],board:['.sn-board',{required:true,minWidth:220,minHeight:180}],hand:['.sn-hand',{required:true,minWidth:170,minHeight:100}],actions:['.sn-actions',{required:true,minHeight:44}],dialogue:['.sn-status',{required:true,minHeight:40}],deck:['.sn-reveal',{required:true,minHeight:50}],log:['.sn-log',{collapsible:true,minHeight:60,priority:5}]
 },profile:{primary:'board',main:['board','deck'],top:['status'],bottom:[],growSide:'hand',mainRatio:.58}},
 kingdomino:{name:'킹도미노',preset:'workbench',root:'.g-kd .kd-game',zones:{
  status:['.kd-top',{required:true,minHeight:40}],opponents:['.kd-opps',{required:true,minWidth:145,minHeight:90}],market:['.kd-draft',{required:true,minWidth:180,minHeight:150}],board:['.kd-mine',{required:true,minWidth:210,minHeight:235}],actions:['.kd-dock',{required:true,minHeight:85}],log:['.kd-logbox',{collapsible:true,minHeight:65,priority:5}],'x-kingdomino-rules':['.kd-fold:not(.kd-logbox)',{collapsible:true,minHeight:44,priority:1}]
 },profile:{main:['board'],top:['status'],bottom:[],growSide:'market',mainRatio:.55}},
 maquis:{name:'마키',preset:'board',root:null,nativeShell:true,zones:{board:['.g-maquis',{required:true,minHeight:180,scroll:'none'}]},profile:{main:['board'],top:[],bottom:[]}},
 'mint-delivery':{name:'민트 딜리버리',preset:'board',root:null,nativeShell:true,zones:{board:['section:has(> iframe)',{required:true,minHeight:180,scroll:'none'}]},profile:{main:['board'],top:[],bottom:[]}},

 patchwork:{name:'패치워크',preset:'workbench',root:'.g-patchwork',zones:{
  status:['.pw-status',{required:true,minHeight:44,label:'상태'}],
  board:['.pw-me',{required:true,minWidth:220,minHeight:300,label:'내 보드'}],
  market:['.pw-market',{required:true,minWidth:200,minHeight:255,label:'시장·행동'}],
  opponents:['.pw-other',{required:true,minWidth:145,minHeight:145,label:'상대 보드'}],
  log:['.pw-log',{collapsible:true,minHeight:88,priority:5,label:'게임 기록'}]
 },profile:{main:['board'],top:['status'],bottom:[],growSide:'market',mainRatio:.54}},
 'flash-point':{name:'플래시 포인트',preset:'board',root:'.fp-grid',zones:{
  board:['.fp-center',{required:true,minWidth:250,minHeight:265,label:'구조 지도'}],
  actions:['.fp-right',{required:true,minWidth:195,minHeight:200,label:'행동'}],
  opponents:['.fp-left',{required:true,minWidth:145,minHeight:115,label:'대원·무전'}]
 },profile:{main:['board'],top:[],bottom:[],growSide:'actions',mainRatio:.62}},
 azul:{name:'아줄',preset:'market',root:'.az-table',zones:{
  board:['.az-me',{required:true,minWidth:210,minHeight:260,label:'내 작업판'}],
  market:['.az-market',{required:true,minWidth:180,minHeight:180,label:'타일 공장'}],
  opponents:['.az-opps',{required:true,minWidth:150,minHeight:120,label:'상대 작업판'}]
 },profile:{main:['market'],top:[],bottom:[],growSide:'board',mainRatio:.45}},
 uno:{name:'우노',preset:'hand',root:'.g-uno',zones:{
  status:['.un-top',{required:true,minHeight:44,label:'상태'}],
  opponents:['.un-opps',{required:true,minWidth:120,minHeight:76,scroll:'none',label:'상대'}],
  board:['.un-table',{required:true,minWidth:185,minHeight:180,scroll:'none',label:'카드 더미'}],
  hand:['.un-handbox',{required:true,minWidth:180,minHeight:174,scroll:'none',label:'내 손패'}]
 },profile:{primary:'board',main:['board'],top:['status','opponents'],bottom:['hand'],growSide:'hand',mainRatio:.62}}
});
export function pilotProfile(id,mode){
 const p=PILOTS[id];if(!p)throw Error('unknown pilot');
 if(id==='uno'&&mode==='compact-landscape')return {...p.profile,top:['status'],bottom:[],main:['board'],order:['status','opponents','board','hand'],growSide:'hand',mainRatio:.49};
 return p.profile;
}
export function pilotZones(id){
 const p=PILOTS[id];if(!p)throw Error('unknown pilot');
 return Object.fromEntries(Object.entries(p.zones).map(([key,[,spec]])=>[key,{...spec}]));
}
export function findPilotRoot(host,id){
 const p=PILOTS[id],root=p&&(p.nativeShell?host:host.querySelector(p.root));if(!root||root.hidden||root.getClientRects().length===0)return null;
 const nodes=Object.fromEntries(Object.entries(p.zones).map(([key,[selector]])=>[key,root.querySelector(selector)]));
 if(Object.values(nodes).some(n=>!n||n.parentElement!==root))return null;
 return {root,nodes};
}
export function attachLayoutPilot({host,menuMount,id,storage,onError=()=>{},onUpdate=()=>{}}){
 const p=PILOTS[id];if(!p||!host?.ownerDocument||!menuMount)throw new TypeError('invalid pilot');
 const doc=host.ownerDocument,win=doc.defaultView;
 let dead=false,frame=null,active=null,last=null,menu=null,off=null,snapshot=null,profileMode=null;
 const listeners=new Set(),pointers=new Set();
 const prefs=createLayoutPreferences({storage,gameId:id,scope:'archive',onError});
 const report=e=>{try{onError(e)}catch{}};
 const viewport={getSnapshot:()=>snapshot,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)},refresh:schedule};
 function read(root){
  const r=root.getBoundingClientRect(),style=win.getComputedStyle(root),px=v=>Math.max(0,parseFloat(v)||0);
  const vv=win.visualViewport,h=vv?.height??win.innerHeight;
  const header=Math.max(0,host.getBoundingClientRect().top+win.scrollY);
  const rootOffset=Math.max(0,r.top-host.getBoundingClientRect().top);
  const width=Math.floor(root.clientWidth-px(style.paddingLeft)-px(style.paddingRight));
  if(width<=0)return null;
  const height=Math.max(180,Math.floor(h-header-rootOffset-px(style.paddingTop)-px(style.paddingBottom)-12));
  const pointer=win.matchMedia?.('(pointer: coarse)').matches?'coarse':win.matchMedia?.('(pointer: fine)').matches?'fine':'none';
  return makeViewportSnapshot(snapshot,{rect:{left:0,top:0,right:width,bottom:height,width,height},pointer,fullscreen:!!doc.fullscreenElement});
 }
 function clear(){menu?.dispose();off?.();active?.dispose();menu=null;off=null;active=null;last?.root.removeAttribute('data-ba-layout-grid');last=null;profileMode=null;}
 function sync(){
  if(dead||pointers.size||!host.isConnected)return;
  const found=findPilotRoot(host,id);
  if(!found){if(last)clear();return;}
  // Apply the pilot's scoped padding first so geometry is measured against the actual style.
  const isNewRoot=last?.root!==found.root;
  if(isNewRoot)found.root.setAttribute('data-ba-layout-grid',id);
  const v=read(found.root);if(!v){if(isNewRoot)found.root.removeAttribute('data-ba-layout-grid');return;}
  const old=snapshot;snapshot=v;
  const mode=id==='uno'&&v.mode==='compact-landscape'?'short':'normal';
  if(!last||last.root!==found.root||Object.keys(found.nodes).some(k=>found.nodes[k]!==last.nodes[k])||profileMode!==mode){
   clear();last=found;profileMode=mode;
   found.root.setAttribute('data-ba-layout-grid',id);
   active=createLayout({root:found.root,viewport,preset:p.preset,profile:pilotProfile(id,v.mode),gameId:id,zones:pilotZones(id),preferences:prefs.get(),onPreferenceChange:(_,delta)=>prefs.setGame(delta),onError:report});
   for(const [key,node] of Object.entries(found.nodes))active.registerZone(key,node);
   off=active.subscribe(e=>{if(e.type==='after-layout'){onUpdate(e.current);if(id==='maquis'&&(!e.previous||e.previous.viewport.width!==e.current.viewport.width||e.previous.viewport.height!==e.current.viewport.height))win.dispatchEvent(new Event('resize'));}});
   menu=createLayoutMenu({layout:active,mount:menuMount,fullscreenTarget:doc.documentElement,onError:report});
  }else if(old!==v){for(const f of [...listeners])f(v,old);}
 }
 function schedule(){if(dead||frame!==null)return;frame=win.requestAnimationFrame(()=>{frame=null;try{sync()}catch(e){report(e)}});}
 const observer=new win.MutationObserver(()=>{const next=findPilotRoot(host,id);if(!last||!next||next.root!==last.root||Object.keys(next.nodes).some(k=>next.nodes[k]!==last.nodes[k]))schedule();});observer.observe(host,{childList:true,subtree:true});
 const resize=new win.ResizeObserver(schedule);resize.observe(host);
 const down=e=>{if(e.isPrimary!==false||e.pointerType==='touch')pointers.add(e.pointerId)},up=e=>{pointers.delete(e.pointerId);schedule()},blur=()=>{pointers.clear();schedule()};
 host.addEventListener('pointerdown',down,true);win.addEventListener('pointerup',up,true);win.addEventListener('pointercancel',up,true);win.addEventListener('blur',blur);
 win.addEventListener('resize',schedule);win.visualViewport?.addEventListener('resize',schedule);doc.addEventListener('fullscreenchange',schedule);
 schedule();
 return Object.freeze({getSnapshot:()=>active?.getSnapshot()??null,refresh:schedule,dispose(){if(dead)return;dead=true;if(frame!==null)win.cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();host.removeEventListener('pointerdown',down,true);win.removeEventListener('pointerup',up,true);win.removeEventListener('pointercancel',up,true);win.removeEventListener('blur',blur);win.removeEventListener('resize',schedule);win.visualViewport?.removeEventListener('resize',schedule);doc.removeEventListener('fullscreenchange',schedule);clear();listeners.clear();pointers.clear();}});
}
