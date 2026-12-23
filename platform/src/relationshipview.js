import {h,avatar} from '../../sdk/src/ui.js';
import {relationshipProfile} from '../core/relationships.js';
const typeName={friend:'친구',ally:'동료',rival:'라이벌'};
const rate=x=>x===null?'기록 없음':(x*100).toFixed(1)+'%';
const meter=(points)=>h('div',{class:'dr-meter',role:'meter','aria-label':'친밀도','aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':points},h('i',{style:'width:'+points+'%'}));
const gameName=(app,id)=>(app.allGames||app.games).find(g=>g.id===id)?.name||id;
function selectCharacter(app,id,label,extra=null){
 return h('button',{class:'dr-person',type:'button','data-character':id,onclick:()=>{app.dexSel=id;app.render();}},avatar(app,id,36),h('span',{},h('b',{},label),extra?h('small',{},extra):null));
}
export function relationshipPanel(app,character,profile,club){
 const r=relationshipProfile(profile),b=r.bond,v=r.rival,p=r.partner;
 const labels=[['가장 친숙한 멤버',club.familiar,club.familiar?.bond.label],['대표 라이벌',club.rival,club.rival?.rival.label],['대표 협동 파트너',club.partner,club.partner?.partner.label]];
 const known=new Map(app.characters.filter(c=>c.status!=='retired').map(c=>[c.id,c]));
 const fixed=(character.relations||[]).filter(x=>known.has(x.id));
 const relationRow=(x)=>selectCharacter(app,x.id,known.get(x.id).name,typeName[x.type]||x.type);
 return h('section',{class:'paper dex-relationships','aria-label':'클럽 관계'},
 h('div',{class:'dr-head'},h('div',{},h('div',{class:'dr-kicker'},'CLUB RELATIONSHIPS'),h('h3',{},'나와의 관계')),h('span',{class:'dr-tag'},b.label)),
 h('p',{class:'dr-note'},'실제 완료 게임으로 발전하는 클럽 관계 · 캐릭터의 성격·AI 판단에는 영향 없음'),
 h('div',{class:'dr-bond'},h('div',{class:'dr-line'},h('b',{},'친밀도'),h('strong',{},b.points+' / 100')),meter(b.points),h('small',{},b.next===null?'최고 관계 단계': '다음 단계까지 '+b.remaining+'점')),
 h('div',{class:'dr-grid'},
  h('article',{class:'dr-card'},h('small',{},'경쟁 관계'),h('h4',{},v.label),h('p',{},v.played?'내 전적 '+v.wins+'승 '+v.ties+'무 '+v.losses+'패':'일반 경쟁 기록 없음'),h('small',{},v.level>=2?'서로 이기고 지는 경쟁이 쌓였습니다.':'라이벌은 충분한 승패와 균형이 필요합니다.')),
  h('article',{class:'dr-card'},h('small',{},'협동 관계'),h('h4',{},p.label),h('p',{},p.played?p.clears+'회 클리어 / '+p.played+'전 · '+rate(p.clearRate):'협동 기록 없음'),h('small',{},'함께 클리어한 경험으로 발전'))),
 (r.rivalGames.length||r.coopGames.length)?h('details',{class:'dr-details'},h('summary',{},'게임별 관계'),h('div',{class:'dr-games'},...r.rivalGames.map(g=>h('div',{class:'dr-line'},h('span',{},gameName(app,g.id)),h('span',{},g.rival.label+' · '+g.rival.wins+'승 '+g.rival.ties+'무 '+g.rival.losses+'패'))),...r.coopGames.map(g=>h('div',{class:'dr-line'},h('span',{},gameName(app,g.id)),h('span',{},g.partner.label+' · '+g.partner.clears+'/'+g.partner.played+' 클리어'))))):null,
 h('div',{class:'dr-block'},h('h4',{},'클럽 관계 현황'),h('div',{class:'dr-grid'},...labels.map(([label,row,desc])=>h('div',{class:'dr-card'},h('small',{},label),row?selectCharacter(app,row.id,known.get(row.id)?.name||row.id,desc):h('p',{class:'dr-none'},'아직 형성되지 않음'))))),
 h('div',{class:'dr-block'},h('h4',{},'캐릭터 고유 관계'),h('p',{class:'dr-note'},'기존 설정에 등록된 이 캐릭터의 관계 (방향성 유지)'),fixed.length?h('div',{class:'dr-grid'},...fixed.map(relationRow)):h('p',{class:'dr-none'},'등록된 고유 관계 없음')),
 h('details',{class:'dr-details'},h('summary',{},'관계 발전 기준'),h('p',{},'친밀도: 완료 1전 +2점, 협동 클리어 +2점, 서로 다른 게임당 +2점(최대 5종). 100점 상한. 라이벌: 무승부 제외 6전 이상, 양쪽 2승 이상, 열세 쪽 승률 30% 이상. 숙명의 라이벌: 12전·양쪽 4승·35% 이상. 협동: 5전/3클리어부터 믿음직한 동료, 10전/7클리어부터 베스트 파트너.'),h('p',{},'역할 게임은 친밀도에만 반영합니다. 기록 삭제나 복원에 따라 관계도 다시 계산됩니다.')),
 h('p',{class:'dr-note dr-footer'},'원작 관계와 사용자 관계는 독립이며, 자동 견제·좌석 배정·대사 변경은 하지 않습니다.'));
}
