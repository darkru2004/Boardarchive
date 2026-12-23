// Stage 06: presentation geometry only, no card/character/game state.
export function planHand({width,height,count,aspectRatio=5/7,minCardWidth=48,maxCardWidth=140,minExpose=28,gap=6,overlap=true,align="center"}={}){
 for(const [k,v] of Object.entries({width,height,aspectRatio,minCardWidth,maxCardWidth,minExpose,gap}))if(!Number.isFinite(v)||v<0)throw new RangeError(k);
 if(!Number.isInteger(count)||count<0||count>1000||aspectRatio<=0||minCardWidth<=0||maxCardWidth<minCardWidth||minExpose<=0||!["start","center","end"].includes(align))throw new RangeError("hand options");
 if(width===0||height===0)return null;
 // Keep the requested card ratio. If height is too short, provide local vertical scroll rather than shrinking below the explicit minimum.
 const cardWidth=Math.max(minCardWidth,Math.min(maxCardWidth,height*aspectRatio,width));
 const cardHeight=cardWidth/aspectRatio;
 const naturalStep=cardWidth+gap,expose=Math.min(cardWidth,minExpose);
 const fittingStep=count>1?(width-cardWidth)/(count-1):naturalStep;
 const step=count>1&&overlap?Math.max(expose,Math.min(naturalStep,fittingStep)):naturalStep;
 const used=count?cardWidth+(count-1)*step:0,contentWidth=Math.max(width,used),contentHeight=Math.max(height,count?cardHeight:0);
 const x=align==="start"?0:align==="end"?contentWidth-used:(contentWidth-used)/2;
 const y=(contentHeight-cardHeight)/2;
 const cards=Object.freeze(Array.from({length:count},(_,i)=>Object.freeze({index:i,x:x+i*step,y,width:cardWidth,height:cardHeight,visibleWidth:i===count-1?cardWidth:Math.min(step,cardWidth)})));
 return Object.freeze({width,height,cardWidth,cardHeight,step,overlap:count>1&&step<cardWidth,contentWidth,contentHeight,scrollX:contentWidth>width+.000001,scrollY:contentHeight>height+.000001,cards});
}

export function revealHandCard(plan,index,scrollLeft=0,scrollTop=0){
 if(!plan||!Number.isInteger(index)||index<0||index>=plan.cards.length)return null;
 const b=plan.cards[index],clamp=(x,max)=>Math.max(0,Math.min(max,x));
 const reveal=(start,size,view,offset,max)=>clamp(size>view?start:start<offset?start:start+size>offset+view?start+size-view:offset,max);
 return Object.freeze({left:reveal(b.x,b.width,plan.width,scrollLeft,plan.contentWidth-plan.width),top:reveal(b.y,b.height,plan.height,scrollTop,plan.contentHeight-plan.height)});
}

export function planOpponentSeats({width,height,seats,localSeat,includeLocal=false,minWidth=84,minHeight=48,maxWidth=200,maxHeight=120,gap=6}={}){
 for(const [k,v] of Object.entries({width,height,minWidth,minHeight,maxWidth,maxHeight,gap}))if(!Number.isFinite(v)||v<0)throw new RangeError(k);
 if(!Array.isArray(seats)||seats.length<1||seats.length>10||seats.some(s=>!(typeof s==="string"&&s.length>0||Number.isSafeInteger(s)))||new Set(seats).size!==seats.length||!seats.includes(localSeat)||minWidth<=0||minHeight<=0||maxWidth<minWidth||maxHeight<minHeight)throw new RangeError("seat options");
 if(!width||!height)return null;
 const ids=seats.filter(id=>includeLocal||id!==localSeat),n=ids.length;
 if(!n)return Object.freeze({width,height,contentWidth:width,contentHeight:height,scrollX:false,scrollY:false,columns:0,rows:0,seats:Object.freeze([])});
 const maxCols=Math.max(1,Math.floor((width+gap)/(minWidth+gap))),maxRows=Math.max(1,Math.floor((height+gap)/(minHeight+gap)));
 let cols=1,rows=n,best=-Infinity;
 for(let c=1;c<=Math.min(n,maxCols);c++){
  const r=Math.ceil(n/c);if(r>maxRows)continue;
  const cw=Math.min(maxWidth,(width-(c-1)*gap)/c),ch=Math.min(maxHeight,(height-(r-1)*gap)/r);
  if(cw<minWidth||ch<minHeight)continue;
  const score=Math.min(cw/minWidth,ch/minHeight)*100+cw*ch/10000-(c*r-n)*.1;
  if(score>best){best=score;cols=c;rows=r;}
 }
 if(best===-Infinity){
  if(maxRows===1){cols=n;rows=1;}else{cols=Math.min(n,maxCols);rows=Math.ceil(n/cols);}
 }
 const cw=Math.max(minWidth,Math.min(maxWidth,(width-(cols-1)*gap)/cols)),ch=Math.max(minHeight,Math.min(maxHeight,(height-(rows-1)*gap)/rows));
 const usedW=cols*cw+(cols-1)*gap,usedH=rows*ch+(rows-1)*gap,contentWidth=Math.max(width,usedW),contentHeight=Math.max(height,usedH);
 const left=(contentWidth-usedW)/2,top=(contentHeight-usedH)/2;
 const boxes=ids.map((id,i)=>{
  const row=Math.floor(i/cols),col=i%cols,rowN=Math.min(cols,n-row*cols);
  const x=left+(cols-rowN)*(cw+gap)/2+col*(cw+gap),y=top+row*(ch+gap);
  return Object.freeze({id,index:i,x,y,width:cw,height:ch,anchor:Object.freeze({x:x+cw/2,y,width:0,height:0})});
 });
 return Object.freeze({width,height,contentWidth,contentHeight,scrollX:contentWidth>width+.000001,scrollY:contentHeight>height+.000001,columns:cols,rows,seats:Object.freeze(boxes)});
}

export function placeDialogue({bounds,anchor,width,height,gap=8,preferred="top"}={}){
 const good=r=>r&&["x","y","width","height"].every(k=>Number.isFinite(r[k]))&&r.width>=0&&r.height>=0;
 if(!good(bounds)||!good(anchor)||!Number.isFinite(width)||!Number.isFinite(height)||!Number.isFinite(gap)||width<=0||height<=0||gap<0||!["top","bottom","left","right"].includes(preferred))throw new RangeError("dialogue geometry");
 if(bounds.width<=0||bounds.height<=0)return null;
 const left=bounds.x,top=bounds.y,right=left+bounds.width,bottom=top+bounds.height;
 // Offscreen speakers must not produce floating, unanchored speech.
 if(anchor.x+anchor.width<left||anchor.x>right||anchor.y+anchor.height<top||anchor.y>bottom)return null;
 const w=Math.min(width,bounds.width),h=Math.min(height,bounds.height);
 const ax=anchor.x+anchor.width/2,ay=anchor.y+anchor.height/2;
 const sides={top:[ax-w/2,anchor.y-gap-h],bottom:[ax-w/2,anchor.y+anchor.height+gap],left:[anchor.x-gap-w,ay-h/2],right:[anchor.x+anchor.width+gap,ay-h/2]};
 const order=[preferred,...["top","bottom","left","right"].filter(s=>s!==preferred)];
 let best=null;
 for(const side of order){
  const [rawX,rawY]=sides[side],x=Math.max(left,Math.min(right-w,rawX)),y=Math.max(top,Math.min(bottom-h,rawY));
  const overlap=Math.max(0,Math.min(x+w,anchor.x+anchor.width)-Math.max(x,anchor.x))*Math.max(0,Math.min(y+h,anchor.y+anchor.height)-Math.max(y,anchor.y));
  const displacement=Math.abs(rawX-x)+Math.abs(rawY-y),score=overlap*1000+displacement;
  if(!best||score<best.score)best={x,y,width:w,height:h,side,score,overlapsAnchor:overlap>0,scrollY:height>h,constrained:width>w||height>h};
 }
 const {score,...box}=best;
 return Object.freeze(box);
}

export function createZoneLayouts({layout}={}){
 if(!layout||typeof layout.getZoneRect!=="function"||typeof layout.subscribe!=="function")throw new TypeError("layout adapter required");
 function hand(options){const r=layout.getZoneRect("hand");return r?planHand({...options,width:r.width,height:r.height}):null;}
 function opponents(options){const r=layout.getZoneRect("opponents");return r?planOpponentSeats({...options,width:r.width,height:r.height}):null;}
 function seatAnchor(plan,seatId,{scrollLeft=0,scrollTop=0}={}){
  const r=layout.getZoneRect("opponents"),s=plan?.seats.find(s=>s.id===seatId);if(!r||!s)return null;
  const x=s.x-scrollLeft,y=s.y-scrollTop,left=Math.max(0,x),top=Math.max(0,y),right=Math.min(r.width,x+s.width),bottom=Math.min(r.height,y+s.height);
  if(right<=left||bottom<=top)return null;
  return Object.freeze({x:r.x+left,y:r.y+top,width:right-left,height:bottom-top});
 }
 return Object.freeze({hand,opponents,seatAnchor,dialogue:placeDialogue,subscribe(fn){return layout.subscribe(e=>{if(e.type==="after-layout")fn(e);});}});
}
