import {cardId,cardRotation,safeCardArt} from './card-engine.js';
export {safeCardArt as safeTileArt};
export const TILE_KIT_VERSION=1;
const modes=['flat','standing','stacked'];
export function tileGeometry({width=28,height=38,depth=18}={}){
 if(![width,height,depth].every(n=>Number.isFinite(n)&&n>0&&n<=1000))throw new TypeError('invalid tile geometry');
 return Object.freeze({width,height,depth,aspect:width/height});
}
export function tileDefinition(raw){
 if(!raw||typeof raw!=='object')throw new TypeError('invalid tile definition');
 const label=typeof raw.label==='string'&&raw.label.trim()?raw.label.slice(0,80):'패';
 return Object.freeze({id:cardId(raw.id),label,glyph:typeof raw.glyph==='string'?raw.glyph.slice(0,32):label,art:raw.art==null?null:cardId(raw.art)});
}
export function tileView(raw){
 if(!raw||!['front','back'].includes(raw.face))throw new TypeError('invalid tile face');
 const common=['id','face','pose','rotation','selectable','selected'];
 const allowed=raw.face==='front'?[...common,'definitionId']:common;
 if(Object.keys(raw).some(k=>!allowed.includes(k)))throw new TypeError('unexpected or private tile field');
 const pose=raw.pose??'flat';if(!modes.includes(pose))throw new TypeError('invalid tile pose');
 const out={id:cardId(raw.id),face:raw.face,pose,rotation:cardRotation(raw.rotation),selectable:raw.face==='front'&&raw.selectable===true,selected:raw.face==='front'&&raw.selected===true};
 if(raw.face==='front')out.definitionId=cardId(raw.definitionId);
 return Object.freeze(out);
}
export function tileZones(raw,definitions){
 if(!Array.isArray(raw)||raw.length>32)throw new TypeError('invalid zones');
 const ids=new Set(),zoneIds=new Set();let count=0;
 return Object.freeze(raw.map(z=>{
  if(!z||!Array.isArray(z.tiles))throw new TypeError('invalid zone');
  const id=cardId(z.id);if(zoneIds.has(id))throw new TypeError('duplicate zone');zoneIds.add(id);
  const tiles=z.tiles.map(t=>{const v=tileView(t);if(ids.has(v.id)||++count>256)throw new TypeError('duplicate or excess tile');ids.add(v.id);if(v.face==='front'&&!definitions.has(v.definitionId))throw new TypeError('unknown tile');return v;});
  return Object.freeze({id,tiles:Object.freeze(tiles)});
 }));
}
