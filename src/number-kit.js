// Board Archive number kit v1. Presentation only; no game rules or state mutation.
import {numberMode} from '../core/presentation-options.js';
import {RECOMMENDED} from '../core/theme-spec.js';
export const THEMES=Object.freeze({"classic":{"font":"Georgia,serif","weight":700},"casino":{"font":"Georgia,serif","weight":800},"retro":{"font":"\"Courier New\",monospace","weight":700},"casual":{"font":"\"Arial Rounded MT Bold\",Arial,sans-serif","weight":800},"mystery":{"font":"Georgia,serif","weight":700},"modern":{"font":"Arial,sans-serif","weight":700},"industrial":{"font":"\"Courier New\",monospace","weight":700},"fantasy":{"font":"Georgia,serif","weight":700},"nature":{"font":"Georgia,serif","weight":700},"vintage":{"font":"Georgia,serif","weight":700}});
// Keep historical legacy-only defaults; V2/V3 explicitly resolve the selected theme.
export const GAME_THEMES=Object.freeze({...RECOMMENDED,agentdecker:'industrial','ticket-to-ride':'vintage'});
export const GLYPHS=Object.freeze(["0","1","2","3","4","5","6","7","8","9","+","−","×","÷","=","%",":","/",".",","]);
export const COLS=5,ROWS=4,CELL_W=160,CELL_H=240,MAX_CHARS=24;
export function themeFor(gameId,override){return Object.hasOwn(THEMES,override)?override:Object.hasOwn(GAME_THEMES,gameId)?GAME_THEMES[gameId]:'classic';}

export function atlasKey(theme){return 'number:'+theme+':atlas';}

export function formatNumber(value,{precision}={}){if(typeof value==='number'){if(!Number.isFinite(value))return '—';if(Number.isInteger(precision)&&precision>=0&&precision<=6)return value.toFixed(precision);return String(value);}if(typeof value==='bigint'||typeof value==='string')return String(value);return '—';}

export function glyphIndex(ch){return GLYPHS.indexOf(ch==='-'?'−':ch);}

export function glyphPosition(ch){const i=glyphIndex(ch);return i<0?null:{x:(i%COLS)*100/(COLS-1),y:Math.floor(i/COLS)*100/(ROWS-1)};}

export function canUseAtlas(text){return text.length>0&&text.length<=MAX_CHARS&&Array.from(text).every(c=>glyphIndex(c)>=0);}

export function validAtlasSize(w,h){return w===COLS*CELL_W&&h===ROWS*CELL_H;}

export function safeAtlas(url){return typeof url==='string'&&url.length<=2*1024*1024&&/^data:image\/(?:png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(url);}

// Diagnostics only: accept the same stored record shapes as both renderers.
export function storedAtlas(records,theme){
 const record=records?.get?.(atlasKey(theme));
 return typeof record==='string'?record:record?.dataUrl;
}
export async function inspectNumberAtlases(records,{ImageClass=globalThis.Image,timeout=3000}={}){
 const report=[];
 for(const theme of Object.keys(THEMES)){
  const source=storedAtlas(records,theme);
  if(source==null){report.push({theme,status:'missing'});continue;}
  if(!safeAtlas(source)){report.push({theme,status:'invalid'});continue;}
  const kit=createNumberKit({portraits:new Map([[atlasKey(theme),source]])},'atlas-check',{theme,ImageClass});
  let timer;try{
   const result=await Promise.race([kit.ready(),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),timeout)})]);
   report.push({theme,status:result===true?'ready':result===null?'timeout':'invalid'});
  }finally{clearTimeout(timer);kit.dispose();}
 }
 return report;
}

export function createNumberKit(app,gameId,{theme:override,ImageClass=globalThis.Image,document:doc=globalThis.document}={}){
 const theme=themeFor(gameId,override),def=THEMES[theme],key=atlasKey(theme),useAtlas=numberMode(app?.presentationPrefs,gameId)!=='text';
 let source=storedAtlas(app?.portraits,theme),status='idle',promise=null,disposed=false,probe=null,finish=null,atlasUrl=null,ownedUrl=false;
 const release=()=>{if(ownedUrl&&atlasUrl)globalThis.URL.revokeObjectURL(atlasUrl);atlasUrl=null;ownedUrl=false;};
 const states=new WeakMap(),pendingPaint=new WeakMap();
 function ready(){
   if(disposed)return Promise.resolve(false);
   if(promise)return promise;
   if(!useAtlas||!safeAtlas(source)||typeof ImageClass!=='function'){status='missing';return promise=Promise.resolve(false);}
   status='loading';
   atlasUrl=source;
   try{if(typeof globalThis.URL?.createObjectURL==='function'&&typeof globalThis.Blob==='function'&&typeof globalThis.atob==='function'){const split=source.indexOf(','),mime=source.slice(5,split).split(';')[0],bytes=Uint8Array.from(globalThis.atob(source.slice(split+1)),c=>c.charCodeAt(0));atlasUrl=globalThis.URL.createObjectURL(new globalThis.Blob([bytes],{type:mime}));ownedUrl=true;}}catch{atlasUrl=source;ownedUrl=false;}
   promise=new Promise(resolve=>{finish=resolve;});
   const settle=ok=>{if(!finish)return;const resolve=finish;finish=null;if(probe){probe.onload=null;probe.onerror=null;probe=null;}status=ok&&!disposed?'ready':'missing';if(status!=='ready')release();resolve(status==='ready');};
   try{probe=new ImageClass();probe.onload=()=>settle(validAtlasSize(probe.naturalWidth,probe.naturalHeight));probe.onerror=()=>settle(false);probe.src=atlasUrl;}catch{settle(false);}
   return promise;
 }
 function update(node,value,options={}){
   if(disposed)return node;
   const tier=['hero','standard','text'].includes(options.tier)?options.tier:'standard';
   const text=formatNumber(value,options);
   const color=typeof options.color==='string'?options.color:'';
   const fontSize=Number.isFinite(options.size)?Math.max(8,Math.min(160,options.size)):null;
   const major=['score-total','score-round','score-final','health','attack','defense','resource','delta'].includes(options.semanticRole);
   const minDigits=Number.isInteger(options.minDigits)?Math.max(0,Math.min(12,options.minDigits)):0;
   const wants=useAtlas&&tier!=='text'&&(major||(!options.semanticRole&&tier==='hero'))&&canUseAtlas(text)&&options.image!==false&&!color;
   // Refresh the latest value once decoding finishes, including static render() users.
   if(wants&&(status==='idle'||status==='loading')){
     const already=pendingPaint.has(node);pendingPaint.set(node,{value,options:{...options}});
     if(!already)ready().then(ok=>{const p=pendingPaint.get(node);pendingPaint.delete(node);if(ok&&!disposed&&p&&node.isConnected!==false)update(node,p.value,p.options)});
   }else pendingPaint.delete(node);
   const image=wants&&status==='ready';
   const signature=JSON.stringify([text,tier,color,fontSize,image,minDigits,options.semanticRole]);
   if(states.get(node)===signature)return node;
   states.set(node,signature);
   node.setAttribute('data-number-tier',tier);node.setAttribute('data-number-theme',theme);
   node.setAttribute('data-number-mode',image?'atlas':'text');
   if(options.semanticRole)node.setAttribute('data-number-role',options.semanticRole);else node.removeAttribute('data-number-role');
   node.style.display='inline-flex';node.style.alignItems='baseline';node.style.justifyContent=minDigits?'flex-end':'';node.style.minWidth=minDigits?(minDigits*2/3)+'em':'';node.style.verticalAlign='baseline';node.style.whiteSpace='nowrap';node.style.lineHeight='1';node.style.fontVariantNumeric='tabular-nums lining-nums';node.style.fontFamily=tier==='text'?'inherit':'var(--ufd,var(--fd,'+def.font+'))';node.style.fontWeight=tier==='text'?'inherit':String(def.weight);node.style.color=color||'inherit';node.style.fontSize=fontSize?fontSize+'px':'inherit';
   if(!image){node.style.removeProperty('--ba-number-atlas');node.removeAttribute('role');node.removeAttribute('aria-label');node.textContent=text;return node;}
   node.setAttribute('role','img');node.setAttribute('aria-label',text);
   node.style.setProperty('--ba-number-atlas','url("'+atlasUrl+'")');
   const parts=Array.from(text,c=>{const g=doc.createElement('span'),p=glyphPosition(c);g.setAttribute('aria-hidden','true');g.style.display='inline-block';g.style.flex='0 0 auto';g.style.width='0.6666667em';g.style.height='1em';g.style.backgroundImage='var(--ba-number-atlas)';g.style.backgroundSize='500% 400%';g.style.backgroundPosition=p.x+'% '+p.y+'%';g.style.backgroundRepeat='no-repeat';return g;});
   node.replaceChildren(...parts);return node;
 }
 function render(value,options={}){const node=doc.createElement('span');node.className='ba-number';return update(node,value,options);}
 function dispose(){disposed=true;status='disposed';source=null;release();if(probe){probe.onload=null;probe.onerror=null;probe=null;}if(finish){const resolve=finish;finish=null;resolve(false);}}
 return Object.freeze({theme,key,ready,render,update,dispose,get status(){return status;}});
}
