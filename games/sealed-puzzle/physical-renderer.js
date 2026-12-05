// Actual SVG shapes, not hidden answer cards. Paper, optical sheet, cut-out stencil, folds and fragments.
import {rect,maskPath,foldMatrix,HOLES} from './transforms.js';
const NS='http://www.w3.org/2000/svg';
const make=(doc,tag,attrs={},text)=>{const e=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e;};
const add=(doc,g,t,a,text)=>{const n=make(doc,t,a,text);g.append(n);return n;};
const frames={a:'frame-item',b:'frame-clue',c:'frame-device',d:'frame-event'};
function face(doc,c,theme,asset,side){
 const g=make(doc,'g'),paper=theme==='noir'?'#d9d8ce':'#f1e3be',ink=theme==='noir'?'#333b40':'#57472f';
 const put=(t,a,text)=>add(doc,g,t,a,text);
 if(c.mode==='mask'){
  put('path',{d:maskPath(),fill:theme==='noir'?'#343c40':'#695432','fill-rule':'evenodd',stroke:'#aa976b','stroke-width':3});
  for(const [x,y,w,h] of HOLES)put('rect',{x,y,width:w,height:h,fill:'none',stroke:'#d1be87','stroke-width':2});
  put('text',{x:150,y:25,'text-anchor':'middle',fill:'#fff0cf','font-size':15},'STENCIL');
  return g;
 }
 if(c.mode==='paper'){
  put('rect',{x:0,y:0,width:300,height:420,rx:9,fill:paper});
  if(asset)put('image',{href:asset,x:0,y:0,width:300,height:420,preserveAspectRatio:'none',opacity:.65});
  put('rect',{x:12,y:12,width:276,height:396,rx:6,fill:'none',stroke:ink,'stroke-width':2});
  put('rect',{x:29,y:39,width:242,height:330,rx:4,fill:paper,opacity:.92});
 }else{
  put('rect',{x:2,y:2,width:296,height:416,rx:7,fill:'#9fd7dc','fill-opacity':.10,stroke:'#a6d2d0','stroke-width':4});
  for(const [x,y] of [[15,15],[285,15],[15,405],[285,405]])put('path',{d:'M'+(x-7)+' '+y+'h14 M'+x+' '+(y-7)+'v14',stroke:'#def6eb','stroke-width':2});
 }
 const line=c.mode==='transparent'?'#233c51':ink;
 if(side==='back'){
  put('path',{d:'M46 75H125V130H220V185H165V255H260V340H90V292H43',fill:'none',stroke:line,'stroke-width':7,'stroke-linejoin':'round'});
  put('circle',{cx:46,cy:75,r:8,fill:'#a45e45'});put('circle',{cx:43,cy:292,r:8,fill:'#587b70'});
  put('text',{x:150,y:385,'text-anchor':'middle',fill:line,'font-size':20},'BACK '+c.base.toUpperCase());
 }else{
  if(c.base==='a'){put('path',{d:'M60 220A90 90 0 0 1 240 220 M60 220H110 M190 220H240',fill:'none',stroke:line,'stroke-width':8});put('circle',{cx:76,cy:79,r:13,fill:'#a45e45'});}
  if(c.base==='b'){put('path',{d:'M60 220A90 90 0 0 0 240 220 M110 220H190',fill:'none',stroke:line,'stroke-width':8});put('path',{d:'M150 82L162 111 194 111 170 132 178 163 150 145 122 163 130 132 106 111 138 111Z',fill:'#aa8b48',stroke:line,'stroke-width':3});}
  if(c.base==='c'){for(let j=0;j<4;j++)for(let i=0;i<3;i++){put('rect',{x:48+i*68,y:57+j*80,width:64,height:75,fill:c.mode==='transparent'?'none':paper,stroke:line,'stroke-width':1.5});put('text',{x:80+i*68,y:103+j*80,'text-anchor':'middle',fill:line,'font-size':25},String(j*3+i+1));}}
  if(c.base==='d'){put('path',{d:'M65 65H240V150H145V245H250V355H50V285H95',fill:'none',stroke:line,'stroke-width':6});put('path',{d:'M95 285L82 275V295Z',fill:line});}
  put('text',{x:150,y:397,'text-anchor':'middle',fill:line,'font-size':20,'font-weight':700},c.base.toUpperCase());
 }
 return g;
}
export function createPhysicalFace(doc,c,theme,acquire){
 const [x,y,w,h]=rect(c),svg=make(doc,'svg',{viewBox:[x,y,w,h].join(' '),width:'100%',height:'100%',preserveAspectRatio:'none','aria-hidden':'true'});
 const side=c.fold==='none'?c.face:c.face==='front'?'back':'front';
 const lease=c.mode==='paper'?acquire?.({group:side==='back'?'back':frames[c.base],slot:1}):null;
 const g=face(doc,c,theme,lease?.url,side);
 if(c.fold!=='none')g.setAttribute('transform',foldMatrix(c.fold));
 svg.append(g);
 return {node:svg,dispose:()=>lease?.release()};
}
