// UNO family artwork: presentation only. No card identities or rules are changed.
// Blank card frames and pictograms are composed by CardKit. Static numbers/labels
// remain font-rendered. All variants use a common back within their own deck.
export const UNO_PALETTE=Object.freeze({red:['#c32536','#ef5360'],yellow:['#b77a05','#f7c63e'],green:['#087247','#41b77c'],blue:['#174c9a','#4e94e5'],wild:['#161c2a','#485363']});
const ink='#17202f',paper='#fff6df';
const svg=(w,h,body)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>';
const path=(d,stroke=ink,width=6,fill='none')=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"/>';
const rect=(x,y,w,h,fill,rx=5,stroke='none',sw=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const circ=(x,y,r,fill,stroke='none',sw=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const ellipse=(x,y,rx,ry,fill,rotation=0)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" transform="rotate('+rotation+' '+x+' '+y+')"/>';
const four=(x=50,y=50,r=33)=>['#d53746','#edba35','#27885b','#397ad3'].map((c,i)=>{const a=i*Math.PI/2,b=a+Math.PI/2;return '<path d="M'+x+' '+y+' L'+(x+r*Math.cos(a))+' '+(y+r*Math.sin(a))+' A'+r+' '+r+' 0 0 1 '+(x+r*Math.cos(b))+' '+(y+r*Math.sin(b))+' Z" fill="'+c+'"/>';}).join('');
const arrow=(x1=15,y1=50,x2=85,y2=50,col=ink)=>{const a=Math.atan2(y2-y1,x2-x1),d=15;return path('M'+x1+' '+y1+' L'+x2+' '+y2,col,8)+path('M'+(x2-d*Math.cos(a-.6))+' '+(y2-d*Math.sin(a-.6))+' L'+x2+' '+y2+' L'+(x2-d*Math.cos(a+.6))+' '+(y2-d*Math.sin(a+.6)),col,8);};
const cards=(x=24,y=20,color=ink)=>rect(x+13,y-7,35,51,paper,4,color,4)+rect(x,y+5,35,51,paper,4,color,4);
const stop=(x=50,y=50,r=29)=>circ(x,y,r,'none',ink,8)+path('M'+(x-r*.68)+' '+(y+r*.68)+' L'+(x+r*.68)+' '+(y-r*.68),ink,8);
const shield=(fill='#e4b649')=>path('M50 9 L83 23 V49 Q80 76 50 91 Q20 76 17 49 V23 Z',ink,5,fill);
const eye=()=>path('M8 50 Q50 0 92 50 Q50 100 8 50 Z',ink,5,paper)+circ(50,50,16,ink)+circ(45,45,5,'#fff');
const swap=()=>arrow(14,32,86,32)+arrow(86,68,14,68);
const recycle=()=>path('M80 38 A33 33 0 1 0 77 75',ink,8)+path('M79 14 L80 38 L56 34',ink,8);
const target=()=>circ(50,50,35,'none',ink,5)+circ(50,50,20,'none',ink,5)+circ(50,50,6,ink)+path('M50 4 V20 M50 80 V96 M4 50 H20 M80 50 H96',ink,4);
const burst=()=>path('M50 4 L61 31 L89 18 L75 44 L96 57 L68 65 L72 94 L49 76 L26 94 L31 66 L4 57 L26 44 L11 18 L39 31 Z',ink,4,'#f5c14e');
const hand=()=>cards(19,24)+path('M15 76 Q50 90 85 76',ink,5);
const discard=()=>cards(23,17)+arrow(50,65,50,91);
const bolt=()=>path('M55 5 L20 57 H48 L38 95 L80 39 H52 Z',ink,4,'#edbd45');
const chevron=(x=16)=>path('M'+x+' 20 L'+(x+28)+' 50 L'+x+' 80',ink,11);
const reverse=()=>swap();
const cross=()=>path('M25 25 L75 75 M25 75 L75 25','#d53746',10);
const check=()=>path('M28 49 L43 66 L74 34',ink,9);
const art={
 skip:()=>stop(), reverse, draw2:()=>cards(), draw4:()=>cards(), wild:()=>four(), wild4:()=>cards(),
 stack1:()=>cards(25,17)+arrow(50,70,50,91),stack2:()=>cards(19,18)+arrow(50,72,50,94),wildStack3:()=>cards(18,18)+arrow(50,72,50,94),
 wildStackNumber:()=>cards(24,20)+circ(76,75,17,'#e4b649',ink,4),
 reverseDraw2:()=>cards(24,18)+arrow(83,79,16,79),reverseSkip:()=>arrow(86,22,14,22)+stop(50,61,24),
 wildPowerReverse:()=>reverse()+bolt(),wildNoU:()=>shield('#edbe4d')+path('M73 50 H29 L44 35 M29 50 L44 65',ink,6),
 swap1:()=>rect(9,17,28,40,paper,4,ink,4)+rect(63,43,28,40,paper,4,ink,4)+arrow(20,77,61,77)+arrow(81,23,39,23),
 refreshHand:()=>cards(22,20)+path('M87 50 A37 37 0 1 1 53 12',ink,5)+path('M75 31 L87 50 L68 58',ink,5),
 wildForceTrade:()=>cards(5,20)+cards(53,31)+arrow(81,13,22,13),wildPassHands:()=>recycle()+cards(25,24),
 wildDoubleSpeed:()=>chevron(15)+chevron(51),
 revealHands:eye,wildPassColor:()=>four(40,45,30)+arrow(16,82,84,82),
 trickWild:()=>circ(50,50,35,'#d9e6b4',ink,5)+path('M30 35 Q37 26 44 35 M56 35 Q63 26 70 35 M27 59 Q50 84 73 59',ink,6),
 wildColorChallenge:()=>four(50,50,34)+circ(50,50,19,paper,ink,3)+path('M44 45 Q45 34 56 39 Q65 48 52 55 V61',ink,5)+circ(52,70,3,ink),
 wildBlock:()=>shield()+cross(),wildBlockRebound:()=>shield()+arrow(74,50,26,50),
 wildBlockDeflect:()=>shield()+path('M25 69 Q52 67 72 30 M55 34 L72 30 L76 49',ink,7),
 wildRedirect:()=>target()+arrow(15,83,76,25),
 wildDraw2:()=>cards(),wildDraw4:()=>cards(),wildSkip:()=>stop(),wildSkip2:()=>stop(30,50,23)+stop(70,50,23),wildReverse:reverse,
 wildTargetDraw2:()=>target()+rect(62,62,26,32,paper,3,ink,3),wildForcedSwap:()=>swap()+cards(29,30),
 skipEveryone:()=>stop(50,50,28)+[0,1,2,3,4,5].map(i=>circ(50+43*Math.cos(i*Math.PI/3),50+43*Math.sin(i*Math.PI/3),4,ink)).join(''),
 discardAll:discard,wildReverseDraw4:()=>cards(25,17)+arrow(83,80,17,80),
 wildColorRoulette:()=>four(50,50,34)+circ(50,50,6,paper,ink,3)+path('M50 7 L42 23 H58 Z',ink,3,ink),
 wildDraw6:()=>cards(),wildDraw10:()=>cards(),wildDiscardAll:()=>four(50,39,25)+arrow(50,64,50,91),
 wildReverseDraw8:()=>cards(25,17)+arrow(83,80,17,80),wildFinalAttack:()=>burst()+target(),
 wildSuddenDeath:()=>burst()+path('M53 21 L34 54 H50 L43 79 L69 44 H54 Z',ink,4,ink),doubleDraw2:()=>cards(4,21)+cards(50,28),
 'mark-spin':()=>recycle(),'mark-speed':()=>chevron(15)+chevron(51),'mark-replay':()=>arrow(16,50,84,50)+path('M26 15 V85',ink,5)
};
export const UNO_ART_KINDS=Object.freeze(Object.keys(art));
export function frameSVG(color){
 const [dark,light]=UNO_PALETTE[color]||UNO_PALETTE.wild;
 const border=rect(0,0,100,140,'#fffaf0',8)+rect(4,4,92,132,dark,5);
 const gradient='<defs><linearGradient id="face" x2="1" y2="1"><stop stop-color="'+light+'"/><stop offset="1" stop-color="'+dark+'"/></linearGradient></defs>';
 const base=rect(6,6,88,128,'url(#face)',4)+ellipse(50,68,34,49,paper,28);
 const motif=color==='wild'?'<g transform="translate(50 68) rotate(28) scale(.7 1.02) translate(-50 -50)" opacity=".24">'+four(50,50,43)+'</g>':'';
 return svg(100,140,gradient+border+base+motif+path('M7 28 L32 7 M68 133 L93 112','#ffffff',.8));
}
const BACK_COLORS={classic:['#b22637','#291d28'],'all-wild':['#e5aa29','#302945'],mercy:['#d24942','#1c1c24'],spin:['#3d9bc2','#122c47'],golf:['#68b56e','#16462d']};
export function backSVG(kind){
 const [accent,dark]=BACK_COLORS[kind]||BACK_COLORS.classic;
 let design=kind==='spin'?recycle():kind==='mercy'?shield(accent):kind==='all-wild'?four():kind==='golf'?rect(16,22,68,56,'#e3f2d8',10)+path('M16 50 H84 M39 22 V78 M61 22 V78',dark,5):ellipse(50,50,29,35,accent,28)+[0,1,2].map((i)=>circ(50,35+i*15,5,'#ffe8a0')).join('');
 return svg(100,140,rect(0,0,100,140,'#fff8e9',8)+rect(4,4,92,132,dark,5)+ellipse(50,70,33,50,accent,28)+ellipse(50,70,28,42,dark,28)+'<g transform="translate(18 36) scale(.64 .68)">'+design+'</g>'+path('M13 27 L27 13 M73 127 L87 113',accent,3));
}
export function iconSVG(kind){return art[kind]?svg(100,100,art[kind]()):null;}
export function coinSVG(side){
 const spent=side==='spent',fill=spent?'#777d87':side==='mercy'?'#cba35a':'#bc4a4c';
 return svg(100,100,circ(50,50,48,'#241c18')+circ(50,50,44,fill,'#f2d29d',3)+circ(50,50,36,'none','#f5dfb0',2)+Array.from({length:16},(_,i)=>{const a=i*Math.PI/8;return circ(50+40*Math.cos(a),50+40*Math.sin(a),1.4,'#fff0c9');}).join('')+'<g transform="translate(16 16) scale(.68)">'+(spent?check():side==='mercy'?shield('#f7df9a')+check():burst()+bolt())+'</g>');
}
const WHEEL_KEYS=['almost','number','color','red','blue','trade','show','war','race'];
const WHEEL_COLORS=['#e3ac37','#3274c6','#218957','#cf3c45','#3776ce','#8b62a9','#c28a44','#bd5352','#269587'];
export function wheelSVG(selected){
 const cx=120,cy=120,r=110,step=2*Math.PI/9,start=-Math.PI/2-step/2;
 const icons=[discard,cards,()=>four(),()=>circ(50,50,31,'#d53746',ink,5),()=>circ(50,50,31,'#397ad3',ink,5),swap,eye,burst,recycle];
 let parts=circ(cx,cy,118,'#1d222c')+circ(cx,cy,114,'#ecd398');
 for(let i=0;i<9;i++){
  const a=start+i*step,b=a+step,m=(a+b)/2,x=cx+78*Math.cos(m),y=cy+78*Math.sin(m);
  parts+='<path d="M120 120 L'+(cx+r*Math.cos(a))+' '+(cy+r*Math.sin(a))+' A'+r+' '+r+' 0 0 1 '+(cx+r*Math.cos(b))+' '+(cy+r*Math.sin(b))+' Z" fill="'+WHEEL_COLORS[i]+'" stroke="'+(selected===WHEEL_KEYS[i]?'#fff8da':'#292934')+'" stroke-width="'+(selected===WHEEL_KEYS[i]?5:1.8)+'"/>';
  parts+=circ(x,y,19,paper)+'<g transform="translate('+(x-14)+' '+(y-14)+') scale(.28)">'+icons[i]()+'</g>';
 }
 parts+=circ(cx,cy,26,'#252936','#e9c667',3)+circ(cx,cy,9,'#ecc366');
 if(selected){const i=WHEEL_KEYS.indexOf(selected);if(i>=0){const a=start+(i+.5)*step;parts+='<g transform="rotate('+((a+Math.PI/2)*180/Math.PI)+' 120 120)">'+path('M120 13 L109 33 H131 Z','#252936',2,'#fff7d5')+'</g>';}}
 return svg(240,240,parts);
}
// Resolve user-installed slots first; otherwise use the built-in vector assets.
// Object URLs are scoped to a mount and revoked only after CardKit/token disposal.
// A compact copy of the approved PNG sprite sheet is the offline fallback.
// All printed glyphs are image components; no SVG text or font-based attack value.
const GLYPH_ATLAS='data:image/png;base64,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';
export const unoGlyphSlot=c=>'num-'+(c==='+'?'plus':c==='×'?'times':c);
export function unoGlyphMarkup(value,x,y,w,h,lookup=()=>null){
 const chars=[...String(value)];if(!chars.length||!chars.every(c=>/^[0-9+×]$/.test(c)))return '';
 const cell=Math.min(h,w/(1+(chars.length-1)*.82)),step=cell*.82;
 const left=x+(w-cell-step*(chars.length-1))/2,top=y+(h-cell)/2;
 return chars.map((c,i)=>{
  const px=left+i*step,src=lookup(unoGlyphSlot(c));
  if(typeof src==='string'&&/^(?:blob:|data:image\/(?:png|jpeg|webp);base64,)/.test(src)){
   const safe=src.replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]));
   return '<image href="'+safe+'" x="'+px+'" y="'+top+'" width="'+cell+'" height="'+cell+'" preserveAspectRatio="xMidYMid meet"/>';
  }
  const n=c==='+'?10:c==='×'?11:Number(c);
  return '<svg x="'+px+'" y="'+top+'" width="'+cell+'" height="'+cell+'" viewBox="'+(n%4*48)+' '+(Math.floor(n/4)*48)+' 48 48" overflow="hidden"><image href="'+GLYPH_ATLAS+'" width="192" height="144"/></svg>';
 }).join('');
}
export function createUnoFamilyArt(ctx,kind,win){
 const urls=new Map(),U=win?.URL,B=win?.Blob;
 function make(key,xml){if(!xml||!U?.createObjectURL||!B)return null;if(!urls.has(key))urls.set(key,U.createObjectURL(new B([xml],{type:'image/svg+xml'})));return urls.get(key);}
 function user(group){try{return ctx.artAt?.(group)?.[0]||ctx.art?.(group)?.[0]||null;}catch{return null;}}
 function resolve(group){
  const installed=user(group);if(installed)return installed;
  if(group.startsWith('glyph-')){
   const value=group.slice(6);
   if(!/^[0-9+×]{1,3}$/.test(value))return null;
   if(value.length===1){const png=user(unoGlyphSlot(value));if(png)return png;}
   return make(group,svg(100,100,unoGlyphMarkup(value,0,0,100,100,user)));
  }
  if(group==='back')return make('back:'+kind,backSVG(kind));
  if(group.startsWith('frame-'))return make(group,frameSVG(group.slice(6)));
  if(group.startsWith('icon-'))return make(group,iconSVG(group.slice(5)));
  if(group.startsWith('coin-'))return make(group,coinSVG(group.slice(5)));
  if(group==='wheel')return make(group,wheelSVG(null));
  return null;
 }
 return {resolve,wheel:selected=>selected?make('wheel:'+selected,wheelSVG(selected)):resolve('wheel'),dispose(){for(const u of urls.values())U?.revokeObjectURL?.(u);urls.clear();}};
}
