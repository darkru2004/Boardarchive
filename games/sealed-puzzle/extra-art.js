import {rect,foldMatrix} from './transforms.js';
import {DATA} from './extra-puzzles.js';
const NS='http://www.w3.org/2000/svg';
const seg=[[0,0,50,0],[50,0,50,40],[50,40,50,80],[0,80,50,80],[0,40,0,80],[0,0,0,40],[0,40,50,40]],digits=[[0,1,2,3,4,5],[1,2],[0,1,6,4,3],[0,1,6,2,3],[5,6,1,2],[0,5,6,2,3],[0,5,6,4,2,3],[0,1,2],[0,1,2,3,4,5,6],[0,1,2,3,5,6]];
export function extraFace(doc,p,c,acquire){
 const [x,y,w,h]=rect(c),node=doc.createElementNS(NS,'svg');node.setAttribute('viewBox',[x,y,w,h].join(' '));node.setAttribute('width','100%');node.setAttribute('height','100%');node.setAttribute('preserveAspectRatio','none');node.setAttribute('aria-hidden','true');
 const el=(tag,attrs={},str,parent=node)=>{const n=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(str!==undefined)n.textContent=str;parent.append(n);return n;};
 const g=el('g'),ink='#38392e',gold='#a67f37',paper=p.theme==='noir'?'#e4e3d9':'#f2e5c7',d=DATA[p.id],base=c.base;
 const put=(tag,attrs,str,parent=g)=>el(tag,attrs,str,parent);
 const txt=(x,y,str,size=24,a={},parent=g)=>put('text',{x,y,'font-size':size,'font-family':'system-ui,sans-serif','text-anchor':'middle',fill:ink,...a},String(str),parent);
 const line=(x1,y1,x2,y2,a={},parent=g)=>put('line',{x1,y1,x2,y2,stroke:ink,'stroke-width':5,'stroke-linecap':'round',...a},undefined,parent);
 const circle=(x,y,r,a={},parent=g)=>put('circle',{cx:x,cy:y,r,fill:'none',stroke:ink,'stroke-width':2,...a},undefined,parent);
 const digit=(n,x,y,filter=()=>true,color=ink,parent=g)=>{for(const i of digits[+n])if(filter(i)){const [a,b,e,f]=seg[i];line(x-25+a,y+b,x-25+e,y+f,{stroke:color,'stroke-width':8},parent);}};
 const tri=(x,y,parent=g)=>put('path',{d:'M'+x+' '+(y-11)+'l-10 20h20Z',fill:gold,stroke:'#473817','stroke-width':1},undefined,parent);
 const cell=i=>[70+(i%3)*80,90+Math.floor(i/3)*120];
 const grid=()=>d.grid.forEach((n,i)=>{const [x,y]=cell(i);put('rect',{x:x-32,y:y-32,width:64,height:64,rx:3,fill:'#f9f1df',stroke:'#ad9b72'});txt(x,y+12,n,38,{'font-weight':700});});
 const mask=holes=>{const path='M0 0H300V420H0Z '+holes.map(i=>{const [x,y]=cell(i);return 'M'+(x-26)+' '+(y-26)+'h52v52h-52Z';}).join(' ');put('path',{d:path,'fill-rule':'evenodd',fill:'#594c35',stroke:'#b49a61','stroke-width':2});};
 const title=t=>txt(150,31,t,17,{'font-weight':700});
 const back=c.fold==='none'?c.face==='back':c.face==='front';
 let lease=null;
 if(c.mode==='paper'){put('rect',{x:0,y:0,width:300,height:420,rx:3,fill:paper});lease=acquire?.({group:back?'back':'frame-clue',slot:1});if(lease)put('image',{href:lease.url,x:0,y:0,width:300,height:420,preserveAspectRatio:'none',opacity:.15});put('rect',{x:6,y:6,width:288,height:408,fill:'none',stroke:gold,'stroke-width':2});}
 if(c.mode==='transparent'&&!(p.id==='p10'&&base==='b'))put('rect',{x:2,y:2,width:296,height:416,rx:4,fill:'#a9e0e6','fill-opacity':.08,stroke:'#9cc6c6','stroke-width':3});
 switch(p.id){
 case 'p09':case 'p14':case 'p17':
  if(base==='a'){grid();tri(p.id==='p17'?100:25,24);if(p.id!=='p17')tri(275,394);}
  else{mask(p.id==='p14'?(base==='b'?d.holes1:d.holes2):d.holes);tri(p.id==='p17'?20:25,24);if(p.id!=='p17')tri(275,394);}break;
 case 'p10':
  if(base==='a'){put('rect',{x:15,y:35,width:270,height:350,fill:'#fff'});d.noise.split('').forEach((n,i)=>digit(n,150,65+i*110,()=>true,'#ff0000'));d.code.split('').forEach((n,i)=>digit(n,150,65+i*110,()=>true,'#007e90'));tri(25,20);}
  else{put('rect',{x:1,y:1,width:298,height:418,fill:'#ff0000'});put('rect',{x:2,y:2,width:296,height:416,fill:'none',stroke:'#b95243','stroke-width':4});tri(25,20);}break;
 case 'p11':{
  const marks={a:['▶','●'],c:['●','◆'],b:['◆','■']}[base];txt(28,60,marks[0],28);txt(272,60,marks[1],28);
  if(base==='a')digit(d.code[0],300,170);if(base==='c'){digit(d.code[0],0,170);digit(d.code[1],300,170);}if(base==='b')digit(d.code[1],0,170);
  line(10,170,290,170,{stroke:gold,'stroke-width':1,'stroke-dasharray':'5 8'});title('경계 인쇄');break;}
 case 'p12':
  if(base==='a'){title('필름 받침');tri(25,24);circle(150,210,117,{stroke:gold,'stroke-dasharray':'5 5'});txt(150,375,'▲ 표시 맞추기',19);}
  else{const face=put('g',back?{}:{transform:'matrix(-1 0 0 1 300 0)'});tri(25,24,face);d.code.split('').forEach((n,i)=>digit(n,150,65+i*110,()=>true,ink,face));}break;
 case 'p13':
  if(base==='a'){title('기록 카드');line(0,210,300,210,{stroke:gold,'stroke-width':2});d.code.split('').forEach((n,i)=>digit(n,65+i*85,170,k=>[2,3,4].includes(k)));}
  else if(!back){title('접을 수 있는 종이');line(10,210,290,210,{stroke:gold,'stroke-dasharray':'8 6'});txt(150,370,'아래 반을 위로',20);}
  else{const f=put('g',{transform:'matrix(1 0 0 -1 0 420)'});d.code.split('').forEach((n,i)=>digit(n,65+i*85,170,k=>[0,1,5,6].includes(k),ink,f));line(0,210,300,210,{stroke:gold,'stroke-width':2},f);}break;
 case 'p15':{
  const edges=d.edges[base],pts={N:[150,0],S:[150,420],W:[0,210],E:[300,210]},colors={circle:'#547fa6',star:'#ae743a',triangle:'#6e9468',diamond:'#ae6066'};
  for(const [dir,k] of Object.entries(edges)){const [x,y]=pts[dir],color=colors[k];if(k==='circle')circle(x,y,50,{fill:color,stroke:ink});else if(k==='diamond')put('path',{d:'M'+x+' '+(y-57)+'l57 57 -57 57 -57 -57Z',fill:color,stroke:ink});else if(k==='triangle')put('path',{d:'M'+x+' '+(y-55)+'l50 100h-100Z',fill:color,stroke:ink});else{let q=[];for(let i=0;i<10;i++){const r=i%2?24:53,ang=-Math.PI/2+i*Math.PI/5;q.push([x+r*Math.cos(ang),y+r*Math.sin(ang)].join(','));}put('polygon',{points:q.join(' '),fill:color,stroke:ink});}}
  const corner={a:[22,22],b:[278,22],c:[22,398],d:[278,398]}[base];circle(...corner,12,{fill:gold});break;}
 case 'p16':
  if(base==='a'){grid();tri(25,24);}
  else{tri(25,24);const pts=d.route.map(cell);put('polyline',{points:pts.map(v=>v.join(',')).join(' '),stroke:'#24535b','stroke-width':5,fill:'none','stroke-dasharray':'11 5'});pts.forEach(([x,y],i)=>{circle(x,y,32,{stroke:'#24535b','stroke-width':4});txt(x+38,y-30,String(i+1),18,{'font-weight':700});});}break;
 case 'p18':
  if(base==='a'){title('방향 명령');txt(150,95,'위에서 아래로',22);[['◆','→'],['▲','←'],['●','↓']].forEach(([s,arrow],i)=>{txt(100,165+i*80,s,38);txt(205,165+i*80,arrow,42);});}
  else{txt(150,260,d.symbols[base],64);put('path',{d:'M150 50L105 125H135V180H165V125H195Z',fill:'#557c72',stroke:ink,'stroke-width':3});txt(150,39,d.digits[base],32,{'font-weight':700});txt(150,380,'방향 카드',17);}break;
 case 'p19':
  if(base==='a'){title('측정 기록');d.lengths.forEach((n,i)=>{const y=100+i*110;line(45,y,45+n*30,y,{'stroke-width':9});circle(45,y,5,{fill:gold});});}
  else{line(45,50,45,370,{stroke:'#285964','stroke-width':3});for(let i=0;i<=7;i++){const x=45+i*30;line(x,55,x,365,{stroke:'#285964','stroke-width':1.5,'stroke-dasharray':i?'5 5':'none'});txt(x,43,i,18,{'font-weight':700});}}break;
 case 'p20':
  title('절단 기록');line(150,45,150,405,{stroke:gold,'stroke-width':2,'stroke-dasharray':'6 5'});d.code.split('').forEach((n,i)=>{digit(n,0,70+i*105);digit(n,300,70+i*105);});txt(75,390,'Ⅰ',25);txt(225,390,'Ⅱ',25);break;
 }
 if(c.fold!=='none')g.setAttribute('transform',foldMatrix(c.fold));
 return {node,dispose:()=>lease?.release()};
}
