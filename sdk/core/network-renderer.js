/* NETWORK ENGINE v0.4: pure geometry and SVG scene; no game rules. */
export function projectNetworkRoute(adapter,route,{size=40,origin=[0,0],hexOrientation='pointy',project}={}){
  if(!Array.isArray(route?.cells)||!route.cells.length||!Number.isFinite(size)||size<=0||!Array.isArray(origin)||origin.length!==2||!origin.every(Number.isFinite)||!['pointy','flat'].includes(hexOrientation))throw Error('INVALID_PROJECTION');
  return route.cells.map(id=>{
    const p=adapter.position(id);if(!p)throw Error('UNKNOWN_ROUTE_CELL');
    let [x,y]=p;
    if(project){const q=project(p.slice(),id);if(!Array.isArray(q)||q.length!==2||!q.every(Number.isFinite))throw Error('INVALID_PROJECTED_POINT');return q.slice()}
    if(adapter.kind==='hex'){if(hexOrientation==='pointy'){[x,y]=[Math.sqrt(3)*(x+y/2),1.5*y]}else{[x,y]=[1.5*x,Math.sqrt(3)*(y+x/2)]}}
    if(adapter.kind!=='free'){x*=size;y*=size}
    return [x+origin[0],y+origin[1]];
  });
}

export function networkPath(points,{radius=8,lane=0}={}){
  if(!Array.isArray(points)||points.length<2||!Number.isFinite(radius)||radius<0||!Number.isFinite(lane))throw Error('INVALID_PATH');
  const ps=[];for(const p of points){if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))throw Error('INVALID_POINT');if(!ps.length||p[0]!==ps.at(-1)[0]||p[1]!==ps.at(-1)[1])ps.push(p.slice())}
  if(ps.length<2)throw Error('DEGENERATE_PATH');
  const norm=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);return [-dy/d,dx/d]};
  const ns=ps.slice(1).map((p,i)=>norm(ps[i],p));
  const shifted=ps.map((p,i)=>{
    if(!lane)return p;const a=ns[Math.max(0,i-1)],b=ns[Math.min(ns.length-1,i)],dot=a[0]*b[0]+a[1]*b[1],den=Math.max(.5,1+dot);
    return [p[0]+lane*(a[0]+b[0])/den,p[1]+lane*(a[1]+b[1])/den];
  });
  const n=x=>{if(!Number.isFinite(x))throw Error('INVALID_GEOMETRY');return String(Number(x.toFixed(4)))};
  const xy=p=>p.map(n).join(' '),lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  let d='M'+xy(shifted[0]),length=0;
  for(let i=1;i<shifted.length;i++)length+=Math.hypot(shifted[i][0]-shifted[i-1][0],shifted[i][1]-shifted[i-1][1]);
  for(let i=1;i<shifted.length-1;i++){
    const a=shifted[i-1],b=shifted[i],c=shifted[i+1],ab=Math.hypot(a[0]-b[0],a[1]-b[1]),bc=Math.hypot(c[0]-b[0],c[1]-b[1]),r=Math.min(radius,ab*.45,bc*.45);
    if(r>0)d+=' L'+xy(lerp(b,a,r/ab))+' Q'+xy(b)+' '+xy(lerp(b,c,r/bc));else d+=' L'+xy(b);
  }
  d+=' L'+xy(shifted.at(-1));
  const at=t=>{if(!Number.isFinite(t)||t<0||t>1)throw Error('INVALID_PATH_POSITION');let remaining=Math.max(0,Math.min(1,t))*length;for(let i=1;i<shifted.length;i++){const a=shifted[i-1],b=shifted[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l&&remaining<=l)return {point:lerp(a,b,remaining/l),angle:Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI};remaining-=l}return {point:shifted.at(-1).slice(),angle:0}};
  return {d,points:shifted,length,at};
}

export function buildNetworkScene({routes=[],junctions=[],report=null,theme={},motion=false,fxLevel=2,maxAnimated=24,showAmounts=true,showDirection=true}={}){
  if(!Array.isArray(routes)||!Array.isArray(junctions)||!Number.isSafeInteger(maxAnimated)||maxAnimated<0||!Number.isFinite(fxLevel))throw Error('INVALID_SCENE');
  const presets={pipe:{width:10,outline:'#263543',color:'#42a99b'},road:{width:14,outline:'#32383e',color:'#7e858c'},rail:{width:12,outline:'#473c32',color:'#ad8964'},wire:{width:4,outline:'#252d37',color:'#e3b54e'}};
  const color=(v,f)=>{if(v===undefined)return f;if(typeof v!=='string'||!/^#[0-9a-f]{3}([0-9a-f]{3})?([0-9a-f]{2})?$/i.test(v)||![4,7,9].includes(v.length))throw Error('INVALID_COLOR');return v};
  const palette={error:color(theme.error,'#e25656'),selected:color(theme.selected,'#f4d35e'),preview:color(theme.preview,'#73b7ff'),text:color(theme.text,'#ffffff'),labelBg:color(theme.labelBg,'#17212b'),junction:color(theme.junction,'#dae2e9')};
  const flow=new Map((report?.edges??[]).map(e=>[e.edge,e.amount])),bad=new Set(),badNodes=new Set(),badPorts=new Set();
  for(const issue of report?.issues??[]){if(issue.edge)bad.add(issue.edge);if(issue.node)badNodes.add(issue.node);if(issue.port)badPorts.add(issue.port)}
  const ids=new Set();let animated=0;
  const ordered=routes.map((r,i)=>({r,i})).sort((a,b)=>(a.r.z??0)-(b.r.z??0)||a.i-b.i);
  const rendered=ordered.map(({r})=>{
    if(typeof r.id!=='string'||!r.id||ids.has(r.id)||!Number.isFinite(r.z??0))throw Error('INVALID_ROUTE_ID');ids.add(r.id);
    const kind=r.kind??'pipe',base=presets[kind];if(!base||!Object.hasOwn(presets,kind))throw Error('INVALID_KIND');
    const style=theme.kinds?.[kind]??{},width=r.width??style.width??base.width;if(!Number.isFinite(width)||width<=0||width>1000)throw Error('INVALID_WIDTH');
    const geom=networkPath(r.points,{radius:r.radius??width*.7,lane:r.lane??0});
    const tint=color(r.color,color(style.color,base.color)),outline=color(style.outline,base.outline);
    const invalid=r.state==='invalid'||bad.has(r.id)||[r.fromNode,r.toNode].some(n=>badNodes.has(n))||[r.fromPort,r.toPort].some(n=>badPorts.has(n));
    const state=invalid?'invalid':r.state??'normal';if(!['normal','selected','preview','invalid'].includes(state))throw Error('INVALID_STATE');
    const amount=flow.get(r.id)??r.amount??0;if(!Number.isFinite(amount)||amount<0)throw Error('INVALID_AMOUNT');
    const active=motion&&fxLevel>0&&report?.ok!==false&&!invalid&&state!=='preview'&&amount>0&&animated<maxAnimated;if(active)animated++;
    const layers=[],stroke=(role,paint,w,dash,extra={})=>layers.push({role,d:geom.d,stroke:paint,width:w,...(dash?{dash}:{}),...extra});
    if(state!=='normal')stroke('status',palette[state==='invalid'?'error':state],width+9,state==='invalid'?'5 4':null);
    // The outline on the upper route creates an isolated overpass, not a junction.
    stroke('outline',outline,width+4);
    if(kind==='rail'){
      stroke('sleepers',tint,width+2,'2 6',{cap:'butt'});
      stroke('rails',outline,width*.7);
      stroke('rail-gap',color(style.railGap,'#d4bd9e'),width*.32);
    }else{
      stroke('body',tint,width);
      if(kind==='road')stroke('marking',color(style.marking,'#f4e6b7'),Math.max(1,width*.12),'7 7',{cap:'butt'});
      if(kind==='pipe')stroke('highlight',color(style.highlight,'#d7fff2'),Math.max(1,width*.18),null,{opacity:.48});
    }
    if(active)stroke('flow',color(style.flow,'#ffffff'),Math.max(1,width*.28),'3 12',{animated:true,opacity:fxLevel===1?.55:.9});
    const middle=geom.at(r.labelAt??.5),arrow=geom.at(r.arrowAt??.7);
    return {id:r.id,kind,state,amount,d:geom.d,points:geom.points,layers,width,active,directed:r.directed===true,
      label:showAmounts&&amount>0?{point:middle.point,text:String(amount),color:palette.text,bg:palette.labelBg}:null,
      arrow:showDirection&&r.directed===true?{...arrow,color:invalid?palette.error:palette.text,size:Math.max(4,width*.6)}:null,
      title:r.label??r.id};
  });
  const junctionIds=new Set();
  const joints=junctions.map(j=>{if(typeof j.id!=='string'||!j.id||junctionIds.has(j.id)||!Array.isArray(j.point)||j.point.length!==2||!j.point.every(Number.isFinite)||!Array.isArray(j.edges)||new Set(j.edges).size!==j.edges.length||j.edges.length<2||j.edges.some(id=>!ids.has(id)))throw Error('INVALID_JUNCTION');junctionIds.add(j.id);
    for(const id of j.edges){const r=rendered.find(x=>x.id===id);if(![r.points[0],r.points.at(-1)].some(p=>Math.hypot(p[0]-j.point[0],p[1]-j.point[1])<1e-4))throw Error('JUNCTION_NOT_ENDPOINT')}
    const radius=j.radius??5;if(!Number.isFinite(radius)||radius<=0)throw Error('INVALID_JUNCTION_RADIUS');return {id:j.id,point:j.point.slice(),edges:j.edges.slice(),radius,color:color(j.color,palette.junction)}});
  return {routes:rendered,junctions:joints,animated,palette,valid:report?.ok!==false};
}

export function networkSceneSVG(scene,{interactive=false}={}){
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
  const attrs=o=>Object.entries(o).map(([k,v])=>` ${k}="${esc(v)}"`).join('');
  const tag=(n,o,body)=>`<${n}${attrs(o)}>${body??''}</${n}>`;
  const path=(d,more)=>tag('path',{d,fill:'none','stroke-linecap':'round','stroke-linejoin':'round',...more});
  const routeMarkup=scene.routes.map(r=>{
    let body=tag('title',{},esc(r.title));
    for(const l of r.layers)body+=path(l.d,{'data-layer':l.role,stroke:l.stroke,'stroke-width':l.width,...(l.dash?{'stroke-dasharray':l.dash}:{}),...(l.cap?{'stroke-linecap':l.cap}:{}),...(l.opacity!==undefined?{opacity:l.opacity}:{}),...(l.animated?{class:'ba-network-flow'}:{})});
    return tag('g',{'data-route-id':r.id,'data-state':r.state,'pointer-events':'none'},body);
  }).join('');
  const jointMarkup=scene.junctions.map(j=>tag('circle',{'data-junction-id':j.id,cx:j.point[0],cy:j.point[1],r:j.radius,fill:j.color,stroke:'#263543','stroke-width':2})).join('');
  const overlays=scene.routes.map(r=>{
    let body='';
    if(r.arrow){const {point:[x,y],angle,size,color}=r.arrow;body+=tag('path',{d:`M${-size} ${-size*.6} L0 0 L${-size} ${size*.6}`,transform:`translate(${x} ${y}) rotate(${angle})`,fill:'none',stroke:color,'stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round'})}
    if(r.label){const {point:[x,y],text,color,bg}=r.label;const w=Math.max(18,text.length*8+8);body+=tag('rect',{x:x-w/2,y:y-10,width:w,height:20,rx:5,fill:bg,opacity:.93})+tag('text',{x,y:y+4,'text-anchor':'middle','font-size':12,'font-weight':700,fill:color},esc(text))}
    return tag('g',{'pointer-events':'none','data-overlay-for':r.id},body);
  }).join('');
  const hits=interactive?scene.routes.map(r=>path(r.d,{'data-route-hit':r.id,stroke:'transparent','stroke-width':Math.max(24,r.width+8),'pointer-events':'stroke',tabindex:0,role:'button','aria-label':r.title})).join(''):'';
  return tag('g',{class:'ba-network-scene'},routeMarkup+tag('g',{'pointer-events':'none'},jointMarkup+overlays)+hits);
}
