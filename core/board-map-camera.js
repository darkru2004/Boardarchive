/* Board Archive Map Engine v0.1 — pure geometry, no game state. */
export function createCamera({width,height,viewportWidth,viewportHeight,maxZoom=5,padding=12}) {
  if (![width,height,viewportWidth,viewportHeight,maxZoom,padding].every(Number.isFinite) ||
      Math.min(width,height,viewportWidth,viewportHeight)<=0 || maxZoom<1 || padding<0) throw new RangeError('Invalid map dimensions');
  let vw=viewportWidth,vh=viewportHeight,z=1,x=width/2,y=height/2;
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const fit=()=>Math.min(Math.max(1,vw-2*padding)/width,Math.max(1,vh-2*padding)/height);
  const scale=()=>fit()*z;
  function limit(){
    const sx=vw/(2*scale()),sy=vh/(2*scale());
    x=sx>=width/2?width/2:clamp(x,sx,width-sx);
    y=sy>=height/2?height/2:clamp(y,sy,height-sy);
  }
  const snapshot=()=>({x,y,zoom:z,scale:scale(),viewportWidth:vw,viewportHeight:vh,level:z<1.55?0:z<2.6?1:2});
  const screenToWorld=(px,py)=>({x:x+(px-vw/2)/scale(),y:y+(py-vh/2)/scale()});
  const worldToScreen=(wx,wy)=>({x:vw/2+(wx-x)*scale(),y:vh/2+(wy-y)*scale()});
  function focus(wx,wy,zoom=z){if(![wx,wy,zoom].every(Number.isFinite))return snapshot();x=wx;y=wy;z=clamp(zoom,1,maxZoom);limit();return snapshot();}
  function zoomAt(zoom,px=vw/2,py=vh/2,fromX=px,fromY=py){
    if(![zoom,px,py,fromX,fromY].every(Number.isFinite))return snapshot();
    const a=screenToWorld(fromX,fromY);z=clamp(zoom,1,maxZoom);
    x=a.x-(px-vw/2)/scale();y=a.y-(py-vh/2)/scale();limit();return snapshot();
  }
  return {snapshot,screenToWorld,worldToScreen,focus,zoomAt,
    pan(dx,dy){if(![dx,dy].every(Number.isFinite))return snapshot();return focus(x-dx/scale(),y-dy/scale());},
    reset(){return focus(width/2,height/2,1);},
    resize(w,h){if(Number.isFinite(w)&&Number.isFinite(h)&&w>0&&h>0){vw=w;vh=h;limit();}return snapshot();},
    visible(){const a=screenToWorld(0,0),b=screenToWorld(vw,vh);return {x1:a.x,y1:a.y,x2:b.x,y2:b.y};}
  };
}
export function segmentDistance(px,py,a,b){
  const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;
  const t=d?Math.max(0,Math.min(1,((px-a.x)*dx+(py-a.y)*dy)/d)):0;
  return Math.hypot(px-a.x-t*dx,py-a.y-t*dy);
}
export function hitCandidates(items,point,scale,radius=22){
  if(!(scale>0)||!Number.isFinite(scale))return [];
  const results=[];
  for(const item of items){
    if(item.disabled||item.hidden)continue;
    let distance=Infinity;
    if(item.points?.length>1){for(let i=1;i<item.points.length;i++)distance=Math.min(distance,segmentDistance(point.x,point.y,item.points[i-1],item.points[i]));}
    else if(Number.isFinite(item.x)&&Number.isFinite(item.y))distance=Math.hypot(point.x-item.x,point.y-item.y);
    const pixels=distance*scale;
    if(pixels<=radius)results.push({item,pixels});
  }
  results.sort((a,b)=>(b.item.priority??0)-(a.item.priority??0)||a.pixels-b.pixels);
  return results.map(r=>r.item);
}
