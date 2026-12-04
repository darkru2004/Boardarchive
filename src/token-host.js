import {mountTokenEngine} from './token-engine.js';
import {TOKEN_ART_IDS,tokenArt} from './token-art.js';
import {resolveMedia} from '../core/theme-v3-engine.js';
export function v3TokenMaterial(context){const c=context?resolveMedia(context,'token'):null;return c?.owner==='v3'?({wood:'wood',resin:'plastic',stone:'metal',metal:'metal',crystal:'plastic',ivory:'plastic'})[c.material]||null:null;}
export function createTokenHost({app,ctx,root,mountEngine=mountTokenEngine,preferences=()=>({})}){
 if(typeof mountEngine!=='function')throw Error('TOKEN_MOUNT');
 const mounted=new Set();let closed=false;
 const common=id=>tokenArt.resolve(app?.portraits,id);
 const resolve=id=>{try{const own=ctx.art?.(id)?.[0];if(tokenArt.valid(own))return own;}catch{}return common(id);};
 function mount(element,options={}){
  if(closed)throw Error('TOKEN_HOST_CLOSED');
  if(!element||(element!==root&&!root.contains(element)))throw Error('TOKEN_HOST_ROOT');
  const custom=options.resolveArt;
  const engine=mountEngine(element,{...options,...(ctx.themeV3?.context?{themeMaterial:v3TokenMaterial(ctx.themeV3.context)}:{}),resolveArt:(id,t)=>{try{const u=custom?.(id,t);if(u)return u;}catch{}return resolve(id);},adapters:{fx:ctx.fx,numbers:ctx.numberMotion,...options.adapters}});
  let gone=false;const handle=Object.freeze({...engine,setView(view,opts){if(!gone)try{engine.setPreferences(preferences())}catch{}return engine.setView(view,opts);},destroy(){if(gone)return;gone=true;mounted.delete(handle);engine.destroy();}});
  mounted.add(handle);try{engine.setPreferences(preferences());}catch{}return handle;
 }
 function dispose(){if(closed)return;closed=true;for(const h of [...mounted]){try{h.destroy();}catch{}}mounted.clear();}
 return Object.freeze({mount,dispose,resolveArt:resolve,commonArt:common,available:()=>TOKEN_ART_IDS.filter(id=>common(id)).length,stats:()=>({instances:mounted.size,closed})});
}
