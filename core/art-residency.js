// Game art uses a key-only cold marker until its owning game or editor needs it.
// Persisted values, keys, JSON import/export and image resolution stay unchanged.
import {isSafePortrait} from './backup.js';
export const COLD_ART=Symbol('installed game art, not resident');
export const isGameArt=key=>typeof key==='string'&&key.startsWith('art:');
const unoFamily=id=>['uno-expansion','uno-all-wild','uno-no-mercy','uno-spin','uno-golf'].includes(id);
const belongs=(key,id)=>id!==null&&(key.startsWith('art:'+id+':')||(unoFamily(id)&&/^art:uno:num-(?:[0-9]|plus|times):01$/.test(key)));
export function releaseGameArt(app,keep=null){
 app.artGeneration=(app.artGeneration||0)+1;
 for(const key of app.portraits.keys())if(isGameArt(key)&&!belongs(key,keep))app.portraits.set(key,COLD_ART);
 return app.artGeneration;
}
export async function loadPortraitIndex(app){
 const epoch=releaseGameArt(app);
 const keys=await app.storage.keys('portraits');
 const rows=await app.storage.getMany('portraits',keys.filter(k=>!isGameArt(k)));
 if(epoch!==app.artGeneration)return null;
 app.portraits.clear();
 for(const key of keys)if(isGameArt(key))app.portraits.set(key,COLD_ART);
 for(const {key,value} of rows)if(isSafePortrait(value?.dataUrl))app.portraits.set(key,value.dataUrl);
 return rows;
}
export async function loadGameArt(app,id){
 const epoch=releaseGameArt(app,id);
 const keys=[...app.portraits.keys()].filter(k=>isGameArt(k)&&belongs(k,id)&&app.portraits.get(k)===COLD_ART);
 const rows=await app.storage.getMany('portraits',keys);
 if(epoch!==app.artGeneration)return false;
 for(const {key,value} of rows){
  if(isSafePortrait(value?.dataUrl))app.portraits.set(key,value.dataUrl);
  else app.portraits.delete(key);
 }
 return true;
}
export function artResidency(app){
 let installed=0,resident=0,encodedChars=0;
 for(const [key,value] of app.portraits)if(isGameArt(key)){
  installed++;
  if(typeof value==='string'){resident++;encodedChars+=value.length;}
 }
 return {installed,resident,encodedChars};
}
