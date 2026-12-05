// SDK data adapter: pure public view in, presentation snapshots out.
import core from './draftosaurus-rules.js';
export function tokenSnapshot(view,seat,shown,revision,interactive){
 const p=view.parks[shown],tokens=[],add=(id,anchor,click=false)=>{if(id)tokens.push({id,type:core.sp(id),quantity:1,location:{boardId:'park',anchorId:anchor},visibility:'public',states:[],interactive:click});};
 const moving=shown===seat&&view.phase==='quarantine'&&!view.ready[seat];
 for(const [key,ids] of Object.entries(p.areas))ids.forEach((id,i)=>{if(!(moving&&key==='quarantine'))add(id,key==='pyramid'?key+':'+i:key)});
 for(const [key,id] of Object.entries(p.mountains))add(id,key);
 for(const [id,pos] of Object.entries(p.marine))add(id,pos===0?'river':'marine:'+pos);
 if(shown===seat){
  const ids=view.phase==='quarantine'?(moving?p.areas.quarantine:[]):view.hand;
  ids.forEach((id,i)=>add(id,'hand:'+i,!!interactive&&!view.ready[seat]&&view.phase!=='done'));
 }
 return {revision,zones:[],tokens};
}
export const faceLabels=['숲','초원','좌','우','빈','T×'];
export function diceSpec(view){const i=core.faces.indexOf(view.die);if(i<0)return [];return [{id:'placement',type:'d6',labels:faceLabels.slice(),faceIndex:i,result:faceLabels[i],style:'number',color:'#f0e4c7',ink:'#234033'}];}
