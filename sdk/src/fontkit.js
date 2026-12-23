// Automatic typography: game override > theme > global > built-in font stack.
import { getFont, loadPrefs, ALBUM_ID, isSafeFont, autoFontEnabled, fontCandidates, FONT_ALL } from '../core/fonts.js';
import { themeFor } from './number-kit.js';
const loaded=new Map();
let fontEpoch=0;
export function clearFontFaces(){fontEpoch++;for(const id of [...loaded.keys()])forgetFace(id);}
export function forgetFace(id){const e=loaded.get(id);loaded.delete(id);if(e?.face)globalThis.document?.fonts?.delete(e.face)}
export async function ensureFace(app,id){
 try{
  const epoch=fontEpoch,f=await getFont(app.storage,id);
  if(epoch!==fontEpoch)return null;
  if(!f||!isSafeFont(f.dataUrl)){forgetFace(id);return null}
  const prev=loaded.get(id);if(prev?.source===f.dataUrl)return await prev.promise;
  forgetFace(id);const entry={source:f.dataUrl,face:null,promise:null};loaded.set(id,entry);
  entry.promise=(async()=>{try{
   const face=new FontFace('baf-'+id,'url('+f.dataUrl+')');await face.load();
   if(loaded.get(id)!==entry)return null;
   document.fonts.add(face);entry.face=face;return 'baf-'+id;
  }catch(e){if(loaded.get(id)===entry)forgetFace(id);console.warn('폰트를 불러오지 못함',id,e);return null}})();
  return await entry.promise;
 }catch(e){console.warn('폰트를 읽지 못함',id,e);return null}
}
const SANS='system-ui,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
const SERIF='"Nanum Myeongjo","Noto Serif KR","Batang","AppleMyungjo",serif';
const ELEGANT='"Cormorant Garamond",Georgia,'+SERIF;
// LAMA number reference: reuse the original casual title stack, not a new font file.
export const LAMA_NUMBER_FONT='"Arial Rounded MT Bold","Trebuchet MS",'+SANS;
export const FONT_PROFILES=Object.freeze({
 classic:{label:'클래식',body:SANS,title:ELEGANT},
 casino:{label:'카지노',body:SANS,title:'Georgia,"Cormorant Garamond",'+SERIF},
 retro:{label:'레트로',body:SANS,title:'"Courier New",'+SANS},
 casual:{label:'캐주얼',body:SANS,title:LAMA_NUMBER_FONT},
 mystery:{label:'미스터리',body:SANS,title:'"Nanum Myeongjo",Georgia,'+SERIF},
 modern:{label:'모던',body:SANS,title:'Arial,'+SANS},
 industrial:{label:'산업',body:SANS,title:'"Consolas","Courier New",'+SANS},
 fantasy:{label:'판타지',body:SANS,title:ELEGANT},
 nature:{label:'자연·농장',body:SANS,title:'Georgia,"Nanum Myeongjo",'+SERIF},
 vintage:{label:'빈티지',body:SANS,title:'"Nanum Myeongjo","Cormorant Garamond",'+SERIF}
});
export function fontThemeFor(gameId){return gameId==='ticket-to-ride'?'vintage':themeFor(gameId)}
export function fontScopeTheme(scope){if(scope===ALBUM_ID||scope===FONT_ALL)return null;if(scope.startsWith('_theme:')){const t=scope.slice(7);return Object.hasOwn(FONT_PROFILES,t)?t:null}return fontThemeFor(scope)}
export async function resolveFonts(app,gameId,prefs){
 const p=prefs??await loadPrefs(app.storage),theme=fontScopeTheme(gameId),profile=theme&&FONT_PROFILES[theme];
 const automatic=gameId!==ALBUM_ID&&autoFontEnabled(p)&&profile;
 const slots=await Promise.all(['body','title'].map(async slot=>{
  for(const id of fontCandidates(p,gameId,theme,slot)){const face=await ensureFace(app,id);if(face)return {css:"'"+face+"',"+SANS,custom:true}}
  return {css:automatic?profile[slot]:null,custom:false};
 }));
 return {theme,body:slots[0],title:slots[1]};
}
export async function applyFonts(app,gameId,el,prefs){
 const r=await resolveFonts(app,gameId,prefs);
 // Reuse LAMA's actual title selection (including a locally installed custom font).
 if(gameId==='lobo-77'||gameId==='ono-99'){
  const lama=await resolveFonts(app,'lama',prefs);
  el.style.setProperty('--ba-lama-number-font',lama.title.css||LAMA_NUMBER_FONT);
 }else el.style.removeProperty('--ba-lama-number-font');
 const set=(names,css)=>{for(const n of names){if(css)el.style.setProperty(n,css);else el.style.removeProperty(n)}};
 set(['--fk','--ufk'],r.body.css);set(['--fd','--ufd'],r.title.css);
 if(gameId!==ALBUM_ID)el.style.fontFamily=r.body.css||'';
 return {body:r.body.custom,title:r.title.custom,theme:r.theme};
}
export const applyAlbumFonts=app=>applyFonts(app,ALBUM_ID,document.documentElement);
