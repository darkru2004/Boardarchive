/* Board Interaction v0.5 — spatial map renderer (not the topology engine). */
import {BoardSpace} from '../core/board-space.js';
function segmentDistance(px,py,a,b){const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;const t=d?Math.max(0,Math.min(1,((px-a.x)*dx+(py-a.y)*dy)/d)):0;return Math.hypot(px-a.x-t*dx,py-a.y-t*dy);}
function hitCandidates(items,point,scale,radius=22){if(!(scale>0)||!Number.isFinite(scale))return [];const results=[];for(const item of items){if(item.disabled||item.hidden)continue;let distance=Infinity;if(item.points?.length>1){for(let i=1;i<item.points.length;i++)distance=Math.min(distance,segmentDistance(point.x,point.y,item.points[i-1],item.points[i]));}else if(Number.isFinite(item.x)&&Number.isFinite(item.y))distance=Math.hypot(point.x-item.x,point.y-item.y);const pixels=distance*scale;if(pixels<=radius)results.push({item,pixels});}results.sort((a,b)=>(b.item.priority??0)-(a.item.priority??0)||a.pixels-b.pixels);return results.map(r=>r.item);}
const NS='http://www.w3.org/2000/svg';
const sv=(tag,attrs={},parent)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));parent?.append(n);return n;};
const html=(tag,cls,parent,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;parent?.append(n);return n;};
const pathOf=pts=>pts.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');

function mountBoardMap(container, options){
 const {width,height,background,onSelect=()=>{},onCamera=()=>{},gestureEnabled=()=>true,compactRail=false}=options;
 const root=html('div','bm-root',container),stage=html('div','bm-stage',root);
 const svg=sv('svg',{class:'bm-main',tabindex:0,role:'region','aria-label':'철도 지도. 드래그, 핀치, 휠로 조작. 화살표, +, -, Home 지원.'},stage);
 const world=sv('g',{},svg);sv('rect',{width,height,fill:'#e4dcc0'},world);
 if(background){sv('image',{href:background,width,height,preserveAspectRatio:'none'},world);sv('rect',{width,height,fill:'#f7efda',opacity:compactRail?.08:.30},world);}
 else {const defs=sv('defs',{},world),pat=sv('pattern',{id:'bm-grid',width:40,height:40,patternUnits:'userSpaceOnUse'},defs);sv('path',{d:'M40 0H0V40',fill:'none',stroke:'#b6b498','stroke-opacity':.3,'stroke-width':.6},pat);sv('rect',{width,height,fill:'url(#bm-grid)'},world);}
 const routes=sv('g',{'pointer-events':'none'},world),cities=sv('g',{'pointer-events':'none'},world),labels=sv('g',{'pointer-events':'none'},svg);
 const mini=sv('svg',{class:'bm-mini',viewBox:`0 0 ${width} ${height}`,tabindex:0,role:'button','aria-label':'미니맵. 터치하여 위치 이동'},stage);
 sv('rect',{width,height,fill:'#e4dcc0'},mini);const miniData=sv('g',{'pointer-events':'none'},mini),miniView=sv('rect',{fill:'#fff','fill-opacity':.24,stroke:'#a63d24','stroke-width':'2','vector-effect':'non-scaling-stroke','pointer-events':'none'},mini);
 const choices=html('div','bm-choices',stage);choices.hidden=true;
 const camera=BoardSpace.createCamera({width,height,viewportWidth:Math.max(1,stage.clientWidth),viewportHeight:Math.max(1,stage.clientHeight),maxZoom:5,padding:compactRail?4:12});
 const ab=new AbortController();const listen=(t,n,f,opt={})=>t.addEventListener(n,f,{...opt,signal:ab.signal});
 let data=[],entries=[],filter='all',frame=0,anim=0,dead=false,chosen=null;
 const visible=d=>!d.hidden&&(d.kind!=='route'||(filter==='all'||filter==='available'&&d.eligible||filter==='mine'&&d.mine));
 function update(){frame=0;if(dead)return;const s=camera.snapshot(),k=s.scale;svg.setAttribute('viewBox',`0 0 ${s.viewportWidth} ${s.viewportHeight}`);world.setAttribute('transform',`translate(${s.viewportWidth/2-s.x*k} ${s.viewportHeight/2-s.y*k}) scale(${k})`);const placed=[];
  for(const e of entries){const d=e.d,show=visible(d);e.g.style.display=show?'':'none';e.mini.style.display=show?'':'none';
   if(d.kind==='route'){
    const detail=show&&d.slots?.length&&(compactRail||((s.level>=1||s.viewportWidth>=900)&&d.slots.some(q=>Math.min(q.sw,q.sh)*k>=3.1)));
    e.segs.style.display=detail?'':'none';e.line.style.display=detail?'none':'';e.base.setAttribute('stroke-width',compactRail?(detail?'0.65':'3'):(detail?'2.1':'7'));
    e.halo.setAttribute('opacity',d.selected||chosen===d.id?'1':compactRail&&d.eligible&&!d.built?'.32':'0');e.halo.setAttribute('stroke-width',compactRail?'6':detail?'10':'12');
    e.line.setAttribute('stroke-dasharray',d.built?'none':d.tunnel?'3 3':d.ferry?'8 3 2 3':'7 3');
    e.line.setAttribute('opacity',d.built?1:d.eligible?.98:.77);
    continue;
   }
   e.g.setAttribute('transform',`translate(${d.x} ${d.y}) scale(${1/k})`);
  }
  const nodes=entries.filter(e=>e.d.kind!=='route').sort((a,b)=>(Number(!!b.d.marked)-Number(!!a.d.marked))||(Number(b.d.id===chosen)-Number(a.d.id===chosen))||((b.d.degree||0)-(a.d.degree||0)));
  for(const e of nodes){const d=e.d,p=camera.worldToScreen(d.x,d.y);const txt=String(d.label||''),fs=compactRail?(d.marked?10:s.level===0?8:10):(s.level===0?11:12),w=Math.max(compactRail?10:24,Array.from(txt).reduce((n,c)=>n+(/[\x00-\x7F]/.test(c)?.58:1),0)*fs+(compactRail?3:8)),h=fs+(compactRail?2:5);
   let best=null;const candidates=compactRail?[[0,-10],[0,10],[w/2+5,0],[-w/2-5,0],[w/2+3,-8],[-w/2-3,-8]]:[[0,-16],[0,17],[w/2+9,0],[-w/2-9,0],[w/2+4,-14],[-w/2-4,-14]];
   if(visible(d)&&p.x>=0&&p.x<=s.viewportWidth&&p.y>=0&&p.y<=s.viewportHeight){for(const [dx,dy] of candidates){const b={x:p.x+dx-w/2,y:p.y+dy-h/2,w,h};if(b.x<2||b.y<2||b.x+b.w>s.viewportWidth-2||b.y+b.h>s.viewportHeight-2)continue;if(!placed.some(a=>b.x<a.x+a.w+2&&b.x+b.w+2>a.x&&b.y<a.y+a.h+2&&b.y+b.h+2>a.y)){best=b;break}}}
   e.label.style.display=best?'':'none';if(best){placed.push(best);e.label.setAttribute('transform',`translate(${best.x} ${best.y})`);e.labelBg.setAttribute('width',w);e.labelBg.setAttribute('height',h);e.labelText.setAttribute('x',w/2);e.labelText.setAttribute('y',h/2);e.labelText.setAttribute('font-size',fs);}}
  const v=camera.visible(),x=Math.max(0,v.x1),y=Math.max(0,v.y1);for(const [key,value] of Object.entries({x,y,width:Math.max(0,Math.min(width,v.x2)-x),height:Math.max(0,Math.min(height,v.y2)-y)}))miniView.setAttribute(key,value);
  mini.style.display=s.zoom>1.05?'':'none';onCamera(s);
 }
 function invalidate(){if(!frame&&!dead)frame=requestAnimationFrame(update)}
 function stop(){if(anim)cancelAnimationFrame(anim);anim=0;choices.hidden=true;}
 function focus(x,y,z=2.3,animate=true){stop();const a=camera.snapshot(),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;if(!animate||reduce){camera.focus(x,y,z);invalidate();return;}const t0=performance.now();function step(t){if(dead)return;let f=Math.min(1,(t-t0)/230),v=1-(1-f)**3;camera.focus(a.x+(x-a.x)*v,a.y+(y-a.y)*v,a.zoom+(z-a.zoom)*v);invalidate();anim=f<1?requestAnimationFrame(step):0;}anim=requestAnimationFrame(step);}
 function focusPoints(points){if(!points.length)return;const s=camera.snapshot(),xs=points.map(p=>p.x),ys=points.map(p=>p.y),x1=Math.min(...xs),x2=Math.max(...xs),y1=Math.min(...ys),y2=Math.max(...ys),base=s.scale/s.zoom;const fit=Math.min((s.viewportWidth-90)/Math.max(30,x2-x1),(s.viewportHeight-100)/Math.max(30,y2-y1))/base;focus((x1+x2)/2,(y1+y2)/2,Math.max(1,Math.min(3.8,fit)));}
 function setData(items){data=items;routes.replaceChildren();cities.replaceChildren();labels.replaceChildren();miniData.replaceChildren();entries=[];choices.hidden=true;if(!items.some(d=>d.id===chosen))chosen=null;
  for(const d of data){if(d.kind==='route'){const g=sv('g',{},routes),p=pathOf(d.points);const halo=sv('path',{d:p,fill:'none',stroke:'#ffdc67','stroke-linecap':'round','stroke-linejoin':'round','vector-effect':'non-scaling-stroke',opacity:0},g);const base=sv('path',{d:p,fill:'none',stroke:'#443c30','stroke-linecap':'round','stroke-linejoin':'round','vector-effect':'non-scaling-stroke'},g);const line=sv('path',{d:p,fill:'none',stroke:d.color,'stroke-width':d.built?5.2:4.8,'stroke-linecap':'round','stroke-linejoin':'round','vector-effect':'non-scaling-stroke'},g);const segs=sv('g',{},g);
    for(const [i,q] of (d.slots||[]).entries()){const {x,y,sw,sh,ang}=q,rot=`rotate(${ang*180/Math.PI} ${x} ${y})`;sv('rect',{x:x-sw/2,y:y-sh/2,width:sw,height:sh,rx:Math.min(1.8,sw/5),fill:d.color,stroke:'#30251d','stroke-width':Math.min(1.25,sw*.18),transform:rot},segs);if(d.piece)sv('image',{href:d.piece,x:x-sw*.46,y:y-sh*.43,width:sw*.92,height:sh*.86,preserveAspectRatio:'none',transform:rot},segs);else if(!d.built&&i<d.ferry){const sz=Math.min(sh*.85,sw*.7);if(d.loco)sv('image',{href:d.loco,x:x-sz/2,y:y-sz/2,width:sz,height:sz},segs);else {const t=sv('text',{x,y,'font-size':sz,'text-anchor':'middle','dominant-baseline':'central',fill:'#21190e'},segs);t.textContent='◆';}}else if(!d.built&&d.tunnel)sv('path',{d:`M${x-sw*.29} ${y+sh*.23}h${sw*.58}`,transform:rot,stroke:'#21190e','stroke-width':'1.4','stroke-dasharray':'2 1.5'},segs);}
    const m=sv('path',{d:p,stroke:d.color,fill:'none','stroke-width':'1.5','vector-effect':'non-scaling-stroke'},miniData);entries.push({d,g,halo,base,line,segs,mini:m});
   }else{const g=sv('g',{},cities);if(d.marked)sv('circle',{r:12,fill:'#ffd95a',stroke:'#80531c','stroke-width':1.5},g);sv('circle',{r:compactRail?(d.marked?5:3.3):d.marked?6.7:5.5,fill:d.color||'#fff7db',stroke:'#4c4537','stroke-width':1.4},g);if(d.stationImage)sv('image',{href:d.stationImage,x:-8,y:-8,width:16,height:16},g);else if(d.station){const t=sv('text',{'font-size':8,'text-anchor':'middle','dominant-baseline':'central',fill:'white'},g);t.textContent='역';}const label=sv('g',{},labels),labelBg=sv('rect',{rx:3,fill:d.marked?'#ffe194':'#fff4db','fill-opacity':compactRail?(d.marked?.92:0):.97,stroke:compactRail&&!d.marked?'none':d.marked?'#a56418':'#9e8d65','stroke-width':.7},label),labelText=sv('text',{'text-anchor':'middle','dominant-baseline':'central',fill:'#302a20','font-weight':750},label);if(compactRail){labelText.setAttribute('paint-order','stroke');labelText.setAttribute('stroke','#fff4db');labelText.setAttribute('stroke-width','1.8');labelText.setAttribute('stroke-linejoin','round');labelText.setAttribute('font-family','system-ui,sans-serif')}labelText.textContent=d.label;const m=sv('circle',{cx:d.x,cy:d.y,r:Math.max(width,height)/180,fill:d.marked?'#d08d22':'#5f6655'},miniData);entries.push({d,g,label,labelBg,labelText,mini:m});}}
  invalidate();}
 function choose(d){if(!d||!visible(d)||d.disabled)return;choices.hidden=true;chosen=d.id;invalidate();const p=d.kind==='route'?d.points[Math.floor(d.points.length/2)]:d;if(options.autoFocus!==false)focus(p.x,p.y,Math.max(camera.snapshot().zoom,2.3));onSelect(d.id,d);}
 function showChoices(c,accept=()=>true){
  if(!c.length)return false;if(c.length===1){if(!accept(c[0].id))return false;choose(c[0]);return true;}
  choices.replaceChildren();html('strong','',choices,'어느 대상을 선택할까?');for(const d of c){const b=html('button','bm-choice',choices);b.type='button';const chip=html('span','bm-swatch',b);chip.style.background=d.color||'#fff4db';html('span','',b,d.label);if(d.kind==='route')html('small','',b,d.built?'확보됨':d.eligible?'건설 가능':'건설 불가');b.onclick=()=>{const fresh=data.find(x=>x.id===d.id);if(fresh&&visible(fresh)&&!fresh.disabled&&accept(fresh.id))choose(fresh);else choices.hidden=true;};}const cancel=html('button','bm-choice',choices,'취소');cancel.type='button';cancel.onclick=()=>{choices.hidden=true};choices.hidden=false;return true;
 }
 function tap(p){const s=camera.snapshot(),wp=camera.screenToWorld(p.x,p.y),all=hitCandidates(data.filter(visible),wp,s.scale,22);if(!all.length){chosen=null;choices.hidden=true;invalidate();return;}
  const dist=d=>d.points?Math.min(...d.points.slice(1).map((b,i)=>segmentDistance(wp.x,wp.y,d.points[i],b)))*s.scale:Math.hypot(wp.x-d.x,wp.y-d.y)*s.scale;
  let ranked=all.map(d=>({d,dist:dist(d)})).sort((a,b)=>a.dist-b.dist);const close=ranked[0].dist;
  let c=ranked.filter(a=>a.dist<=Math.min(22,close+9)).map(a=>a.d);
  showChoices(c);}

 const gestures=BoardSpace.bindGestures(svg,camera,{enabled:gestureEnabled,onChange:invalidate,onTap:tap,onManual:stop});
 function zoomBy(f){stop();camera.zoomAt(camera.snapshot().zoom*f);invalidate();}function reset(){stop();chosen=null;camera.reset();invalidate();}
 listen(svg,'keydown',e=>{if(!gestureEnabled())return;const keys={ArrowLeft:[45,0],ArrowRight:[-45,0],ArrowUp:[0,45],ArrowDown:[0,-45]};if(keys[e.key]){stop();camera.pan(...keys[e.key]);invalidate();}else if(e.key==='+'||e.key==='=')zoomBy(1.3);else if(e.key==='-')zoomBy(1/1.3);else if(e.key==='Home')reset();else return;e.preventDefault();});
 listen(mini,'pointerdown',e=>{if(!gestureEnabled())return;stop();const m=mini.getScreenCTM();if(!m)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());camera.focus(p.x,p.y);invalidate();});listen(mini,'keydown',e=>{if(!gestureEnabled())return;if(e.key==='Enter'||e.key===' '){e.preventDefault();reset();}});
 const ro=new ResizeObserver(()=>{if(stage.clientWidth&&stage.clientHeight){camera.resize(stage.clientWidth,stage.clientHeight);invalidate();}});ro.observe(stage);
 setData(options.items||[]);
 return {root,setData,reset,focus,focusPoints,zoomBy,hitTest(p,ids){const r=svg.getBoundingClientRect(),matrix=svg.getScreenCTM();if(!matrix||p.x<r.left||p.x>r.right||p.y<r.top||p.y>r.bottom)return [];const local=new DOMPoint(p.x,p.y).matrixTransform(matrix.inverse()),s=camera.snapshot(),wp=camera.screenToWorld(local.x,local.y),allowed=ids?new Set(ids):null;return hitCandidates(data.filter(d=>visible(d)&&(!allowed||allowed.has(d.id))),wp,s.scale*Math.hypot(matrix.a,matrix.b),22);},chooseCandidates(ids,accept=()=>true){const allowed=new Set(ids);return showChoices(data.filter(d=>allowed.has(d.id)&&visible(d)&&!d.disabled&&accept(d.id)),accept);},select(id){choose(data.find(d=>d.id===id));},setFilter(v){filter=v;choices.hidden=true;invalidate();},getCamera:camera.snapshot,destroy(){dead=true;gestures.destroy();ab.abort();ro.disconnect();stop();if(frame)cancelAnimationFrame(frame);root.remove();}};
}
export {mountBoardMap,hitCandidates,segmentDistance};
