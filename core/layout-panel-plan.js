// Stage 04: deterministic panel constraints, no DOM.
export function normalizeZone(id,s={}){
 if(!/^(status|board|market|hand|opponents|inventory|actions|deck|objectives|log|dialogue|overlay|x-[a-z0-9-]+)$/.test(id)||!s||typeof s!=="object"||Array.isArray(s))throw new TypeError("invalid zone "+id);
 const num=(k,d)=>{const v=s[k]??d;if(v!==undefined&&(!Number.isFinite(v)||v<0))throw new RangeError(id+"."+k);return v};
 const priority=num("priority",50),minWidth=num("minWidth",0),minHeight=num("minHeight",0),maxWidth=num("maxWidth"),maxHeight=num("maxHeight"),aspectRatio=num("aspectRatio");
 for(const k of ["required","collapsible"])if(s[k]!==undefined&&typeof s[k]!=="boolean")throw new TypeError(id+"."+k);
 const required=s.required??false,collapsible=s.collapsible??false,scroll=s.scroll??"auto";
 if(priority>100||maxWidth<minWidth||maxHeight<minHeight||aspectRatio===0||required&&collapsible||!["auto","none","x","y"].includes(scroll))throw new RangeError("invalid constraints "+id);
 return Object.freeze({id,priority,minWidth,minHeight,maxWidth,maxHeight,aspectRatio,preferredWidth:num("preferredWidth"),preferredHeight:num("preferredHeight"),required,collapsible,scroll,label:String(s.label??id)});
}

export function planPanels({width,height,orientation,mode,pointer="none",zones={},panels={},density="auto",profile={}}={}){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1)return null;
 const w=Math.floor(width),h=Math.floor(height),gap=density==="compact"||mode?.startsWith("compact")?4:density==="comfortable"?12:8;
 const all=Object.entries(zones).map(([id,s])=>normalizeZone(id,s)),overlay=all.filter(z=>z.id==="overlay").map(z=>z.id);
 const order=profile.order??["status","board","market","hand","actions","inventory","objectives","opponents","deck","dialogue","log"];
 const rank=z=>{const i=order.indexOf(z.id);return i<0?999:i};
 const cmp=(a,b)=>rank(a)-rank(b)||(a.id<b.id?-1:a.id>b.id?1:0);
 const zs=all.filter(z=>z.id!=="overlay").sort(cmp);
 const primary=zs.find(z=>z.id===(profile.primary??"board"))??zs.find(z=>!["status","actions","log"].includes(z.id))??zs[0];
 const topIds=new Set(profile.top??["status"]),bottomIds=new Set(profile.bottom??["actions","hand"]);
 if(primary){topIds.delete(primary.id);bottomIds.delete(primary.id)}
 const top=zs.filter(z=>topIds.has(z.id)),bottom=zs.filter(z=>!topIds.has(z.id)&&bottomIds.has(z.id)),mid=zs.filter(z=>!topIds.has(z.id)&&!bottomIds.has(z.id));
 const main=mid.filter(z=>z===primary||(profile.main??[]).includes(z.id)),side=mid.filter(z=>!main.includes(z));
 const collapsed=new Set(zs.filter(z=>z.collapsible&&panels[z.id]==="collapsed").map(z=>z.id));
 const c=z=>collapsed.has(z.id),mh=z=>c(z)?44:Math.max(z.minHeight,Math.min(z.maxHeight??Infinity,["status","actions"].includes(z.id)?44:32)),mw=z=>c(z)?44:z.minWidth;
 const sum=arr=>arr.reduce((s,z)=>s+mh(z),0)+Math.max(0,arr.length-1)*gap;
 const max=arr=>Math.max(0,...arr.map(mw));
 const canSplit=()=> !profile.forceStack&&(profile.allowPortraitSplit||(orientation?orientation==="landscape":w>h))&&main.length&&side.length&&w>=Math.max(180,max(main))+gap+Math.max(120,max(side))&&w>=max(top)&&w>=max(bottom);
 const needed=split=>{const parts=[top.length?sum(top):null,mid.length?(split?Math.max(sum(main),sum(side)):sum(mid)):null,bottom.length?sum(bottom):null].filter(n=>n!==null);return parts.reduce((a,b)=>a+b,0)+Math.max(0,parts.length-1)*gap};
 let split=!!canSplit();const fits=()=>needed(split)<=h&&max(zs)<=w;
 for(const z of zs.filter(z=>z.collapsible&&!c(z)&&panels[z.id]!=="expanded").sort((a,b)=>a.priority-b.priority||cmp(a,b))){
  if(fits())break;
  if(mh(z)<=44&&mw(z)<=44)continue;
  collapsed.add(z.id);split=!!canSplit();
 }
 // Keep a viable split even if vertical scrolling is necessary; fall back to stack when width cannot fit.
 const target=Math.max(h,needed(split)),boxes=[];
 const addStack=(arr,x,y,cw,available,expand)=>{
  const heights=arr.map(mh);let extra=Math.max(0,available-sum(arr));
  for(const {z,i} of arr.map((z,i)=>({z,i})).sort((a,b)=>b.z.priority-a.z.priority||cmp(a.z,b.z))){
   if(c(z))continue;
   const want=Math.max(heights[i],Math.min(z.maxHeight??Infinity,z.preferredHeight??heights[i]));
   const a=Math.min(extra,want-heights[i]);heights[i]+=a;extra-=a;
  }
  if(expand){const i=arr.indexOf(primary)>=0?arr.indexOf(primary):arr.findIndex(z=>z.id===profile.growSide);if(i>=0&&!c(arr[i]))heights[i]+=Math.min(extra,Math.max(0,(arr[i].maxHeight??Infinity)-heights[i]));}
  for(let i=0;i<arr.length;i++){
   const z=arr[i],bh=heights[i];let bw=c(z)?cw:Math.min(cw,z.maxWidth??cw),ah=bh;
   if(z.aspectRatio&&!c(z)){const fw=Math.min(bw,bh*z.aspectRatio),fh=fw/z.aspectRatio;if(fw>=Math.min(z.minWidth,cw)&&fh>=Math.min(z.minHeight,bh)){bw=fw;ah=fh;}}
   // A zero max size is a valid explicit constraint, but still needs a grid cell.
   bw=Math.max(.001,bw);ah=Math.max(.001,ah);
   boxes.push({id:z.id,x,y,width:bw,height:ah,collapsed:c(z),scroll:!c(z)&&z.minWidth>cw?"auto":z.scroll,constrained:!c(z)&&(bw<z.minWidth||ah<z.minHeight),label:z.label,canCollapse:z.collapsible});
   y+=bh+gap;
  }
 };
 const th=sum(top),bh=sum(bottom),middle=mid.length?target-th-bh-(top.length?gap:0)-(bottom.length?gap:0):0;
 if(top.length)addStack(top,0,0,w,th,false);
 let y=th+(top.length&&mid.length?gap:0);
 if(mid.length){
  if(split){const lo=Math.max(180,max(main)),hi=w-gap-Math.max(120,max(side)),sp=Math.max(0,...side.filter(z=>!c(z)).map(z=>z.preferredWidth??0)),mp=Math.max(0,...main.filter(z=>!c(z)).map(z=>z.preferredWidth??0)),a=Math.max(lo,Math.min(hi,mp||(sp?w-gap-sp:Math.round((w-gap)*(profile.mainRatio??.64)))));
   addStack(main,0,y,a,middle,true);addStack(side,a+gap,y,w-gap-a,middle,true);
  }else addStack(mid,0,y,w,middle,true);
  y+=middle+(bottom.length?gap:0);
 }else if(top.length&&bottom.length)y+=gap;
 if(bottom.length)addStack(bottom,0,y,w,bh,false);
 const xs=[...new Set([0,w,...boxes.flatMap(b=>[b.x,b.x+b.width])])].sort((a,b)=>a-b),ys=[...new Set([0,Math.max(target,...boxes.map(b=>b.y+b.height)),...boxes.flatMap(b=>[b.y,b.y+b.height])])].sort((a,b)=>a-b);
 for(const b of boxes){b.column=Object.freeze([xs.indexOf(b.x)+1,xs.indexOf(b.x+b.width)+1]);b.row=Object.freeze([ys.indexOf(b.y)+1,ys.indexOf(b.y+b.height)+1]);Object.freeze(b);}
 const tracks=a=>Object.freeze(a.slice(1).map((v,i)=>v-a[i]));
 return Object.freeze({width:w,height:ys.at(-1),mode:mode??null,kind:split?"split":"stack",gap,pageScroll:ys.at(-1)>h,boxes:Object.freeze(boxes),columns:tracks(xs),rows:tracks(ys),overlay:Object.freeze(overlay)});
}
