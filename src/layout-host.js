// Production bridge. Local presentation only; original game modules stay untouched.
import {canUseManagedLayout,getLayoutPolicy} from './layout-policy.js';
import {attachLayoutPilot} from './layout-game-adapters.js';
export const APPROVED_LAYOUT_IDS=Object.freeze(['patchwork','flash-point','azul','uno','ticket-to-ride','splendor','project-l','six-nimmt','kingdomino','maquis','mint-delivery']);
export function attachArchiveLayout({entry,host,menuMount,network=false,onError=console.warn}={}){
 if(network||entry?.retired||!host||!menuMount||!canUseManagedLayout(entry?.id,APPROVED_LAYOUT_IDS))return null;
 const doc=host.ownerDocument,win=doc.defaultView,id=entry.id,policy=getLayoutPolicy(id);
 // Native game UI is always the starting point. Ignore legacy enable flags.
 let dead=false,adapter=null,storage,enabled=false;
 try{storage=win.localStorage}catch{}
 const controls=doc.createElement('div');controls.setAttribute('data-ba-layout-controls','');
 const button=doc.createElement('button');button.type='button';button.className='btn small';controls.append(button);
 const mount=doc.createElement('div');controls.append(mount);menuMount.append(controls);
 function reflect(){button.textContent=enabled?'원래 화면 복귀':'실험 배치 (선택)';button.setAttribute('aria-pressed',String(enabled));button.title='이번 플레이에서만 실험 배치 전환 · 기본은 게임 고유 UI';}
 function stop(){adapter?.dispose();adapter=null;host.removeAttribute('data-ba-layout-host');}
 function fail(error){try{onError('Layout fallback',error)}catch{};if(dead)return;enabled=false;stop();reflect();}
 function start(){if(dead||!enabled||adapter)return;try{host.setAttribute('data-ba-layout-host','');adapter=attachLayoutPilot({host,menuMount:mount,id,storage,onError:fail});}catch(e){fail(e)}}
 function toggle(){if(dead)return;enabled=!enabled;if(enabled)start();else stop();reflect()}
 button.addEventListener('click',toggle);reflect();
 return Object.freeze({policy,getSnapshot:()=>adapter?.getSnapshot()??null,refresh:()=>adapter?.refresh(),dispose(){if(dead)return;dead=true;button.removeEventListener('click',toggle);stop();controls.remove();}});
}
