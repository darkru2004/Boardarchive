// Personal local package launcher. No game images/audio in public source.
import { attachBridge } from "./ek-bridge.js";
const EXPECTED_HASH="7e8eeca2516c324fb39221ff60325158a84d6cf9f9dbc52fa4c5e7fa1b4d4caf";
// <head> 뒤에 보안 정책·역할을 끼워 넣는다. <head lang="ko"> 처럼 속성이 있어도, <head>가 아예 없어도 동작해야 한다.
function injectHead(html,extra){
 const m=/<head(\s[^>]*)?>/i.exec(html);
 if(m)return html.slice(0,m.index+m[0].length)+extra+html.slice(m.index+m[0].length);
 const h=/<html(\s[^>]*)?>/i.exec(html);
 if(h)return html.slice(0,h.index+h[0].length)+"<head>"+extra+"</head>"+html.slice(h.index+h[0].length);
 return "<!doctype html><head>"+extra+"</head>"+html;
}
// 연결 보강 패치(src/ek-patch.js): 게임 파일은 그대로 두고 실행할 때 iframe 끝에 덧붙인다. 못 불러오면 패치 없이(예전 긴 코드 방식으로) 그대로 실행한다.
let patchText=null;
async function loadPatch(){
 if(patchText!==null)return patchText;
 try{const r=await fetch(new URL("./ek-patch.js",import.meta.url));if(!r.ok)throw 0;const t=await r.text();patchText=t.includes("</script")?"":t;}catch{patchText="";}
 return patchText;
}
function injectTail(html,extra){
 const i=html.toLowerCase().lastIndexOf("</body>");
 return i<0?html+extra:html.slice(0,i)+extra+html.slice(i);
}
const DBS=new Map();   // 홈을 다시 그릴 때마다 DB 연결이 새로 열리지 않게 역할별로 하나만 쓴다
const META={id:"exploding-kittens",name:"폭발 고양이",version:"0.8",players:{min:1,max:2},mode:"wifi",theme:{accent:"#f0b36a",table:"#5a2e24",table2:"#2e1612",glyph:"🐱"}};
let current=null;   // 지금 떠 있는 설치 패널(하나만)
// 게임 목록에 들어가는 정식 카드. 누르면 패널(가져오기·실행)이 holder에 열린다.
function ekCard(h,no,onOpen){
 return h("button",{class:"pol gcard","data-id":META.id,"aria-label":"폭발 고양이 플레이",onclick:onOpen},
  h("div",{class:"no"},String(no).padStart(2,"0")),
  h("div",{class:"st"},"PACKAGE",h("span",{class:"tag test"},"Wi-Fi")),
  h("div",{class:"pic",style:`background:radial-gradient(80% 70% at 40% 35%,${META.theme.table},${META.theme.table2})`},h("span",{class:"big cover",style:`color:${META.theme.accent}`},META.theme.glyph)),
  h("div",{class:"ttl"},META.name),
  h("div",{class:"meta"},"1~2인 · Wi-Fi 대전"));
}
function openEkPanel(holder,role="host"){
 if(current){current.destroy();current=null;}
 holder.replaceChildren();
 current=mountEkPackage(holder,role);
 holder.scrollIntoView?.({behavior:"smooth",block:"center"});
 return current;
}
function mountEkPackage(root,role){
 if(!root)return;
 const doc=root.ownerDocument,$=(tag,text)=>{const e=doc.createElement(tag);if(text!=null)e.textContent=text;return e;};
 const box=$("section");box.style.cssText="border:1px solid #b4a29380;border-radius:16px;padding:14px;margin:10px 0;background:#f5e9db;color:#392b28;display:grid;gap:10px;box-sizing:border-box";
 const title=$("strong","🐱 폭발 고양이 · v0.8");title.style.fontSize="18px";
 const note=$("p",role==="host"?"혼자 또는 리본과 Wi-Fi로 함께 플레이. 처음 한 번 게임 패키지 JSON을 가져오세요.":"아빠가 만든 Wi-Fi 방에 참가하거나 혼자 연습해. 처음 한 번 게임 패키지 JSON을 가져와.");
 note.style.cssText="font-size:13px;line-height:1.5;margin:0";
 const status=$("small","게임 패키지 확인 중…");status.setAttribute("role","status");
 const input=$("input");input.type="file";input.accept="application/json,.json";input.hidden=true;
 const buttons=$("div");buttons.style.cssText="display:flex;gap:8px;flex-wrap:wrap";
 function btn(t){const b=$("button",t);b.type="button";b.style.cssText="border:1px solid #b8a293;border-radius:10px;background:#fff7eb;color:#563d32;padding:10px 14px;font-weight:bold;min-height:44px;cursor:pointer";return b;}
 const load=btn("게임 패키지 가져오기"),play=btn(role==="host"?"게임 실행 · 방 만들기":"게임 실행 · 방 참가");
 play.style.background="#e9c597";play.disabled=true;buttons.append(load,play);box.append(title,note,status,input,buttons);root.append(box);
 let pack=null,overlay=null,disposed=false;
 const DB="ek-platform-package-v1-"+role,STORE="packages",KEY="ek08";
 function db(){if(!DBS.has(DB))DBS.set(DB,new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};req.onsuccess=()=>{req.result.onclose=()=>DBS.delete(DB);resolve(req.result)};req.onerror=()=>{DBS.delete(DB);reject(req.error)};}));return DBS.get(DB);}
 async function stored(){const d=await db();return new Promise((resolve,reject)=>{const q=d.transaction(STORE,"readonly").objectStore(STORE).get(KEY);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});}
 async function save(p){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction(STORE,"readwrite");t.objectStore(STORE).put(p,KEY);t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);});}
 async function validate(p){
  if(p?.schema!=="boardarchive-ek-package-v1"||p.version!=="0.8"||p.gameId!=="exploding-kittens"||typeof p.html!=="string"||p.html.length>8000000)throw Error("폭발 고양이 v0.8 패키지가 아닙니다.");
  if(!globalThis.crypto?.subtle)throw Error("보안 연결(HTTPS)에서 게임을 가져오세요.");
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(p.html));const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  if(hex!==EXPECTED_HASH)throw Error("게임 패키지 내용이 다릅니다. 제공된 원본 JSON을 가져오세요.");
  return p;
 }
 const ready=(p,persistent=true)=>{pack=p;play.disabled=false;status.textContent=persistent?"v0.8 설치됨 · 이 기기에 저장 완료":"v0.8 준비됨 · 저장 실패로 이번 실행만 사용 가능";};
 load.onclick=()=>input.click();
 input.onchange=async()=>{const f=input.files?.[0];input.value="";if(!f)return;load.disabled=true;status.textContent="파일 확인 중…";try{if(f.size>8500000)throw Error("파일이 너무 큽니다.");const p=await validate(JSON.parse(await f.text()));let persisted=true;try{await save(p);}catch{persisted=false;}ready(p,persisted);}catch(e){status.textContent=String(e?.message||e);if(!pack)play.disabled=true;}finally{load.disabled=false;}};
 let detach=null;
 function close(){if(detach){detach();detach=null;}if(overlay){overlay.remove();overlay=null;}doc.body.style.overflow=oldOverflow;}
 let oldOverflow="";
 play.onclick=async()=>{if(!pack||overlay||doc.getElementById('ekOverlay'))return;play.disabled=true;const patch=await loadPatch();play.disabled=!pack;if(overlay||doc.getElementById('ekOverlay'))return;oldOverflow=doc.body.style.overflow;doc.body.style.overflow="hidden";
  overlay=$("div");overlay.id="ekOverlay";overlay.style.cssText="position:fixed;inset:0;z-index:2147483000;display:grid;grid-template-rows:auto minmax(0,1fr);background:#171b26;color:#fff4df;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
  const bar=$("div");bar.style.cssText="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 10px;background:#242937";const label=$("strong",role==="host"?"BOARDARCHIVE · 폭발 고양이":"RIBBON ATELIER · 폭발 고양이");label.style.fontSize="12px";
  const out=btn("게임 나가기");out.onclick=()=>{if(confirm("게임을 종료할까요? 연결 중인 방도 종료됩니다."))close();};bar.append(label,out);
  const frame=$("iframe");frame.title="폭발 고양이";frame.setAttribute("sandbox","allow-scripts");frame.setAttribute("allow","fullscreen; clipboard-write");frame.style.cssText="border:0;width:100%;height:100%;min-height:0;background:#171b26";
  // opaque origin isolates parent storage. The fixed digest limits imports to the supplied package.
  const policy="<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; connect-src data: blob:; font-src data:; object-src 'none'; base-uri 'none'; form-action 'none'\">";
  const tag="<scr"+"ipt>window.EK_PLATFORM_ROLE="+JSON.stringify(role)+";</scr"+"ipt>";
  frame.srcdoc=injectTail(injectHead(pack.html,policy+tag),patch?"<scr"+"ipt>"+patch+"</scr"+"ipt>":"");
  overlay.append(bar,frame);doc.body.append(overlay);detach=attachBridge(frame,doc);
 };
 stored().then(async p=>{if(disposed||pack)return;if(p){try{ready(await validate(p));}catch{status.textContent="저장된 패키지가 이전 버전입니다. 새 JSON을 가져오세요.";}}else status.textContent="아직 설치되지 않았습니다.";}).catch(()=>{if(!pack)status.textContent="게임 패키지를 가져오세요. 이 기기에서 저장이 제한될 수 있습니다.";});
 return {close,destroy(){disposed=true;if(overlay)close();box.remove();}};
}
export {mountEkPackage,ekCard,openEkPanel,META as EK_META};
