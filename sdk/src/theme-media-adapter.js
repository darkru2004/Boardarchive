// THEME ENGINE V2 stage 5. Explicit opt-in media adapter; no production imports.
import {profileFor} from '../core/theme-engine.js';
import {artKey} from './art.js';
import {avatar} from './ui.js';
import {createThemeImagePool} from './theme-adapter.js';
import {createDicePresenter} from './dice-presenter.js';
import {materials,trays} from './dice.js';

const own=(o,k)=>Object.hasOwn(o,k);
const dataImage=v=>typeof v==='string'&&v.length<=16*1024*1024&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
const localImage=v=>typeof v==='string'&&/^(?:sdk\/assets|games\/[a-zA-Z0-9_-]+\/assets)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:webp|png|jpe?g)$/.test(v);
const safeGroup=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(v);
const noOp=mode=>({mode,ready:Promise.resolve(mode),dispose(){}});
const modeFor=(design,component)=>profileFor(design,component)?'v2':design?.mode==='legacy'?'legacy':'off';

// Only presentation material and tray are projected. All authoritative fields stay intact.
export function resolveDicePresentation(design,{surface='felt',material,explicitSurface=false}={}){
 const p=profileFor(design,'dice');
 if(!p)return {mode:modeFor(design,'dice'),surface,material:null};
 return {mode:'v2',surface:own(trays,surface)&&explicitSurface===true?surface:p.dice.tray,
  material:own(materials,material)?material:p.dice.material};
}
export function themeDiceSpecs(specs,choice,{preserveMaterial=false}={}){
 if(choice.mode!=='v2'||!own(materials,choice.material)||preserveMaterial)return specs;
 return specs.map(spec=>({...spec,material:choice.material}));
}
export function createThemeDicePresenter(design,{factory=createDicePresenter,material,explicitSurface=false,preserveMaterial=false,...options}={}){
 const choice=resolveDicePresentation(design,{surface:options.surface,material,explicitSurface});
 const presenter=factory({...options,surface:choice.surface});
 return {choice,attach(fallback,specs,rollOptions){return presenter.attach(fallback,themeDiceSpecs(specs,choice,{preserveMaterial}),rollOptions)},
  destroy(){presenter.destroy()},get active(){return presenter.active}};
}

// Existing portrait generator retains character identity, initial, player color and size.
// For a same-origin iframe call inside that document; no global document mutation.
export function createThemePortrait(app,characterId,size,who,factory=avatar){
 return factory(app,characterId,size,who);
}

function styleJournal(node){
 const changes=new Map();
 return {set(key,value){
  if(!changes.has(key))changes.set(key,{value:node.style.getPropertyValue(key),priority:node.style.getPropertyPriority(key)});
  node.style.setProperty(key,value);const old=changes.get(key);
  old.owned=node.style.getPropertyValue(key);old.ownedPriority=node.style.getPropertyPriority(key);
 },restore(){for(const [key,old] of changes){
  if(node.style.getPropertyValue(key)!==old.owned||node.style.getPropertyPriority(key)!==old.ownedPriority)continue;
  if(old.value)node.style.setProperty(key,old.value,old.priority);else node.style.removeProperty(key);
 }changes.clear()}};
}
function roleJournal(node,allowed){
 if(!node)return null;
 const initial=node.getAttribute('data-ui-role');
 if(initial!==null&&!allowed.includes(initial))throw Error('Host role conflict');
 let owned=initial;
 return {set(value){if(!allowed.includes(value))throw Error('Invalid character role');node.setAttribute('data-ui-role',value);owned=value},
  restore(){if(node.getAttribute('data-ui-role')!==owned)return;if(initial===null)node.removeAttribute('data-ui-role');else node.setAttribute('data-ui-role',initial)}};
}

// Callers own the background layer, frame/bubble geometry, scope and CSS.
export function createThemeMediaAdapter({design,app={},presentationAdapter,pool=createThemeImagePool(),
 assetUrl=p=>new URL('../../'+p,import.meta.url).href,
 computed=node=>node.ownerDocument?.defaultView?.getComputedStyle(node)}={}){
 if(presentationAdapter&&presentationAdapter.design!==design)throw Error('Design mismatch');
 const backgrounds=new Map(),characters=new Map(),claimed=new Set();let dead=false;
 function attachBackground(node,{group='bg',slot=1,existingArt=null,preserveExisting=true,finish=null}={}){
  const p=profileFor(design,'background');
  if(dead||!p)return noOp(dead?'disposed':modeFor(design,'background'));
  if(!node?.style)throw Error('Explicit background layer required');
  if(backgrounds.has(node))throw Error('Background already attached');
  const existing=computed(node)?.backgroundImage||node.style.getPropertyValue('background-image');
  // Already painted game art/gradients stay intact unless the caller opts in to replace a decorative layer.
  if(preserveExisting&&existing&&existing!=='none')return noOp('existing');
  const journal=styleJournal(node),originalBlend=computed(node)?.backgroundBlendMode||'normal';
  let disposed=false,lease=null;
  const state={mode:'procedural',ready:null,dispose(){if(disposed)return;disposed=true;lease?.release();lease=null;journal.restore();backgrounds.delete(node)}};
  backgrounds.set(node,state);
  journal.set('background-color',p.palette.bg);
  journal.set('background-image',finish?.themeId===p.id&&typeof finish.image==='string'?finish.image:'linear-gradient(145deg,'+p.palette.surface+','+p.palette.bg+')');
  if(finish?.themeId===p.id&&finish.blend)journal.set('background-blend-mode',finish.blend);
  const key=safeGroup(group)&&Number.isInteger(slot)&&slot>=1&&slot<=999?artKey(design.gameId,group,slot):null;
  const user=key?app.portraits?.get?.(key):null;
  const sources=[user,existingArt].filter((v,i,a)=>(dataImage(v)||localImage(v))&&a.indexOf(v)===i);
  state.ready=(async()=>{
   for(const source of sources){
    if(disposed||dead)return 'disposed';
    try{
     const builtin=localImage(source);
     // Only explicit caller-provided built-in paths are trusted; user storage must be data URLs.
     if(builtin&&source!==existingArt)continue;
     lease=pool.acquire(builtin?assetUrl(source):source,{builtin});
     const ok=await lease.ready;
     if(disposed||dead)return 'disposed';
     if(ok){journal.set('background-image','url("'+lease.url+'")');if(finish?.blend)journal.set('background-blend-mode',originalBlend);state.mode=source===user?'user-art':'existing-art';return state.mode}
    }catch{}
    lease?.release();lease=null;
   }
   return disposed||dead?'disposed':'procedural';
  })();
  return state;
 }
 function attachCharacter({frame=null,bubble=null,state='normal',thought=false}={}){
  if(dead)return {setState(){},setThought(){},dispose(){}};
  const frameOn=!!profileFor(design,'avatar')&&!!frame,bubbleOn=!!profileFor(design,'bubble')&&!!bubble;
  if(!frameOn&&!bubbleOn)return {setState(){},setThought(){},dispose(){}};
  if(!presentationAdapter)throw Error('Stage 4 presentation adapter required');
  const nodes=[...(frameOn?[frame]:[]),...(bubbleOn?[bubble]:[])];
  if(new Set(nodes).size!==nodes.length||nodes.some(n=>claimed.has(n)))throw Error('Character host already attached');
  const states={normal:'avatar-frame',active:'avatar-active',inactive:'avatar-inactive'};
  if(!own(states,state))throw Error('Invalid avatar state');
  const f=frameOn?roleJournal(frame,Object.values(states)):null;
  const b=bubbleOn?roleJournal(bubble,['bubble-speech','bubble-thought']):null;
  let disposed=false;
  const handle={setState(next){if(disposed||!f)return;if(!own(states,next))throw Error('Invalid avatar state');f.set(states[next]);presentationAdapter.refresh()},
   setThought(next){if(disposed||!b)return;b.set(next?'bubble-thought':'bubble-speech');presentationAdapter.refresh()},
   dispose(){if(disposed)return;disposed=true;f?.restore();b?.restore();presentationAdapter.refresh();nodes.forEach(n=>claimed.delete(n));characters.delete(handle)}};
  nodes.forEach(n=>claimed.add(n));characters.set(handle,nodes);
  f?.set(states[state]);b?.set(thought?'bubble-thought':'bubble-speech');presentationAdapter.refresh();
  return handle;
 }
 return {attachBackground,attachCharacter,stats:()=>({backgrounds:backgrounds.size,characters:characters.size,...pool.stats()}),
  dispose(){if(dead)return;dead=true;for(const s of [...backgrounds.values()])s.dispose();for(const c of [...characters.keys()])c.dispose()}};
}
