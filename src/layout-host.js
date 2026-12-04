// Production bridge. Local presentation only; original game modules stay untouched.
import {canUseManagedLayout,getLayoutPolicy} from './layout-policy.js';
import {attachLayoutPilot} from './layout-game-adapters.js';
export const APPROVED_LAYOUT_IDS=Object.freeze(['patchwork','flash-point','azul','uno','ticket-to-ride','splendor','project-l','six-nimmt','kingdomino','maquis','mint-delivery']);
const key=id=>'layout:v1:enabled:'+id;
export function attachArchiveLayout({entry,host,menuMount,network=false,onError=console.warn}={}){
 if(network||entry?.retired||!host||!menuMount||!canUseManagedLayout(entry?.id,APPROVED_LAYOUT_IDS))return null;
 const doc=host.ownerDocument,win=doc.defaultView,id=entry.id,policy=getLayoutPolicy(id);
 let dead=false,adapter=null,storage,enabled=true;
 try{storage=win.localStorage;enabled=storage.getItem(key(id))!=='0'}catch{}
 const controls=doc.createElement('div');controls.setAttribute('data-ba-layout-controls','');
 const button=doc.createElement('button');button.type='button';button.className='btn small';controls.append(button);
 const mount=doc.createElement('div');controls.append(mount);menuMount.append(controls);
 function reflect(){button.textContent=enabled?'레이아웃: 공용':'레이아웃: 원래';button.setAttribute('aria-pressed',String(enabled));button.title='화면 배치 전환 · 게임 상태 유지';}
 function stop(){adapter?.dispose();adapter=null;host.removeAttribute('data-ba-layout-host');}
 function fail(error){try{onError('Layout fallback',error)}catch{};if(dead)return;enabled=false;stop();reflect();}
 function start(){if(dead||!enabled||adapter)return;try{host.setAttribute('data-ba-layout-host','');adapter=attachLayoutPilot({host,menuMount:mount,id,storage,onError:fail});}catch(e){fail(e)}}
 function toggle(){if(dead)return;enabled=!enabled;if(enabled)start();else stop();reflect();try{storage?.setItem(key(id),enabled?'1':'0')}catch{}}
 button.addEventListener('click',toggle);reflect();start();
 return Object.freeze({policy,getSnapshot:()=>adapter?.getSnapshot()??null,refresh:()=>adapter?.refresh(),dispose(){if(dead)return;dead=true;button.removeEventListener('click',toggle);stop();controls.remove();}});
}
