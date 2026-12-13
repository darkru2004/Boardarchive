// Character framing V2: derived art only. Source data URLs and storage keys are never rewritten.
// All outputs share a 3:4 canvas. Face scale takes priority over soft eye placement; game owners choose slot size only.
export const FRAME_WIDTH=288,FRAME_HEIGHT=384,EYE_X=.5,EYE_Y=.34;
export const MAX_VERTICAL_NUDGE=.11;
const moods=['neutral','happy','thinking','surprised','defeated'];
// Migration of the old screenshot-based CSS estimates, NOT measured facial landmarks.
const legacy={rapi:[.94,.909],edel:[1,-.21],yuno:[1,.03],yukiteru:[1,.36],scarlet:[.96,.127],frieren:[1,-.42],fern:[1,.21],stark:[1,.12],levi:[1,.21],eren:[1,.33],mikasa:[1.15,.413],erwin:[1.24,.392],shinchan:[1.08,.836],chiikawa:[1,.60],hachiware:[1,.75],usagi:[.96,1.019],yunseo:[1.04,.46],hitori:[1.10,.636],ryo:[1.08,.615],kita:[1.10,.566]};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const key=(id,mood)=>id+':'+mood;
const SETTINGS='ba:character-framing:v1';
let overrides={};
try{const v=JSON.parse(globalThis.localStorage?.getItem(SETTINGS)||'{}');if(v&&typeof v==='object'&&!Array.isArray(v))overrides=v;}catch{}
const cache=new Map();
export function alphaBounds(data,w,h){
  let l=w,r=-1,t=h,b=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>=32){if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;}
  return r<l?{left:0,top:0,right:w,bottom:h}:{left:l,top:t,right:r+1,bottom:b+1};
}
export function estimateFrame(id,w,h,bounds){
  const old=legacy[id],ratio=h/w;
  const y=old?(.34+(ratio*old[0]-1)*old[1])/(ratio*old[0]):(bounds.top+(bounds.bottom-bounds.top)*.30)/h;
  return {x:(bounds.left+bounds.right)/(2*w),y:clamp(y,(bounds.top+1)/h,(bounds.bottom-1)/h),zoom:old?.[0]??1};
}
export function validCalibration(v){return !!v&&Number.isFinite(v.x)&&v.x>=0&&v.x<=1&&Number.isFinite(v.y)&&v.y>=0&&v.y<=1&&Number.isFinite(v.zoom)&&v.zoom>=.55&&v.zoom<=1.65;}
export function calibration(id,mood){const v=overrides[key(id,mood)];return validCalibration(v)?{...v}:null;}
export function setCalibration(id,mood,value){
  if(!/^[a-z0-9-]+$/.test(id)||!moods.includes(mood)||value!==null&&!validCalibration(value))return false;
  if(value===null)delete overrides[key(id,mood)];else overrides[key(id,mood)]={x:value.x,y:value.y,zoom:value.zoom};
  try{globalThis.localStorage?.setItem(SETTINGS,JSON.stringify(overrides));}catch{}
  for(const k of cache.keys())if(k.startsWith(id+':'))cache.delete(k);
  return true;
}
export function frameGeometry(w,h,b,anchor){
  const ex=clamp(anchor.x*w,0,w),ey=clamp(anchor.y*h,0,h);
  // Size first: never shrink for hats, long ears, hair, accessories or wide shoulders.
  // Use a bounded downward nudge to preserve more headroom and reduce short-bust gaps.
  // Eye placement is secondary; edge cropping is allowed, original art is untouched.
  const scale=FRAME_WIDTH/w*anchor.zoom;
  const x=FRAME_WIDTH*EYE_X-ex*scale,baseY=FRAME_HEIGHT*EYE_Y-ey*scale;
  const nudge=Math.min(FRAME_HEIGHT*MAX_VERTICAL_NUDGE,Math.max(0,4-(baseY+b.top*scale),FRAME_HEIGHT-(baseY+b.bottom*scale)));
  return {scale,x,y:baseY+nudge};
}
export function inspectFrame(image,id,mood){
  const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const c=cv.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0);
  const b=alphaBounds(c.getImageData(0,0,w,h).data,w,h);
  return {w,h,b,anchor:calibration(id,mood)||estimateFrame(id,w,h,b)};
}
export function drawFrame(image,info,anchor=info.anchor,canvas=document.createElement('canvas')){
  canvas.width=FRAME_WIDTH;canvas.height=FRAME_HEIGHT;
  const c=canvas.getContext('2d'),g=frameGeometry(info.w,info.h,info.b,anchor);c.imageSmoothingQuality='high';
  c.drawImage(image,g.x,g.y,info.w*g.scale,info.h*g.scale);return canvas;
}
export function loadFrameImage(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src;});}
// V3 personal art is already framed once at asset preparation. Preserve it exactly;
// stale per-character legacy calibration applies only to older art.
export function isNormalizedStanding(src){
  if(typeof src!=='string'||!src.startsWith('data:image/webp;base64,'))return false;
  try{return atob(src.slice(-344)).includes('BA-STANDING-NORMALIZED-V3');}catch{return false;}
}
export function framedSource(id,mood,src){if(isNormalizedStanding(src))return src;const hit=cache.get(key(id,mood));return hit?.source===src&&hit?.url?hit.url:src;}
export function frameReady(id,mood,src){const hit=cache.get(key(id,mood));return hit?.source===src&&!!hit?.url;}
export function prepareFrame(id,mood,src){
  if(isNormalizedStanding(src))return Promise.resolve(src);
  if(typeof document==='undefined'||typeof Image==='undefined'||typeof src!=='string'||!src.startsWith('data:image/'))return Promise.resolve(src);
  const k=key(id,mood),old=cache.get(k);if(old?.source===src)return old.promise;
  const entry={source:src,url:null,promise:null};cache.set(k,entry);
  entry.promise=loadFrameImage(src).then(im=>{
    const info=inspectFrame(im,id,mood),canvas=drawFrame(im,info);
    const url=canvas.toDataURL('image/webp',.9);entry.url=url;return url;
  }).catch(()=>src);
  return entry.promise;
}
export async function prepareCharacterFrames(portraits,ids){
  // Only selected game participants are prepared before mounting, not the entire library at startup.
  for(const id of new Set(ids.filter(Boolean)))await Promise.all(moods.map(m=>prepareFrame(id,m,portraits.get('standing:'+id+':'+m))));
}

 // Portable calibration files contain only explicit overrides, never image or game data.
export const CALIBRATION_FORMAT='boardarchive-character-framing';
export const REVIEW_FORMAT='boardarchive-character-review';
export function exportCalibrations(ids){
  const entries=[];
  for(const id of new Set(ids))for(const mood of moods){const v=calibration(id,mood);if(v)entries.push({id,mood,...v});}
  return {format:CALIBRATION_FORMAT,version:1,entries};
}
export function parseCalibrationFile(data,ids){
  if(!data||data.format!==CALIBRATION_FORMAT||data.version!==1||!Array.isArray(data.entries))throw Error('캐릭터 보정값 전용 JSON이 아니에요.');
  const allowed=new Set(ids),seen=new Set(),entries=[];
  if(data.entries.length>allowed.size*moods.length)throw Error('보정값 개수가 너무 많아요.');
  for(const v of data.entries){
    if(!v||typeof v.id!=='string'||!allowed.has(v.id)||!moods.includes(v.mood)||!validCalibration(v))throw Error('알 수 없는 캐릭터·표정 또는 잘못된 보정값이 있어요.');
    const k=key(v.id,v.mood);if(seen.has(k))throw Error('중복 보정값이 있어요: '+k);seen.add(k);
    entries.push({id:v.id,mood:v.mood,x:v.x,y:v.y,zoom:v.zoom});
  }
  return entries;
}
export function importCalibrations(data,ids,storage=globalThis.localStorage){
  const entries=parseCalibrationFile(data,ids);
  const next={...overrides};
  for(const v of entries)next[key(v.id,v.mood)]={x:v.x,y:v.y,zoom:v.zoom};
  if(!storage)throw Error('이 기기에 보정값을 저장할 수 없어요.');
  // Validate everything and persist once before changing live state.
  storage.setItem(SETTINGS,JSON.stringify(next));
  overrides=next;
  for(const v of entries)cache.delete(key(v.id,v.mood));
  return {count:entries.length,characters:new Set(entries.map(v=>v.id)).size};
}
export function buildCharacterReview(characters,portraits){
  const rows=[],missing=[];
  let images=0,encodedChars=0;
  for(const c of characters){
    if(!c||typeof c.id!=='string'||!/^[a-z0-9-]+$/.test(c.id))continue;
    const art={},frames={};
    for(const mood of moods){
      const src=portraits.get('standing:'+c.id+':'+mood);
      if(typeof src==='string'&&/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(src)){art[mood]=src;images++;encodedChars+=src.length;}
      else missing.push({id:c.id,mood});
      const v=calibration(c.id,mood);if(v)frames[mood]=v;
    }
    rows.push({id:c.id,name:String(c.name||c.id),images:art,calibration:frames});
  }
  return {format:REVIEW_FORMAT,version:1,frame:{width:FRAME_WIDTH,height:FRAME_HEIGHT,eyeX:EYE_X,eyeY:EYE_Y},moods:[...moods],counts:{characters:rows.length,images,expected:rows.length*moods.length,missing:missing.length,encodedChars},missing,characters:rows};
}
