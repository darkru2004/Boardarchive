// Layout engine stage 03: pure CSS-pixel geometry; no DOM or game state.
export function classifyViewport(width,height,pointer="none"){
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
  const orientation=width>height?"landscape":"portrait";
  let mode;
  if(orientation==="portrait") mode=width<380?"compact-portrait":width<768?"portrait":"tablet-portrait";
  else if(height<560||width<700) mode="compact-landscape";
  else if(width>=1920) mode="desktop-wide";
  else if(width>=1440||(pointer==="fine"&&width>=1024&&height>=700)) mode="desktop";
  else mode="tablet-landscape";
  return {orientation,mode};
}

export function measureAvailableRect(rootRect,viewportRect,safeRect,hostRect=null){
  const boxes=[rootRect,viewportRect,safeRect,hostRect].filter(Boolean);
  if(!rootRect||!viewportRect||boxes.some(b=>!["left","top","right","bottom"].every(k=>Number.isFinite(b[k]))))return null;
  const left=Math.max(...boxes.map(b=>b.left)),top=Math.max(...boxes.map(b=>b.top));
  const right=Math.min(...boxes.map(b=>b.right)),bottom=Math.min(...boxes.map(b=>b.bottom));
  if(right<=left||bottom<=top)return null;
  const round=n=>Math.round(n*10)/10;
  const rect={left:round(left),top:round(top),right:round(right),bottom:round(bottom)};
  const width=round(rect.right-rect.left),height=round(rect.bottom-rect.top);
  return width>0&&height>0?{...rect,width,height}:null;
}

export function makeViewportSnapshot(previous,measurement){
  if(!measurement?.rect)return previous??null;
  const {rect,pointer="none",hover=false,fullscreen=false,anyFine=false,anyCoarse=false,safeArea={}}=measurement;
  const classification=classifyViewport(rect.width,rect.height,pointer);
  if(!classification)return previous??null;
  const safe=Object.freeze(Object.fromEntries(["top","right","bottom","left"].map(k=>[k,Number.isFinite(safeArea[k])?Math.max(0,safeArea[k]):0])));
  const next={width:rect.width,height:rect.height,...classification,pointer,hover:!!hover,fullscreen:!!fullscreen,anyFine:!!anyFine,anyCoarse:!!anyCoarse,safeArea:safe,rect:Object.freeze({...rect})};
  if(previous&&JSON.stringify(next)===JSON.stringify(Object.fromEntries(Object.entries(previous).filter(([k])=>k!=="revision"))))return previous;
  return Object.freeze({...next,revision:(previous?.revision??0)+1});
}
