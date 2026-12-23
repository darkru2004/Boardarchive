import core from '../games/draftosaurus/draftosaurus-rules.js';
const fixtures=(core)=>{
 let checks=0;const a=(x,msg)=>{if(!x)throw Error(msg);checks++};
 let s=core.newGame({count:3,aerial:true,aerialSide:'a',seed:1});s.hands[0]=['7:0'];const opt=()=>core.choices(s,0).filter(x=>x.area.startsWith('m:'));const areas=()=>[...new Set(opt().map(x=>x.area))].sort();
 a(areas().join()==='m:0:0,m:0:1','A first mountain');s.parks[0].mountains={'m:0:1':'7:1'};a(areas().join()==='m:0:0,m:1:0,m:1:1','A second mountain');s.parks[0].mountains['m:1:1']='7:2';a(areas().includes('m:2:0'),'A final mountain');
 s=core.newGame({count:3,aerial:true,aerialSide:'b',seed:1});s.hands[0]=['7:0'];a(areas().join()==='m:0:0','B first mountain');s.parks[0].mountains={'m:0:0':'7:1','m:1:2':'7:2'};a(!areas().includes('m:2:0'),'B 2b must not unlock 3a');s.parks[0].mountains['m:1:1']='7:3';a(areas().includes('m:2:0'),'B 2a unlocks 3a');
 for(const type of [0,5]){s=core.newGame({count:3,marina:true,marinaSide:'straight',seed:4});s.hands[0]=[type+':0'];s.parks[0].marine={'6:0':0,'6:1':0};const opts=core.choices(s,0);a(opts.some(x=>x.moves.length===2&&x.moves.every(m=>m.to===1)),'dual species bridge');a(opts.some(x=>x.moves.length===0),'optional bridge');a(opts.some(x=>x.moves.length===1),'subset bridge');}
 s=core.newGame({count:3,marina:true,marinaSide:'fork',seed:4});s.parks[0].marine={'6:0':1,'6:1':2,'6:2':6};a(core.score(s,0).detail.marina===14,'fork score 2+4+8');s.mode.marinaSide='straight';s.parks[0].marine={'6:0':1,'6:1':3,'6:2':5};a(core.score(s,0).detail.marina===11,'straight score 2+3+6');
 s=core.newGame({count:3,side:'winter',marina:true,seed:4});s.phase='quarantine';s.parks[0].areas.quarantine=['0:0'];s.parks[0].marine={'6:0':0};a(core.choices(s,0).some(x=>x.moves?.some(m=>m.to===1)),'quarantine bridge');
 s=core.newGame({count:3,aerial:true,seed:9});let v=core.viewFor(s,0);a(v.parks[1].eggs.every((x,i)=>x==='species:'+core.sp(s.parks[1].eggs[i])),'visible egg species');a(v.parks[0].eggs[0]===s.parks[0].eggs[0],'own egg id');
 s=core.newGame({count:3,seed:3,firstSeat:2});a(s.roller===2,'first seat option');
 return checks;
};
console.log('Draftosaurus precision fixtures: '+fixtures(core));
