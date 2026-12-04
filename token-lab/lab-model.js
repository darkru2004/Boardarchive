export function createLabModel(){
 const definitions=[
  {type:'crew',artKey:'token-wood-worker',base:'round',tint:'none',kind:'miniature',label:'소방관',size:48,material:'plastic',fallback:{shape:'pawn',color:'#cf7445',glyph:'F'}},
  {type:'ruby',artKey:'token-chip-plastic',tint:'resource',kind:'chip',label:'루비 칩',size:38,material:'plastic',stack:'vertical',fallback:{shape:'circle',color:'#ad4348',glyph:'◆'}},
  {type:'mint',artKey:'token-wood-cube',tint:'resource',kind:'resource',label:'민트',size:36,material:'plastic',fallback:{shape:'square',color:'#5d9975',glyph:'M'}},
  {type:'worker',artKey:'token-wood-meeple',tint:'owner',base:'square',kind:'pawn',label:'일꾼',size:40,material:'wood',fallback:{shape:'pawn',color:'#4b81aa',glyph:'W'}},
  {type:'fire',artKey:'token-marker-target',tint:'resource',kind:'marker',label:'화재',size:32,material:'paper',fallback:{shape:'hex',color:'#b7762b',glyph:'!'}},
  {type:'truck',base:'hex',kind:'vehicle',label:'트럭',size:48,material:'metal',fallback:{shape:'square',color:'#606a96',glyph:'T'}}
 ];
 const modes=['single','vertical','fan','grid','compact'];
 const states=['normal','active','selected','locked','exhausted','injured','target','disabled','protected'];
 const bounded=(v,min,max,def)=>Number.isFinite(v)?Math.max(min,Math.min(max,Math.floor(v))):def;
 const reset=()=>({revision:0,layout:'vertical',qty:12,bank:8,player:2,capacity:6,mints:3,cargoExtra:2,owner:0,state:'normal',rotation:0,masked:true,stress:0,crewCell:0,truckCell:4,selected:null});
 const token=(id,type,quantity,location,extra={})=>({id,type,quantity,location,visibility:'public',...extra});
 const zone=(id,layout='single',extra={})=>({id,layout,...extra});
 function snapshot(s){
  const zones=[zone('gallery'),zone('stack',s.layout,{showEmpty:true}),zone('bank','vertical',{showEmpty:true,tray:'round'}),zone('player','vertical',{showEmpty:true,tray:'rect'}),zone('cargo','slots',{capacity:s.capacity,tray:'slot'}),zone('privacy'),zone('stress','grid')];
  const board=(cell)=>({boardId:'lab-map',x:55+(cell%5)*100,y:55+Math.floor(cell/5)*100});
  const tokens=definitions.map((d,i)=>token('sample-'+d.type,d.type,1,{zoneId:'gallery',slot:i},{owner:s.owner,states:s.state==='normal'?[]:[s.state],rotation:s.rotation,interactive:true}));
  tokens.push(token('stack','ruby',s.qty,{zoneId:'stack'},{interactive:true}),token('bank','ruby',s.bank,{zoneId:'bank'},{interactive:true}),token('player','ruby',s.player,{zoneId:'player'},{owner:0,interactive:true}));
  tokens.push(token('cargo-mint','mint',s.mints,{zoneId:'cargo',slot:0},{owner:0}),token('cargo-ruby','ruby',s.cargoExtra,{zoneId:'cargo',slot:s.mints},{owner:0}));
  if(s.masked)tokens.push({id:'private-display',visibility:'masked',quantity:null,location:{zoneId:'privacy',slot:0}});
  else tokens.push(token('private-display','ruby',4,{zoneId:'privacy'},{owner:1}));
  tokens.push(token('crew-map','crew',1,board(s.crewCell),{owner:0,interactive:true}),token('truck-map','truck',1,board(s.truckCell),{owner:1,rotation:s.rotation,interactive:true}));
  for(const i of [2,7])tokens.push(token('fire-'+i,'fire',1,board(i)));
  for(let i=0;i<s.stress;i++)tokens.push(token('load-'+i,definitions[i%6].type,i%3===0?1000:1,{zoneId:'stress',slot:i}));
  return {revision:s.revision,zones,tokens};
 }
 function action(s,a){
  let n={...s},events=[],animate=false,notice='';
  const num=(key,min,max)=>{n[key]=bounded(a.value,min,max,s[key]);};
  const event=(kind,type,quantity,from,to)=>{events.push({id:'lab-'+(s.revision+1)+'-'+events.length,kind,type,quantity,...(from?{from}:{}),...(to?{to}:{})});animate=true;};
  switch(a.kind){
   case 'layout':if(modes.includes(a.value))n.layout=a.value;break;
   case 'qty':num('qty',0,1000);break;
   case 'capacity':num('capacity',0,48);break;
   case 'mints':num('mints',0,16);break;
   case 'cargoExtra':num('cargoExtra',0,16);break;
   case 'owner':num('owner',0,5);break;
   case 'rotation':num('rotation',-180,180);break;
   case 'state':if(states.includes(a.value))n.state=a.value;break;
   case 'masked':n.masked=!!a.value;break;
   case 'stress':num('stress',0,300);break;
   case 'take':{const q=Math.min(s.bank,a.value===3?3:1);if(!q){notice='공급처가 비어 있음';break;}n.bank-=q;n.player+=q;event('transfer','ruby',q,'bank','player');break;}
   case 'return':if(s.player){n.player--;n.bank++;event('transfer','ruby',1,'player','bank');}else notice='반환할 자원 없음';break;
   case 'gain':if(s.player<1000){n.player++;event('gain','ruby',1,null,'player');}break;
   case 'consume':if(s.player){n.player--;event('consume','ruby',1,'player',null);}else notice='소비할 자원 없음';break;
   case 'move':{const k=a.tokenId==='truck-map'?'truckCell':'crewCell',id=k==='truckCell'?'truck-map':'crew-map',type=k==='truckCell'?'truck':'crew';let cell=bounded(a.cell,0,9,s[k]);if(cell!==s[k]){n[k]=cell;event('move',type,1,id,id);}break;}
   case 'gap':n.bank+=1;event('gain','ruby',1,null,'bank');break;
   default:return {state:s,events:[],animate:false,notice:'알 수 없는 동작'};
  }
  if(Object.keys(n).every(k=>n[k]===s[k]))return {state:s,events:[],animate:false,notice:notice||'변화 없음'};
  n.revision=s.revision+(a.kind==='gap'?2:1);
  return {state:n,events,animate,notice:notice||a.kind};
 }
 return {definitions,modes,states,reset,snapshot,action};
}
export const labModel=createLabModel();
