// THEME MASTER V4 — decision contract. No DOM, storage writes, layout or game logic.
// V3's tested projection is the compatibility reader, not another runtime host.
import {projectPreferences,normalizePrefs,defaultPrefs,setPreference,setEnabled,resolveThemeContext} from './theme-v3-engine.js';
import {VERSION as V3,DOMAINS,PROFILES,RECOMMENDED} from './theme-v3-spec.js';
export const VERSION=4;
export const PREF_KEY='themeMasterV4Prefs';
export {DOMAINS,PROFILES,RECOMMENDED};
const own=(o,k)=>o!=null&&Object.hasOwn(o,k);
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o)}return o};
const toV4=p=>({...p,schemaVersion:VERSION});
const toV3=p=>plain(p)&&own(p,'schemaVersion')&&p.schemaVersion===VERSION?normalizePrefs({...p,schemaVersion:V3}):null;
export const defaultMasterPrefs=()=>toV4(defaultPrefs());
export function normalizeMasterPrefs(raw){const p=toV3(raw);return p?toV4(p):null}
// A present malformed V4 record is never silently replaced by old AUTO.
export function readMasterPreferences({v4,...legacy}={}){
 if(v4!==undefined){
  const p=normalizeMasterPrefs(v4);
  return freeze(p?{status:'ready',source:'v4',prefs:p,review:[]}:{status:'blocked',source:'invalid-v4',prefs:null,review:['V4 settings require review']});
 }
 const old=projectPreferences(legacy);
 return freeze({...old,prefs:old.prefs?toV4(old.prefs):null});
}
// V4 typography is part of the effective UI theme; old font records stay readable by legacy.
export function masterFontPrefs(raw={}){
 return Object.fromEntries(Object.keys(PROFILES).filter(id=>plain(raw?.['_theme:'+id])).map(id=>['_theme:'+id,{...raw['_theme:'+id]}]));
}
const SANS='system-ui,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
const SERIF='"Noto Serif KR","Nanum Myeongjo","Batang","AppleMyungjo",Georgia,serif';
const MASTER_TYPE=freeze({
 classic:{body:SERIF,display:SERIF,weight:700},
 casino:{body:SANS,display:'Georgia,'+SERIF,weight:800},
 retro:{body:SANS,display:'"Courier New",'+SANS,weight:700},
 casual:{body:'"Arial Rounded MT Bold","Trebuchet MS",'+SANS,display:'"Arial Rounded MT Bold","Trebuchet MS",'+SANS,weight:800},
 mystery:{body:SERIF,display:'"Nanum Myeongjo",'+SERIF,weight:700},
 modern:{body:'Arial,'+SANS,display:'Arial,'+SANS,weight:700},
 industrial:{body:SANS,display:'"Consolas","Courier New",'+SANS,weight:700},
 fantasy:{body:SERIF,display:'"Cormorant Garamond",'+SERIF,weight:700},
 nature:{body:SANS,display:'"Trebuchet MS",Georgia,'+SANS,weight:700},
 vintage:{body:SERIF,display:'"Nanum Myeongjo","Cormorant Garamond",'+SERIF,weight:700}
});
export function masterTypography(id){return own(MASTER_TYPE,id)?MASTER_TYPE[id]:null}
// Explicit edits only. Existing component pins are retained until individually cleared.
export function chooseMasterTheme(raw,{scope='all',value}={}){
 const p=toV3(raw);if(!p)throw Error('valid V4 settings required');
 return toV4(setPreference(p,{scope,value}));
}
export function enableMaster(raw,enabled){
 const p=toV3(raw);if(!p)throw Error('valid V4 settings required');
 return toV4(setEnabled(p,enabled));
}
export function clearCompatibilityPin(raw,{scope='all',domain}={}){
 const p=toV3(raw);if(!p||!DOMAINS.includes(domain))throw Error('valid V4 settings and domain required');
 return toV4(setPreference(p,{scope,domain,value:'inherit'}));
}
export function resolveMaster({settings={},...inputs}={}){
 const projection=readMasterPreferences(settings);
 // Invalid records stay delegated, rather than accidentally enabling a legacy AUTO.
 const p0=projection.prefs?toV3(projection.prefs):null;
 const initial=resolveThemeContext({...inputs,settings:{v3:p0}});
 const ui=initial.components.ui;
 let context=initial;
 if(p0&&ui.owner==='v3'){
  const effective=setPreference(p0,{scope:initial.gameId,domain:'font',value:ui.themeId});
  context=resolveThemeContext({...inputs,fontPrefs:masterFontPrefs(inputs.fontPrefs),settings:{v3:effective}});
 }
 const typography=ui.owner==='v3'?masterTypography(ui.themeId):null;
 const font=context.font&&typography?{...context.font,body:{...context.font.body,fallback:typography.body},display:{...context.font.display,fallback:typography.display}}:context.font;
 const components=Object.fromEntries(DOMAINS.map(d=>{
  const c=context.components[d];
  return [d,{...c,owner:c.owner==='v3'?'v4':'legacy'}];
 }));
 const p=projection.prefs,id=context.gameId;
 const requested=p?(own(p.games,id)?p.games[id]:p.default):null;
 const primary=p?.enabled&&requested!=='off'?(requested==='auto'?context.recommended:requested):null;
 const active=DOMAINS.some(d=>components[d].owner==='v4');
 const themeId=active?primary:null;
 return freeze({schemaVersion:VERSION,gameId:id,mode:active?'v4':'legacy',themeId,requested,
  recommended:context.recommended,settingsSource:projection.source,review:projection.review,
  components,font,numeric:context.numeric,typography,
  compatibilityPins:DOMAINS.filter(d=>d!=='font'&&components[d].scope?.endsWith('component')),
  // Deliberately do not expose V3 geometry: each game owns its layout.
  preserveGameArt:true,preserveLayout:true});
}
export function masterProfile(context,domain){
 const c=context?.components?.[domain];
 return DOMAINS.includes(domain)&&c?.owner==='v4'&&own(PROFILES,c.themeId)?PROFILES[c.themeId]:null;
}
// Static game numbers and components are never replaced by a common atlas.
export function numberArtPolicy({role,temporary=false,effect=false}={}){
 if(['card-face','card-cost','card-score','component-art','banknote','tile'].includes(role))return 'game-art';
 return role==='delta'&&temporary===true&&effect===true?'fx-atlas-eligible':'font';
}

// Shared existing Background Master textures. Theme-owned paint only; no geometry or game art.
const FINISH_TEXTURES=Object.freeze({
 wood:'repeating-linear-gradient(103deg,#ffffff06 0 1px,transparent 1px 8px)',
 felt:'repeating-linear-gradient(45deg,#ffffff05 0 1px,transparent 1px 4px)',
 print:'repeating-linear-gradient(0deg,#0000000a 0 1px,transparent 1px 4px)',
 matte:'radial-gradient(ellipse at 45% 30%,#ffffff08,transparent 75%)',
 leather:'radial-gradient(ellipse at 30% 20%,#ffffff07,transparent 65%)',
 flat:'linear-gradient(135deg,#ffffff04,transparent)',
 metal:'repeating-linear-gradient(0deg,#ffffff08 0 1px,transparent 1px 5px)',
 crystal:'linear-gradient(135deg,#ffffff09,transparent 60%)',
 linen:'repeating-linear-gradient(90deg,#ffffff05 0 1px,transparent 1px 5px)',
 paper:'radial-gradient(ellipse at center,#ffffff09,transparent 80%)'
});
// One source image can serve different roles and multiple themes. No new image generation.
export const MASTER_TEXTURES=freeze({
 classic:{table:'wood_walnut',ui:'wood_walnut'},
 casino:{table:'felt_green',ui:'felt_green'},
 retro:{table:'wood_mahogany',ui:'felt_burgundy'},
 casual:{table:'felt_navy',ui:'felt_navy'},
 mystery:{table:'leather_black',ui:'leather_black'},
 modern:{table:'linen_beige',ui:'linen_beige'},
 industrial:{table:'leather_black',ui:'leather_black'},
 fantasy:{table:'leather_brown',ui:'leather_brown'},
 nature:{table:'wood_oak',ui:'wood_oak'},
 vintage:{table:'parchment',ui:'parchment'}
});
const texturePath=id=>'sdk/assets/common/backgrounds/'+id+'.webp';
const textureUrl=id=>'url("'+new URL('../../'+texturePath(id),import.meta.url).href+'")';
const tint=(color,alpha)=>'linear-gradient('+color+alpha+','+color+alpha+')';
const layerBlend=mode=>'normal,normal,'+mode+',normal';
const SCALES=freeze({classic:620,casino:540,retro:580,casual:500,mystery:640,modern:480,industrial:600,fantasy:680,nature:700,vintage:560});
// Contrast guard: evaluate both extremes of an arbitrary texture, including the
// brightest/darkest possible highlight. Choose the least tint that preserves
// 4.5:1 for the unchanged role text. No image analysis or runtime sampling.
const rgb=hex=>hex.slice(1).match(/../g).map(n=>parseInt(n,16)/255);
const lum=rgb=>rgb.reduce((a,v,i)=>a+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
const ratio=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
const blendChannel=(b,s,mode)=>mode==='multiply'?b*s:mode==='soft-light'?(s<=.5?b-(1-2*s)*b*(1-b):b+(2*s-1)*((b<=.25?((16*b-12)*b+4)*b:Math.sqrt(b))-b)):b<=.5?2*b*s:1-2*(1-b)*(1-s);
function guardedTint(color,ink,mode,{floor=.18,shine=.10,shade=.13}={}){
 const base=rgb(color),text=lum(rgb(ink));
 for(let byte=Math.ceil(floor*255);byte<=255;byte++){
  const a=byte/255;
  const lo=base.map(b=>(a*b+(1-a)*blendChannel(b,0,mode))*(1-shade));
  const hi=base.map(b=>(a*b+(1-a)*blendChannel(b,1,mode))*(1-shine)+shine);
  const l=lum(lo),h=lum(hi),contrast=text>=l&&text<=h?1:Math.min(ratio(text,l),ratio(text,h));
  if(contrast>=4.5)return {alpha:byte.toString(16).padStart(2,'0'),contrast};
 }
 // Existing palette remains the fallback even for an unusually low-contrast theme.
 return {alpha:'ff',contrast:ratio(text,lum(base))};
}
// The last layer is a safe procedural fallback if the WebP cannot be decoded.
const textured=(id,color,alpha,light,fallback)=>[light==='none'?'linear-gradient(transparent,transparent)':light,tint(color,alpha),textureUrl(id),fallback].join(', ');
export function commonBackground(themeId){
 if(!own(PROFILES,themeId))return null;
 const p=PROFILES[themeId],material=p.background.material,id=MASTER_TEXTURES[themeId].table;
 const c=p.palette,guard=guardedTint(c.bg,c.text,'overlay',{floor:.18,shine:.04,shade:.04});
 return freeze({themeId,material,asset:texturePath(id),color:c.bg,blend:layerBlend('overlay'),image:textured(id,c.bg,guard.alpha,FINISH_TEXTURES[material],'linear-gradient('+c.bg+','+c.bg+')')});
}

// A single profile supplies every procedural role finish. Existing images remain preferred.
const BUTTON_FINISH=Object.freeze({
 classic:'linear-gradient(180deg,#ffffff18,transparent 48%,#00000015)',
 casino:'linear-gradient(180deg,#ffffff12,transparent 60%,#00000018)',
 retro:'linear-gradient(180deg,#ffffff13 0 50%,#0000000d 50% 100%)',
 casual:'linear-gradient(180deg,#ffffff18,transparent 65%)',
 mystery:'radial-gradient(ellipse at top,#ffffff12,transparent 70%)',
 modern:'none',
 industrial:'repeating-linear-gradient(0deg,#ffffff08 0 1px,transparent 1px 4px)',
 fantasy:'linear-gradient(135deg,#ffffff16,transparent 50%,#00000020)',
 nature:'repeating-linear-gradient(110deg,#ffffff07 0 1px,transparent 1px 6px)',
 vintage:'radial-gradient(ellipse at center,#ffffff10,transparent 80%)'
});
export function masterFinish(id){
 if(!own(PROFILES,id))return null;
 const p=PROFILES[id],f=p.finish,a=MASTER_TEXTURES[id].ui,c=p.palette;
 const guards={},paint=(role,color,ink,mode,light,limits)=>{
  const g=guardedTint(color,ink,mode,limits);guards[role]=g;
  return textured(a,color,g.alpha,light,'linear-gradient('+color+','+color+')');
 };
 const materialLight=FINISH_TEXTURES[f.surface],buttonLight=BUTTON_FINISH[id];
 const darkMode=id==='nature'||id==='vintage'?'multiply':id==='casual'?'soft-light':'overlay';
 const darkButtonLight=buttonLight.replace(/#ffffff[0-9a-f]{2}/gi,'#ffffff0a');
 // Wood/leather/felt retain their large-scale grain rather than being shrunk to noise.
 const shadow=f.edge==='double'?'inset 0 0 0 1px '+c.bg+', inset 0 0 0 2px '+c.edge+', inset 0 3px 1px #ffffff45, inset 0 -3px 2px #0007, inset 0 0 12px #0002, 0 1px 2px #0004':f.edge==='soft'?'inset 0 2px 1px #ffffff45, inset 0 -3px 2px #0005, 0 1px 2px #0003':'inset 0 1px #ffffff60, inset 0 -2px #0006, 0 1px 2px #0004';
 const quiet={floor:.18,shine:.04,shade:.04},bright={floor:.18,shine:.10,shade:.13};
 return freeze({themeId:id,material:f.surface,asset:texturePath(a),scale:SCALES[id]+'px',
  blend:layerBlend(darkMode),lightBlend:layerBlend('soft-light'),dangerBlend:layerBlend('multiply'),
  panel:paint('panel',c.surface,c.text,darkMode,materialLight,quiet),log:paint('log',c.bg,c.text,darkMode,materialLight,quiet),
  button:paint('button',c.surface,c.text,darkMode,darkButtonLight,{...quiet,shade:.13}),primary:paint('primary',c.accent,c.ink,'soft-light',buttonLight,bright),
  danger:paint('danger',c.danger,c.dangerText,'multiply',buttonLight,bright),bubble:paint('bubble',c.bubble,c.bubbleInk,'soft-light','linear-gradient(180deg,#ffffff12,transparent)',bright),
  guards,radius:f.radius+'px',shadow});
}

// P2: 35 versioned, hollow frame artworks; the material layer and semantic text stay V4-owned.
// No modification to permanent role IDs, user art records, game geometry or legacy RC1.
export const MASTER_FRAME_FAMILY=freeze({
 classic:'ornate',casino:'ornate',retro:'playful',casual:'playful',mystery:'ornate',
 modern:'minimal',industrial:'minimal',fantasy:'ornate',nature:'playful',vintage:'ornate'
});
const ornamentFamily=id=>id==='fantasy'?'fantasy':id==='nature'?'nature':id==='modern'||id==='industrial'?'industrial':'ornate';
const frameAsset=name=>'sdk/assets/ui/v4-p2/'+name+'.webp';
const frameURL=path=>'url("'+new URL('../../'+path,import.meta.url).href+'")';
const BUTTON_STATES=['normal','hover','pressed','selected','disabled'];
const PANEL_ROLES=new Set(['panel-standard','panel-player','panel-modal','panel-log','panel-table','decor-bar','bubble-speech','bubble-thought','counter-score','counter-resource','counter-health']);
export function masterFrameKit(id,role){
 if(!own(MASTER_FRAME_FAMILY,id)||typeof role!=='string')return null;
 const family=MASTER_FRAME_FAMILY[id],ornament=ornamentFamily(id);
 if(['button-normal','button-primary','button-secondary','button-danger'].includes(role)){
  const assets=Object.fromEntries(BUTTON_STATES.map(state=>[state,frameAsset('button-'+family+'-'+state)]));
  return freeze({kind:'button',family,assets,slice:family==='ornate'?'38 62 38 62':family==='playful'?'32 50 32 50':'30 45 30 45',width:family==='ornate'?'4px 5px':'3px 4px'});
 }
 if(PANEL_ROLES.has(role)){
  const small=role.startsWith('counter-')||role.startsWith('bubble-')||role==='decor-bar';
  return freeze({kind:'panel',family,assets:{normal:frameAsset('panel-'+family)},slice:family==='minimal'?'44':'72',width:small?'2px':'5px'});
 }
 if(['avatar-frame','avatar-active','avatar-inactive'].includes(role)){
  const state=role==='avatar-active'?'active':role==='avatar-inactive'?'inactive':'normal';
  return freeze({kind:'avatar',family,assets:{normal:frameAsset('avatar-'+family+'-'+state)}});
 }
 if(role==='decor-corner'||role==='decor-divider')return freeze({kind:role==='decor-corner'?'corner':'divider',family,assets:{normal:frameAsset((role==='decor-corner'?'corner-':'divider-')+ornament)}});
 return null;
}
export function masterFrameVars(kit,assetURL=frameURL){
 if(!kit)return {};
 const vars=Object.fromEntries(Object.entries(kit.assets).map(([state,path])=>['--tm-frame-'+state,assetURL(path)]));
 if(kit.slice)vars['--tm-frame-slice']=kit.slice;
 if(kit.width)vars['--tm-frame-width']=kit.width;
 return vars;
}

export function masterAssignmentRows(registry,trialIds=[]){
 return freeze(registry.map(g=>{
  const c=resolveMaster({gameId:g.id,registry});
  const reason=g.retired||g.test?'inactive':c.components.ui.reason;
  return {gameId:g.id,name:g.name,recommended:c.recommended,themeId:c.themeId,status:c.mode==='v4'?(trialIds.includes(g.id)?'trial':'pending'):'hold',reason:reason||null};
 }));
}
