/* Optional SVG mounting adapter. Caller owns viewBox, map camera and FX preferences. */
import {buildNetworkScene,networkSceneSVG} from '../core/network-renderer.js';
export function mountNetworkRenderer(svg,{onSelect=null,fx=null,theme=null}={}){
  if(!svg||svg.namespaceURI!=='http://www.w3.org/2000/svg'||typeof svg.appendChild!=='function')throw Error('INVALID_SVG');
  const root=svg.ownerDocument.createElementNS(svg.namespaceURI,'g');root.setAttribute('data-network-renderer','v1');svg.appendChild(root);
  let dead=false,last=null,lastMarkup=null;
  const dispatch=e=>{const hit=e.target?.closest?.('[data-route-hit]');if(!hit||!root.contains(hit)||typeof onSelect!=='function')return;if(e.type==='keydown'){if(e.key!=='Enter'&&e.key!==' ')return;e.preventDefault()}onSelect(hit.getAttribute('data-route-hit'),e)};
  root.addEventListener('click',dispatch);root.addEventListener('keydown',dispatch);
  function render(input={}){
    if(dead)throw Error('RENDERER_DESTROYED');
    const prefs=typeof fx==='function'?fx():fx,base=typeof theme==='function'?theme():theme;
    const speed=Number.isFinite(prefs?.speed)&&prefs.speed>0?Math.min(3,Math.max(.3,prefs.speed)):1;
    const scene=buildNetworkScene({...input,theme:input.theme??base??{},motion:input.motion!==false&&(prefs?prefs.motion!==false&&prefs.level!==0:input.motion===true),fxLevel:prefs?.level??input.fxLevel??2});
    const markup=networkSceneSVG(scene,{interactive:typeof onSelect==='function'});
    root.style.setProperty('--ba-network-flow-duration',`${1.25/speed}s`);
    if(markup!==lastMarkup){
      const focus=svg.ownerDocument.activeElement;const focused=root.contains(focus)?focus.getAttribute('data-route-hit'):null;
      root.innerHTML=markup;lastMarkup=markup;
      if(focused!==null)for(const hit of root.querySelectorAll('[data-route-hit]'))if(hit.getAttribute('data-route-hit')===focused){hit.focus?.({preventScroll:true});break}
    }
    last=scene;return scene;
  }
  function clear(){if(dead)return;root.innerHTML='';last=null;lastMarkup=null}
  function destroy(){if(dead)return;dead=true;root.removeEventListener('click',dispatch);root.removeEventListener('keydown',dispatch);root.remove();last=null;lastMarkup=null}
  return {render,clear,destroy,root,get scene(){return last}};
}
