export function layoutOptions(raw={}){
 const mode=raw.mode??'row';if(!['fan','row','overlap','grid','stack','scatter-stack','column'].includes(mode))throw new TypeError('invalid layout mode');
 const num=(v,d,min,max)=>{v=v??d;if(!Number.isFinite(v)||v<min||v>max)throw new TypeError('invalid layout option');return v};
 const minCardPx=num(raw.minCardPx,48,16,600),preferredCardPx=num(raw.preferredCardPx,84,minCardPx,1000);
 const columns=raw.columns??null;if(columns!==null&&(!Number.isSafeInteger(columns)||columns<1||columns>104))throw new TypeError('invalid columns');
 return Object.freeze({mode,minCardPx,preferredCardPx,gap:num(raw.gap,6,0,100),minHitPx:num(raw.minHitPx,44,24,100),overlap:num(raw.overlap,.42,.05,1),fanAngle:num(raw.fanAngle,12,0,25),lift:num(raw.lift,8,0,40),padding:num(raw.padding,6,0,100),columns});
}

export function computeCardLayout(items,viewport,raw={}){
 const o=layoutOptions(raw);if(!Array.isArray(items)||!viewport||!Number.isFinite(viewport.width)||viewport.width<0||viewport.width>100000||viewport.height!=null&&(!Number.isFinite(viewport.height)||viewport.height<0||viewport.height>100000))throw new TypeError('invalid layout input');
 const ids=new Set();for(const item of items){if(!item||typeof item.id!=='string'||!item.id||ids.has(item.id)||!Number.isFinite(item.aspect)||item.aspect<.01||item.aspect>100)throw new TypeError('invalid layout card');ids.add(item.id);}
 const n=items.length,mode=['stack','scatter-stack'].includes(o.mode)&&items.some(x=>x.selectable)?'column':o.mode,p=o.padding,available=Math.max(0,viewport.width-2*p);
 if(!n)return {mode,items:[],width:0,height:0,cardPx:o.preferredCardPx,overflowX:false,overflowY:false};
 // Public instance ID determines the pose; no RNG or state mutation.
 function pose(id){let hash=2166136261;for(const c of id){hash=Math.imul(hash^c.charCodeAt(0),16777619)>>>0;}return {angle:(hash%2001)/100-10,dx:((hash>>>11)%1001)/1000-.5,dy:((hash>>>21)%1001)/1000-.5};}
 function calculate(size){
  const boxes=items.map((item,i)=>{const a=item.aspect,w=size*Math.max(1,a),h=size*Math.max(1,1/a),t=mode==='scatter-stack'?pose(item.id).angle:mode==='fan'&&n>1?(2*i/(n-1)-1)*o.fanAngle:0,r=t*Math.PI/180,c=Math.abs(Math.cos(r)),s=Math.abs(Math.sin(r));return {id:item.id,w,h,angle:t,bw:w*c+h*s,bh:h*c+w*s,x:0,y:0,z:i+1};});
  let width=0,height=0;
  if(mode==='grid'){
   const widest=Math.max(...boxes.map(b=>b.bw));const cols=Math.min(n,o.columns??Math.max(1,Math.floor((available+o.gap)/(widest+o.gap))));
   const colWidths=Array(cols).fill(0),rowHeights=Array(Math.ceil(n/cols)).fill(0);
   boxes.forEach((b,i)=>{let c=i%cols,r=Math.floor(i/cols);colWidths[c]=Math.max(colWidths[c],b.bw);rowHeights[r]=Math.max(rowHeights[r],b.bh);});
   const starts=a=>{let offset=0;return a.map(v=>{const start=offset;offset+=v+o.gap;return start;});},xs=starts(colWidths),ys=starts(rowHeights);
   boxes.forEach((b,i)=>{let c=i%cols,r=Math.floor(i/cols);b.x=xs[c]+(colWidths[c]-b.bw)/2;b.y=ys[r]+(rowHeights[r]-b.bh)/2;});
  }else if(mode==='column'){
   const w=Math.max(...boxes.map(b=>b.bw));let y=0;boxes.forEach((b,i)=>{b.x=(w-b.bw)/2;b.y=y;y+=i===n-1?b.bh:Math.min(b.bh+o.gap,Math.max(o.minHitPx,b.bh*o.overlap));});
  }else if(mode==='scatter-stack'){
   // Fixed envelope keeps the pile and each card stable when other cards enter/leave.
   const w=Math.max(...boxes.map(b=>b.w)),h=Math.max(...boxes.map(b=>b.h)),r=10*Math.PI/180;
   const envelopeW=w+h*Math.sin(r)+size*.18,envelopeH=h+w*Math.sin(r)+size*.14;
   boxes.forEach(b=>{const p=pose(b.id);b.x=(envelopeW-b.bw)/2+p.dx*size*.18;b.y=(envelopeH-b.bh)/2+p.dy*size*.14;});
   width=envelopeW;height=envelopeH;
  }else if(mode==='stack'){
   const w=Math.max(...boxes.map(b=>b.bw)),h=Math.max(...boxes.map(b=>b.bh)),maxDepth=Math.min(5,n-1);boxes.forEach((b,i)=>{const depth=Math.min(maxDepth,n-1-i);b.x=(w-b.bw)/2+depth*2;b.y=(h-b.bh)/2+(maxDepth-depth)*2;});
  }else{
   const maxH=Math.max(...boxes.map(b=>b.bh));let x=0;
   boxes.forEach((b,i)=>{b.x=x;b.y=maxH-b.bh+(mode==='fan'&&n>1?Math.abs(2*i/(n-1)-1)*Math.min(12,size*.12):0);
    if(i<n-1)x+=mode==='row'?b.bw+o.gap:Math.min(b.bw+o.gap,Math.max(o.minHitPx,b.bw*o.overlap));
   });
  }
  for(const b of boxes){width=Math.max(width,b.x+b.bw);height=Math.max(height,b.y+b.bh);}
  return {boxes,width:width+2*p,height:height+2*p+o.lift};
 }
 const fits=r=>r.width<=viewport.width+.01&&(viewport.height==null||r.height<=viewport.height+.01);
 let size=o.preferredCardPx,res=calculate(size);
 // All layouts except auto-column grid have monotone extents. Keep the exact
 // largest fitting integer contract, without hundreds of full-card allocations.
 // Auto grid may change column count discretely; retain exhaustive search there.
 if(!fits(res)){
  let lo=Math.floor(o.minCardPx)+1,hi=Math.floor(size),best=o.minCardPx;
  if(mode==='grid'&&o.columns===null){
   for(let candidate=hi;candidate>=lo;candidate--){const r=calculate(candidate);if(fits(r)){best=candidate;res=r;break;}}
  }else{
   while(lo<=hi){const mid=Math.floor((lo+hi)/2),r=calculate(mid);if(fits(r)){best=mid;res=r;lo=mid+1;}else hi=mid-1;}
  }
  size=best;if(best===o.minCardPx)res=calculate(best);
 }
 const width=Math.max(viewport.width,res.width),dx=p+Math.max(0,(width-res.width)/2);
 return {mode,cardPx:size,width,height:res.height,overflowX:res.width>viewport.width+.01,overflowY:viewport.height!=null&&res.height>viewport.height+.01,items:res.boxes.map(b=>({...b,x:b.x+dx,y:b.y+p+o.lift}))};
}

export function handViews(values,normalize){
 if(!Array.isArray(values))throw new TypeError('cards must be an array');const ids=new Set();
 return values.map(raw=>{const v=normalize(raw);if(ids.has(v.id))throw new TypeError('duplicate instance');ids.add(v.id);return v;});
}

export function handOrder(cards,policy,compare){
 if(!['locked','display','intent'].includes(policy))throw new TypeError('invalid order policy');
 if(policy!=='display'||typeof compare!=='function')return cards.slice();
 // Hidden cards stay in their original slots and never reach comparator.
 const sorted=cards.filter(v=>v.face==='front').map((v,i)=>({v,i})).sort((a,b)=>{let d=Number(compare(a.v,b.v));return Number.isFinite(d)&&d!==0?d:a.i-b.i;}).map(x=>x.v);let k=0;
 return cards.map(v=>v.face==='front'?sorted[k++]:v);
}

export function reconcileHandSelection(cards,ids,mode='single',max=Infinity){
 if(!['none','single','multi'].includes(mode)||!(max===Infinity||Number.isSafeInteger(max)&&max>=0))throw new TypeError('invalid selection policy');
 const legal=new Set(cards.filter(v=>v.selectable).map(v=>v.id)),limit=mode==='none'?0:mode==='single'?Math.min(1,max):max;
 return [...new Set(ids??[])].filter(id=>legal.has(id)).slice(0,limit);
}
