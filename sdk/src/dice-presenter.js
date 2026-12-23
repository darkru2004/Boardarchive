// Presentation only: no gameplay RNG, game-state writes, or network requests.
import {DiceCanvas,materials,trays} from './dice.js';
import {profileFor} from '../core/theme-engine.js';
import {masterProfile} from '../core/theme-master.js';
import {makeStatic,topFace} from '../core/dice.js';
import {makeDiceImpactV4} from './dice-fx.js';
export const QW_COLORS=['#f4eee0','#f4eee0','#c43e35','#f1c443','#348747','#3979b6'];
export function qwixxSpecs(values,locked=0){return (values||[]).flatMap((v,i)=>i<6&&Number.isInteger(v)&&v>=1&&v<=6&&!(i>=2&&(locked&(1<<(i-2))))?[{id:i,type:'d6',result:v,color:QW_COLORS[i],ink:i<2||i===3?'#25282d':'#ffffff',style:'pips',material:'resin'}]:[])}
export function flashSpecs(values){return (values||[]).flatMap((v,i)=>Number.isInteger(v)&&v>=1&&v<=(i===0?6:8)&&i<2?[{id:i,type:i===0?'d6':'d8',result:v,color:i===0?'#bb3830':'#30343b',ink:'#ffffff',style:'number',material:'resin'}]:[])}
export function presentationSeed(key){let h=2166136261;for(const c of String(key)){h=Math.imul(h^c.charCodeAt(0),16777619)}return h>>>0}
// Resolve one paint owner. Explicit game tray art/surface always wins.
export function resolveDiceFinish(ctx={}, {surface}={}){
 const theme=ctx.themeMaster?masterProfile(ctx.themeMaster,'dice'):profileFor(ctx.design,'dice');
 const valid=(table,value)=>typeof value==='string'&&Object.hasOwn(table,value);
 return {surface:valid(trays,surface)?surface:valid(trays,theme?.dice?.tray)?theme.dice.tray:'felt',material:valid(materials,theme?.dice?.material)?theme.dice.material:null};
}
export function applyDiceFinish(specs,finish){
 return finish.material?specs.map(s=>({...s,material:finish.material})):specs;
}
export function createDicePresenter({ctx={},fx=null,surface,height='clamp(155px,38vw,245px)',name='주사위',engine='legacy'}={}){
 const finish=resolveDiceFinish(ctx,{surface});surface=finish.surface;
 let canvas=null,wrap=null,summary=null,renderer=null,key=null,failed=false,closed=false,gen=0,currentFallback=null;
 const v4=engine==='v4';
 const impact=makeDiceImpactV4({fx,surface:()=>surface,material:()=>finish.material??'resin'});
 function fail(){failed=true;renderer?.dispose();wrap?.remove();if(currentFallback)currentFallback.style.display=''}
 function attach(fallback,specs,{key:nextKey,animate=false,heldIds=[],label='',onSettled=()=>{},allowLegacyFallback=false,notifyStatic=false}={}){
  if(closed||failed||!fallback?.parentNode)return false;if(currentFallback&&currentFallback!==fallback)currentFallback.style.display='';currentFallback=fallback;
  specs=applyDiceFinish(specs,finish);
  if(!specs.length){gen++;renderer?.cancel();key=null;wrap?.remove();fallback.style.display='';return false}
  try{
   if(!renderer){canvas=document.createElement('canvas');canvas.style.cssText='display:block;width:100%;height:'+height+';max-width:100%;pointer-events:none';canvas.setAttribute('aria-hidden','true');wrap=document.createElement('div');wrap.className='ba-dice-presenter';wrap.style.cssText='width:100%;min-width:0;box-sizing:border-box;text-align:center';summary=document.createElement('div');summary.style.cssText='font-size:12px;line-height:1.4;font-weight:700;overflow-wrap:anywhere;padding:2px 3px';summary.setAttribute('aria-live','polite');wrap.append(canvas,summary);renderer=new DiceCanvas(canvas,{surface,diceSpeed:ctx.diceSpeed,visualProfile:v4?'v4':'legacy',...(v4?{maxDpr:1.25}:{})})}
   if(wrap.parentNode!==fallback.parentNode||wrap.nextSibling!==fallback)fallback.parentNode.insertBefore(wrap,fallback);const description=label||name+' '+specs.map(s=>s.result).join(' · ');if(summary.textContent!==description){summary.textContent=description;wrap.setAttribute('aria-label',description)}
   if(nextKey!==key){key=nextKey;const id=++gen;renderer.cancel();const canAnimate=animate&&!ctx.fast&&fx?.on!==false;const old=renderer.world?.dice||[],held=heldIds.map(id=>old.find(d=>d.id===id)).filter(Boolean);const validHeld=held.every(d=>specs.some(s=>s.id===d.id&&d.labels[d.target]===s.result))&&held.length===heldIds.length;
    const retained=validHeld?held:[];
    const restore=()=>{if(closed||id!==gen)return;try{renderer.show(specs,{held:retained})}catch{fail()}};
    if(canAnimate)renderer.roll(specs,{engine:v4?'v4':'legacy',...(v4?{duration:1.55}:{}),seed:presentationSeed(nextKey),held:retained,onImpact:impact,allowLegacyFallback}).then(out=>{if(out.status!=='settled')restore()}).catch(restore).finally(()=>{if(!closed&&id===gen)onSettled()});
    else {renderer.show(specs,{held:retained});if(notifyStatic)Promise.resolve().then(()=>{if(!closed&&id===gen)onSettled()});}
   }else if(!renderer.active)renderer.draw();
   fallback.style.display='none';return true;
  }catch(e){fail();return false}
 }
 return {attach,cancel(){gen++;key=null;renderer?.cancel();},destroy(){closed=true;gen++;renderer?.dispose();wrap?.remove();if(currentFallback)currentFallback.style.display=''},get active(){return !!renderer?.active}};
}
const safe=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function shade(c,f){return /^#[0-9a-f]{6}$/i.test(c)?'#'+[1,3,5].map(i=>Math.round(Math.min(255,parseInt(c.slice(i,i+2),16)*f)).toString(16).padStart(2,'0')).join(''):'#596652'}
// A static SVG board piece, not a random roll. Score labels can exceed six or be negative.
export function boardDieSvg(value,color){const d=makeStatic({type:'d6',labels:[value,2,3,4,5,6],faceIndex:0,color,style:'number'});const lab=safe(d.labels[topFace(d)]),c=shade(color,1),light=shade(color,1.24),dark=shade(color,.63);
 return '<g pointer-events="none"><ellipse cx="35" cy="48" rx="16" ry="5" fill="#0005"/><path d="M19 26 L34 17 L51 25 L36 34Z" fill="'+light+'" stroke="#fff9" stroke-width=".8" stroke-linejoin="round"/><path d="M19 26 L36 34 L36 50 L19 42Z" fill="'+dark+'" stroke="#0006" stroke-width=".8" stroke-linejoin="round"/><path d="M36 34 L51 25 L51 41 L36 50Z" fill="'+c+'" stroke="#0006" stroke-width=".8" stroke-linejoin="round"/><rect x="22" y="22" width="26" height="22" rx="5" fill="'+c+'" stroke="#ffffffad" stroke-width="1"/><text x="35" y="38" text-anchor="middle" fill="#fff" stroke="#0005" stroke-width=".5" paint-order="stroke" font-size="'+(lab.length>2?12:16)+'" font-weight="800">'+lab+'</text></g>';
}
