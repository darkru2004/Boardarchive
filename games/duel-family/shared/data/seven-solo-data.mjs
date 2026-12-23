// Official solo P&P corrected English rules and designer's card sheet. Data only.
export const leaders=Object.freeze({
 caesar:{name:'카이사르',color:'purple',progress:['strategy'],extra:[],bonus:0},
 aristotle:{name:'아리스토텔레스',color:'grey',progress:['law','mathematics'],extra:['circle'],bonus:0},
 hammurabi:{name:'함무라비',color:'yellow',progress:['economy'],extra:['circle'],bonus:5},
 bilkis:{name:'빌키스',color:'brown',progress:['economy'],extra:['circle','triangle'],bonus:0},
 cleopatra:{name:'클레오파트라',color:'blue',progress:['philosophy','agriculture'],extra:['triangle'],bonus:0}
});
// Priority is read from arrow towards far end; right-to-left cards are reversed visually.
export const decisions=Object.freeze([
 ['right',['green','red','leader'],null],['left',['green','red','leader'],null],
 ['right',['green','red','leader'],null],['left',['red','green','leader'],null],
 ['right',['green','red','leader'],null],['left',['red','green','leader'],null],
 ['right',['red','green','leader'],null],['left',['red','green','leader'],null],
 ['right',['red','green','leader'],null],['left',['green','red','leader'],null],
 ['right',['leader','red','green'],'triangle'],['left',['leader','green','red'],'circle']
].map(([direction,priority,extra],i)=>Object.freeze({id:`decision-${i+1}`,direction,priority:Object.freeze(priority),extra})));
export function chooseSoloCard(leaderId,decision,slots){
 const leader=leaders[leaderId];if(!leader||!decisions.some(d=>d.id===decision.id))throw Error('INVALID_SOLO_DECISION');
 const eligible=slots.filter(s=>s.selectable&&s.face==='front');if(!eligible.length)throw Error('NO_AVAILABLE_SOLO_CARD');
 const ordered=eligible.slice().sort((a,b)=>(decision.direction==='right'?a.x-b.x:b.x-a.x)||a.row-b.row);
 for(const c of decision.priority){const found=ordered.find(s=>s.color===(c==='leader'?leader.color:c));if(found)return found.slotId;}
 return ordered[0].slotId;
}
export const leaderExtraTurn=(leaderId,decision)=>leaders[leaderId].extra.includes(decision.extra);
