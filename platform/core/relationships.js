// Player-to-character relationship progression, derived from actual completed records.
// Existing character-to-character relations and AI decision traits are read-only.
const TIERS=Object.freeze([
 {min:0,label:'미대면'},{min:1,label:'첫 만남'},{min:10,label:'낯익은 상대'},{min:25,label:'클럽 지인'},{min:50,label:'친숙한 멤버'},{min:80,label:'단골 파트너'},{min:100,label:'오랜 인연'}
].map(Object.freeze));
const num=x=>Number.isFinite(x)?Math.max(0,Math.floor(x)):0;
export function familiarity(profile){
 // Count each completed match once; cooperative success and variety are small bonuses.
 const played=num(profile.played),clears=num(profile.coop?.wins),titles=num(profile.gamesPlayed);
 const points=Math.min(100,played*2+clears*2+Math.min(titles,5)*2);
 let i=0;while(i+1<TIERS.length&&points>=TIERS[i+1].min)i++;
 const t=TIERS[i],next=TIERS[i+1]||null;
 return {points,label:t.label,level:i,next:next?.min??null,remaining:next?next.min-points:0};
}
export function rivalry(bucket){
 // User perspective. Ties are not decisive; cooperative/role results are not inputs.
 const wins=num(bucket?.behind),losses=num(bucket?.ahead),ties=num(bucket?.tied),decisive=wins+losses;
 const balance=decisive?Math.min(wins,losses)/decisive:0;
 const level=decisive>=12&&Math.min(wins,losses)>=4&&balance>=.35?3:decisive>=6&&Math.min(wins,losses)>=2&&balance>=.30?2:decisive>=3?1:0;
 const label=['아직 탐색 중','도전 상대','라이벌','숙명의 라이벌'][level];
 return {level,label,wins,losses,ties,decisive,balance,played:decisive+ties};
}
export function partnership(bucket){
 const played=num(bucket?.played),clears=num(bucket?.wins);
 const level=played>=10&&clears>=7?3:played>=5&&clears>=3?2:played>=1?1:0;
 return {level,label:['아직 협동 기록 없음','협동 동료','믿음직한 동료','베스트 파트너'][level],played,clears,clearRate:played?clears/played:null};
}
export function relationshipProfile(profile){
 const bond=familiarity(profile),rival=rivalry(profile.competitive),partner=partnership(profile.coop);
 const games=Object.entries(profile.byGame||{}).map(([id,g])=>({id,rival:rivalry(g.competitive),partner:partnership(g.coop)}));
 const rivalGames=games.filter(g=>g.rival.played>0).sort((a,b)=>b.rival.level-a.rival.level||Math.min(b.rival.wins,b.rival.losses)-Math.min(a.rival.wins,a.rival.losses)||b.rival.decisive-a.rival.decisive||a.id.localeCompare(b.id));
 const coopGames=games.filter(g=>g.partner.played>0).sort((a,b)=>b.partner.level-a.partner.level||b.partner.clears-a.partner.clears||b.partner.played-a.partner.played||a.id.localeCompare(b.id));
 return {bond,rival,partner,rivalGames,coopGames,played:profile.played,rolePlayed:num(profile.role?.played)};
}
export function clubRelationships(profiles,characters){
 const rows=characters.filter(c=>c.status!=='retired'&&Object.hasOwn(profiles,c.id)).map(c=>({id:c.id,...relationshipProfile(profiles[c.id])}));
 const familiar=rows.filter(r=>r.played>0).sort((a,b)=>b.bond.points-a.bond.points||b.played-a.played||a.id.localeCompare(b.id));
 const rivals=rows.filter(r=>r.rival.level>=2).sort((a,b)=>b.rival.level-a.rival.level||Math.min(b.rival.wins,b.rival.losses)-Math.min(a.rival.wins,a.rival.losses)||b.rival.decisive-a.rival.decisive||a.id.localeCompare(b.id));
 const partners=rows.filter(r=>r.partner.level>=2).sort((a,b)=>b.partner.level-a.partner.level||b.partner.clears-a.partner.clears||b.partner.played-a.partner.played||a.id.localeCompare(b.id));
 return {byId:Object.fromEntries(rows.map(r=>[r.id,r])),familiar:familiar[0]||null,rival:rivals[0]||null,partner:partners[0]||null};
}
