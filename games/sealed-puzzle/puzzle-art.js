import {rect,foldMatrix} from './transforms.js';
import {DIGITS,OVERLAY,FOLD,TORN,DIAL,DIAL_ORDER,CHAIN,MAP,GRID,LOOKUP,CIPHER,TIMES} from './puzzles.js';
import {extraFace} from './extra-art.js';
const NS='http://www.w3.org/2000/svg';
const svg=(doc,tag,attrs={},text)=>{const n=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n;};
const SEG=[[0,0,50,0],[50,0,50,40],[50,40,50,80],[0,80,50,80],[0,40,0,80],[0,0,0,40],[0,40,50,40]];
const positions=[{x:150,y:70},{x:150,y:175},{x:150,y:280}];
const dialPos=[[150,80],[280,210],[150,340],[20,210]];
const glyphs={circle:'●',star:'★',moon:'☾',leaf:'◆',START:'▶',END:'■'};
export function puzzleFace(doc,p,c,acquire){
 if(p.id>='p09')return extraFace(doc,p,c,acquire);
 const [x,y,w,h]=rect(c),root=svg(doc,'svg',{viewBox:[x,y,w,h].join(' '),width:'100%',height:'100%',preserveAspectRatio:'none','aria-hidden':'true'});
 const g=svg(doc,'g'),paper=p.theme==='noir'?'#e0ded5':'#f2e5c7',ink=p.theme==='noir'?'#283338':'#4e3a26',gold='#a38143';
 root.append(g);
 const put=(tag,a,t,parent=g)=>{const n=svg(doc,tag,a,t);parent.append(n);return n;};
 const text=(x,y,t,size=23,extra={},parent=g)=>put('text',{x,y,'font-size':size,'font-family':'system-ui, sans-serif','text-anchor':'middle',fill:ink,...extra},t,parent);
 const line=(x1,y1,x2,y2,extra={},parent=g)=>put('line',{x1,y1,x2,y2,stroke:ink,'stroke-width':6,'stroke-linecap':'round',...extra},undefined,parent);
 const circle=(x,y,r,extra={},parent=g)=>put('circle',{cx:x,cy:y,r,fill:'none',stroke:ink,'stroke-width':2,...extra},undefined,parent);
 const digit=(n,x,y,filter=()=>true,parent=g)=>{for(const i of DIGITS[n])if(filter(i)){const [a,b,d,e]=SEG[i];line(x-25+a,y+b,x-25+d,y+e,{'stroke-width':8},parent);}};
 const side=c.fold==='none'?c.face:c.face==='front'?'back':'front';
 const optical=c.mode==='transparent';
 let lease=null;
 if(optical){put('rect',{x:2,y:2,width:296,height:416,rx:8,fill:'#b9e7e4','fill-opacity':.08,stroke:'#9dc8c6','stroke-width':3});}
 else {put('rect',{x:0,y:0,width:300,height:420,rx:4,fill:paper});
  lease=acquire?.({group:side==='back'?'back':'frame-clue',slot:1});
  if(lease)put('image',{href:lease.url,x:0,y:0,width:300,height:420,preserveAspectRatio:'none',opacity:.20});
  put('rect',{x:8,y:8,width:284,height:404,rx:3,fill:'none',stroke:gold,'stroke-width':2});
 }
 const anchor=(a,b)=>{circle(a,b,8,{stroke:gold,'stroke-width':3});line(a-13,b,a+13,b,{stroke:gold,'stroke-width':2});line(a,b-13,a,b+13,{stroke:gold,'stroke-width':2});};
 const title=t=>text(150,33,t,16,{'font-weight':700,'letter-spacing':1});
 if(p.id==='p01'){
  anchor(25,24);anchor(275,394);put('path',{d:'M15 45V15H45',fill:'none',stroke:gold,'stroke-width':5});
  OVERLAY.split('').forEach((n,i)=>digit(+n,150,positions[i].y,j=>c.base==='a'?j%2===0:j%2===1));
 }
 else if(p.id==='p02'){
  if(side==='front'){title('접는 선을 찾아라');line(150,45,150,395,{stroke:gold,'stroke-width':2,'stroke-dasharray':'8 7'});line(30,210,270,210,{stroke:gold,'stroke-width':2,'stroke-dasharray':'8 7'});text(75,83,'●',36);text(225,83,'○',36);text(150,390,'오른쪽에서 왼쪽으로',17);}
  else {const reflected=put('g',{transform:'matrix(-1 0 0 1 300 0)'});
   FOLD.split('').forEach((n,i)=>digit(+n,75,positions[i].y,()=>true,reflected));
   text(75,395,'접힌 면',15,{},reflected);
   text(75,90,'◆',30);text(75,220,'◇',30);text(75,350,'◆',30);
  }
 }
 else if(p.id==='p03'){
  title('복원 기록');put('path',{d:'M15 55L285 80 M15 165L285 146 M15 280L285 304 M15 390L285 372',stroke:gold,'stroke-width':2,fill:'none'});
  TORN.split('').forEach((n,i)=>digit(+n,150,positions[i].y));
  put('path',{d:'M150 0V420',stroke:gold,'stroke-width':1,'stroke-dasharray':'3 4'});
 }
 else if(p.id==='p04'){
  const pts={N:[150,0],E:[300,210],S:[150,420],W:[0,210]},ports=MAP[c.base],a=pts[ports[0]],b=pts[ports[1]];
  put('rect',{x:0,y:0,width:300,height:420,fill:'#d9e4bd'});
  for(const [x,y] of [[28,35],[250,70],[40,330],[255,365]]){put('path',{d:'M'+x+' '+(y-22)+'l-14 29h28Z',fill:'#638466'});}
  put('path',{d:'M'+a.join(' ')+' L150 210 L'+b.join(' '),stroke:'#876744','stroke-width':42,'stroke-linejoin':'round',fill:'none'});
  put('path',{d:'M'+a.join(' ')+' L150 210 L'+b.join(' '),stroke:'#eed9a0','stroke-width':32,'stroke-linejoin':'round',fill:'none'});
  if(c.base==='a'){circle(48,210,24,{fill:'#f3dc96',stroke:'#695434','stroke-width':4});text(48,218,'시작',14,{'font-weight':700});}
  if(c.base==='c'){circle(150,380,24,{fill:'#cfb464',stroke:'#695434','stroke-width':4});text(150,388,'도착',14,{'font-weight':700});}
 }
 else if(p.id==='p05'){
  if(c.base==='a'){circle(150,210,130,{stroke:gold,'stroke-width':5});circle(150,210,100,{stroke:gold,'stroke-width':2});for(let i=0;i<4;i++){const [x,y]=dialPos[i];text(x,y+8,String(DIAL[i]),26,{'font-weight':700});}
   text(235,185,'★',30,{fill:gold});circle(150,210,6,{fill:ink});}
  else {circle(150,210,96,{stroke:'#37605d','stroke-width':3});text(125,125,'★',30,{fill:gold});DIAL_ORDER.forEach((dir,i)=>{const [x,y]=dialPos[dir];const dx=x-150,dy=y-210;line(150+dx*.34,210+dy*.34,150+dx*.8,210+dy*.8,{stroke:'#244a4f','stroke-width':5});const [tx,ty]=[150+dx*.46,210+dy*.46];circle(tx,ty,15,{fill:'#e6f0d8',stroke:'#244a4f'});text(tx,ty+6,String(i+1),17,{'font-weight':700});});}
 }
 else if(p.id==='p06'){
  const data=CHAIN[c.base];if(side==='front'){title('연결 표식');line(10,210,290,210,{stroke:gold,'stroke-width':4});text(33,220,glyphs[data.left],34);text(267,220,glyphs[data.right],34);text(150,135,'앞면',24);text(150,315,'같은 표식끼리 연결',15);}
  else {title('뒷면');digit(data.digit,150,155);text(150,365,'위치를 바꾸지 말 것',15);}
 }
 else if(p.id==='p07'){
  title(c.base==='a'?'출입 기록':'진술 기록');if(c.base==='a'){text(150,90,'10:00 봉인',27);text(150,145,'10:20 해제',27);line(45,183,255,183,{stroke:gold,'stroke-width':2});text(150,225,'해제 전 실내 접근 불가',20);text(150,310,'시각 순서대로 진술을 배열',17);text(150,350,'불가능한 진술의 인장 확인',16);}
  else {const t=TIMES[c.base];text(150,100,t.name,30,{'font-weight':700});if(c.base==='b'){text(150,170,'10:15 문 앞 도착',22);}
   if(c.base==='c'){text(150,165,'나래보다 10분 전',21);text(150,200,'실내에서 사진 촬영',21);}
   if(c.base==='d'){text(150,165,'나래보다 10분 후',21);text(150,200,'실내에 들어감',21);}
   circle(150,310,43,{stroke:'#965342','stroke-width':4});text(150,323,t.seal,35,{fill:'#965342','font-weight':700});text(150,375,'진술 인장',15);}
 }
 else if(p.id==='p08'){
  title(c.base==='a'?'수신 전문':c.base==='b'?'좌표 해독표':'숫자 격자');
  if(side==='back'){text(150,220,'보관면',30);}
  else if(c.base==='a'){CIPHER.forEach((k,i)=>text(150,110+i*100,glyphs[k],58));}
  else if(c.base==='b'){Object.entries(LOOKUP).forEach(([k,[r,col]],i)=>{text(65,118+i*100,glyphs[k],42);text(190,118+i*100,r+'행 '+col+'열',24);});}
  else {for(let i=0;i<3;i++){text(93+i*77,88,String(i+1),22);text(28,143+i*77,String(i+1),22);}for(let r=0;r<3;r++)for(let col=0;col<3;col++){put('rect',{x:55+col*77,y:105+r*77,width:76,height:76,fill:'#d0cbbd',stroke:ink});text(93+col*77,151+r*77,String(GRID[r][col]),30);}}
 }
 if(c.fold!=='none')g.setAttribute('transform',foldMatrix(c.fold));
 return {node:root,dispose:()=>lease?.release()};
}
