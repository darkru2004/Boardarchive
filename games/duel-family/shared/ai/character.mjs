// Game-local strategy preferences. Canonical character skill/personality values remain in the host.
const rows={
 rapi:['builder','tactician'],edel:['aggressor','tactician'],yuno:['aggressor','aggressor'],yukiteru:['builder','balanced'],scarlet:['opportunist','opportunist'],frieren:['collector','collector'],fern:['tactician','builder'],stark:['balanced','balanced'],levi:['tactician','tactician'],eren:['aggressor','aggressor'],mikasa:['tactician','balanced'],erwin:['opportunist','tactician'],shinchan:['opportunist','opportunist'],chiikawa:['builder','builder'],hachiware:['collector','collector'],usagi:['aggressor','opportunist'],yunseo:['balanced','balanced'],hitori:['builder','tactician'],ryo:['collector','opportunist'],kita:['balanced','collector']
};
export const characterIds=Object.freeze(Object.keys(rows));
export function profileFor(kind,id){return rows[id]?.[kind==='seven'?0:1]??'balanced';}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const axis=(t,k,d=5)=>Number.isFinite(t?.[k])?clamp(t[k],0,10):d;
// Only perception/choice breadth and style change, never legal actions or information.
export function policyFor(traits){
 if(!traits||!Number.isFinite(traits.skill))return null;
 const skill=clamp(traits.skill,1,10),risk=axis(traits,'risk'),aggression=axis(traits,'aggression'),patience=axis(traits,'patience');
 return {skill,level:skill<=3?'easy':'normal',marginScale:1.05+(5-skill)*.16,riskShift:(risk-5)*.055,denyScale:.7+aggression*.06,patienceScale:.65+patience*.07,urgentTolerance:skill<=3?.8:skill<=5?.35:.15,choiceCap:skill<=3?5:4};
}
