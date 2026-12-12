function engine(){
const C={
1:['place','별빛 축제 광장',1,'오늘은 별빛 축제! 그런데 출발 종 위에 놓을 별등이 사라졌어. 마을 친구들이 기다리고 있어. 별등을 찾아 안전하게 켜고 축제 종을 울려 주자.','기록실 03, 작업실 04, 정원 05. 빈 별등 받침 07, 수레 자국 09, 축제 깃발 11, 보리 10, 단추 시장님 31.'],
2:['evidence','나의 축제 임무',1,'나는 오늘 별빛 축제의 꼬마 대장! 별등을 찾아 탑에 켜고 종을 울리자. 별등이 왜 없어졌는지도 알아보자. 잘못한 친구라고 함부로 정하지 말자.','별등 → 탑 → 종.'],
3:['place','축제 준비실',3,'축제 물건을 보관하는 방이야. 벽에 보관함이 있어. 단추 시장님이 깃발을 보고 열 수 있게 만들었대.','보관함 12.'],
4:['place','모모의 작업실',4,'수리공 모모가 물건을 고치는 곳이야. 필요한 부품이 선반에 남아 있어.','부품 선반 16.'],
5:['place','꽃길 정원',5,'꽃과 작은 연못이 있는 정원이야. 바퀴 하나가 빠진 수레가 멈춰 있고, 별빛 탑으로 가는 문이 보인다.','수레 19, 길 안내 표지 23, 탑 입구 24, 빨간 소품함 34.'],
6:['place','별빛 탑',6,'여기서 별등을 켜면 마을 친구들이 출발할 준비가 된 것을 알 수 있어. 종은 별등이 켜진 다음에 울려야 해.','별등 자리 26, 축제 종 28.'],
7:['evidence','비어 있는 별등 받침',1,'별등이 있던 자리는 텅 비었어. 지붕에서 떨어진 물방울 때문에 받침이 젖어 있어. 아래에 작은 안내문이 붙어 있다.','물방울, 젖은 자국, 안내문 08.'],
8:['evidence','모모의 안전 안내문',1,'별등 받침이 젖으면 켜지 마세요! 별등을 끄고 수레에 실어 마른 곳으로 옮긴 뒤 작업실의 마른 받침으로 바꾸세요. 수리공 모모.','젖은 받침에 X, 마른 받침에 O.'],
9:['evidence','수레가 지나간 자국',1,'젖은 바닥에 동그란 바퀴 자국 두 줄이 나 있어. 별등을 누군가 들고 뛰어간 게 아니라 수레로 옮긴 것 같아. 자국은 정원 쪽으로 이어진다.','바퀴 자국 두 줄, 정원 방향 화살표.'],
10:['event','여우 보리',1,'보리: “난 별등을 망가뜨리지 않았어! 모모가 부탁해서 옮겼는데 수레 바퀴가 빠졌어. 단추 시장님은 내가 장난친 줄 알아. 준비실에 모모가 써 준 운반표가 있어.”','보리가 걱정하며 준비실을 가리킨다.'],
11:['evidence','축제 깃발',1,'광장에 걸린 깃발이 바람에 펄럭여. 준비실 보관함에도 이 깃발과 같은 모양의 버튼이 있대. 왼쪽에서 오른쪽 순서로 살펴보자.','왼쪽부터 세모, 동그라미, 별.'],
12:['device','잠긴 준비실 보관함',3,'“오늘 축제 깃발을 왼쪽부터 읽어 버튼을 눌러 주세요.” 보관함 문에 이렇게 적혀 있어. 깃발은 광장에 걸려 있었지.','세모, 네모, 동그라미, 별 버튼.'],
13:['device','열린 준비실 보관함',3,'보관함이 열렸어! 수레에 맞는 예비 바퀴와 모모가 남긴 운반표가 들어 있다.','예비 바퀴 14, 운반표 15.'],
14:['item','예비 수레 바퀴',3,'가운데에 별 모양 구멍이 있는 예비 바퀴야. 축제 수레의 별 모양 축에 맞게 만들어졌어.','별 모양 바퀴 구멍.'],
15:['evidence','모모의 운반표',3,'보리에게. 광장 지붕에서 물이 떨어져 별등 받침이 젖었어. 별등을 끄고 별 그림 상자에 넣어 정원 지붕 아래로 옮겨 줘. 부탁해! 수리공 모모.','모모의 서명, 별 상자 그림, 정원 화살표.'],
16:['device','작업실 부품 선반',4,'선반에 별등 수리 안내와 마른 받침이 있어. 별등을 고치려면 안내를 먼저 읽어 보는 게 좋겠어.','수리 안내 17, 마른 받침 18.'],
17:['evidence','별등 수리 안내',4,'별등 아래의 젖은 받침을 빼고, 같은 별 모양의 마른 받침으로 바꿔 주세요. 별등의 그림과 부품의 모양을 맞춰 봐요.','젖은 받침 → 분리 → 마른 받침.'],
18:['item','마른 별등 받침',4,'반짝이는 별 모양 받침. 물기가 없고 별등 아래에 꼭 맞을 것 같아.','별 모양의 마른 받침.'],
19:['device','바퀴가 빠진 수레',5,'수레가 한쪽으로 기울어져 별 그림 상자를 꺼내기 어려워. 빠진 바퀴 자리에는 별 모양 축이 보인다.','별 모양 축, 바퀴 하나 없음.'],
20:['device','고친 수레',5,'바퀴를 끼우자 수레가 똑바로 섰어. 상자를 안전하게 꺼낼 수 있게 됐어! 별 그림 상자 안을 살펴보자.','별 그림 상자 21.'],
21:['device','젖은 받침의 별등',5,'찾았다! 상자 안에 별등이 있어. 등은 꺼져 있고 아래 받침만 젖어 있어. 이대로 탑에 올리면 안 돼. 같은 모양의 마른 받침으로 바꿔야 해.','별등, 젖은 별 모양 받침.'],
22:['item','수리한 별등',5,'젖은 받침을 빼고 마른 받침을 끼웠어. 이제 탑의 별등 자리에 꽂을 수 있어. 젖은 받침은 따로 보관했어.','안전한 별등, 마른 받침.'],
23:['evidence','정원 길 안내 표지',5,'별빛 탑에 가려면 정원 지도를 보세요. 출발점에서 탑까지 이어지는 길에서 만나는 그림을 순서대로 누르면 탑 문이 열립니다.','정원 지도 25.'],
24:['device','별빛 탑 입구',5,'“정원 지도에서 출발점부터 탑까지 만나는 그림을 차례대로 눌러요.” 문에는 나무, 꽃, 연못, 별 버튼이 있어.','나무, 꽃, 연못, 별 버튼.'],
25:['evidence','정원 지도',5,'출발점에서 길을 따라 탑까지 가 보자. 막힌 꽃길은 탑으로 이어지지 않아. 지나가는 그림을 순서대로 기억해.','출발점에서 나무, 연못, 별을 지나 탑까지. 꽃길은 막다른 길.'],
26:['device','탑의 빈 별등 자리',6,'탑 위에 별 모양 자리가 비어 있어. 수리한 별등을 여기에 꽂으면 불이 켜질 거야.','빈 별 모양 소켓.'],
27:['device','켜진 별등',6,'별등이 환하게 빛나기 시작했어! 이제 축제 종을 울려도 안전해.','빛나는 별등.'],
28:['device','축제 출발 종',6,'별등이 켜졌을 때만 이 종을 울려요. 종소리를 들으면 광장의 친구들이 모여요.','별등 그림과 종.'],
29:['evidence','울려 퍼진 종소리',6,'딩동! 딩동! 별빛 탑에서 축제 준비가 끝났다는 종소리가 울려 퍼졌어. 광장의 단추 시장님에게 준비가 끝났다고 알려 주자.','별등과 종, 축제 준비 완료.'],
30:['evidence','보리의 오해가 풀렸어',1,'단추 시장님: “모모가 직접 부탁했던 일이구나! 보리가 별등을 안전하게 지키려고 한 거였네. 내가 잘못 생각했어. 보리야, 미안해!” 보리가 환하게 웃는다.','단추 시장님과 보리의 화해.'],
31:['device','단추 시장님',1,'“별등이 왜 사라졌을까? 보리가 수레를 끌고 가는 것을 봤지만, 이유는 몰랐어. 네가 알아낸 것을 보여 주렴. 축제 종이 울리면 출발 준비도 알려 줘.”','발견한 증거를 보여 줄 수 있다.'],
32:['trap','깃발 순서가 달라!',3,'딸깍! 보관함이 열리지 않았어. 괜찮아. 광장의 깃발을 다시 보고 왼쪽부터 눌러 보자.','다시 도전할 수 있어.'],
33:['trap','탑으로 이어지지 않는 길',5,'문이 열리지 않았어. 괜찮아! 정원 지도에서 출발점과 탑을 잇는 길을 다시 따라가 봐.','지도에 있는 막힌 길을 조심해.'],
34:['trap','빨간 소품함',5,'이 상자에는 종이 꽃만 있어. 별등을 넣은 상자와는 그림이 달라. 소품은 그대로 두자.','꽃 그림이 있는 빨간 상자.'],
35:['device','축제 출발 준비 완료',1,'단추 시장님: “별등도 켜고 종도 울렸구나! 이제 축제를 시작할 수 있어. 아직 보리 이야기를 확인하고 싶으면 먼저 이야기해도 좋아.”','출발 준비 완료.'],
36:['evidence','떼어 낸 젖은 받침',5,'별등에서 떼어 낸 받침이야. 아직 물기가 남아 있어. 모모가 왜 별등을 옮기라고 했는지 보여 주는 증거야.','물방울이 맺힌 받침.']
};
const E={festival:'별빛 축제 성공!',friends:'모두 함께 별빛 축제!'};
const seq={12:['triangle','circle','star'],24:['tree','pond','star']};
const fresh=()=>({v:1,started:false,room:1,focus:1,seen:[1,2],retired:[],hints:{},hintCount:0,mistakes:0,explained:false,cleared:false,bell:false,ready:false,ending:null,elapsed:0,note:''});
const owns=(s,i)=>s.seen.includes(i),active=(s,i)=>owns(s,i)&&!s.retired.includes(i);
function allowed(s){const h=i=>owns(s,i);return ({
1:[3,4,5,7,9,10,11,31,...(h(7)?[8]:[])],
3:[12,...(h(13)?[14,15]:[])],
4:[16,...(h(16)?[17,18]:[])],
5:[19,23,24,34,...(h(20)?[21]:[]),...(h(23)?[25]:[])],
6:[26,28]}[s.room]||[]).filter(i=>!s.retired.includes(i));}
function reduce(s,m){
if(!m||s.ending)return s;
let n={...s,seen:[...s.seen],retired:[...s.retired],hints:{...s.hints},note:''};
const id=Number(m.id),has=i=>owns(s,i),live=i=>active(s,i),at=i=>s.focus===i&&live(i)&&s.room===C[i][2];
const give=(i,focus=true)=>{if(!owns(n,i))n.seen.push(i);if(focus){n.focus=i;if(C[i][0]==='place')n.room=i;}};
const consume=(...ids)=>{for(const i of ids)if(!n.retired.includes(i))n.retired.push(i);};
const replace=(ids,i)=>{consume(...ids);give(i);n.note='새 카드 '+String(i).padStart(2,'0')+' 획득! 이전 카드 '+ids.map(x=>String(x).padStart(2,'0')).join(', ')+'는 폐기함으로.';};
const wrong=t=>{n.mistakes++;n.note=t;};
if(m.type==='start'){if(s.started)return s;n.started=true;return n;}if(!s.started)return s;
switch(m.type){
case 'tick':n.elapsed+=Math.min(5,Math.max(0,Number(m.seconds)||0));return n;
case 'view':
if(!has(id))return s;if(C[id][0]==='device'&&live(id)&&C[id][2]!==s.room)n.room=C[id][2];give(id);return n;
case 'draw':
if(!Number.isInteger(id)||id<1||id>36){n.note='카드 번호는 01번부터 36번까지야.';return n;}
if(has(id)){if(C[id][0]==='device'&&live(id)&&C[id][2]!==s.room)n.room=C[id][2];give(id);return n;}
if(!allowed(s).includes(id)){wrong('아직 이 카드를 꺼낼 단서가 없어. 지금 있는 장소와 발견한 카드를 다시 살펴봐.');break;}
give(id);if(id===34)wrong('이 상자는 별등을 담은 상자가 아니야. 계속 찾아보자!');break;
case 'unlock':{
const k=s.focus;if(!at(k)||!seq[k]||!Array.isArray(m.order)||m.order.length!==3)return s;
if(m.order.join(',')!==seq[k].join(',')){give(k===12?32:33);wrong('순서가 조금 달라. 다시 도전할 수 있어!');break;}
replace([k],k===12?13:6);break;}
case 'use':
if(at(19)&&id===14&&live(14))replace([19,14],20);
else if(at(21)&&id===18&&live(18)){replace([21,18],22);give(36,false);n.note+=' 젖은 받침 36도 보관했어.';}
else if(at(26)&&id===22&&live(22))replace([26,22],27);
else wrong('이 물건은 여기에 맞지 않아. 모양과 쓰임을 다시 살펴봐.');
break;
case 'bell':
if(!at(28))return s;if(!has(27)){n.note='아직 별등이 켜지지 않았어. 종은 불이 켜진 뒤에 울려야 해.';break;}
n.bell=true;replace([28],29);break;
case 'show':
if(!at(31)&&!at(35)||!live(id)||C[id][0]!=='evidence')return s;
if(id===15){n.cleared=true;n.explained=true;give(30);n.note='모모의 부탁을 확인했어. 보리의 오해가 풀렸어!';}
else if(id===36||id===7||id===8||id===9){n.explained=true;n.note=id===36||id===7?'시장님: “정말 물 때문에 위험했구나. 누가 옮기라고 부탁했는지도 알아볼 수 있겠니?”':'시장님: “좋은 단서구나. 누가 왜 옮겼는지 알려 주는 자료가 더 있으면 좋겠어.”';}
else if(id===29&&s.bell){n.ready=true;give(35);n.note='축제 준비가 확인됐어!';}
else n.note='시장님: “잘 찾았구나! 별등을 왜 옮겼는지, 준비가 끝났는지 알아볼 수 있는 자료도 찾아 줘.”';
break;
case 'finish':if(!at(35)||!s.ready||!s.bell||!has(27))return s;n.ending=s.cleared?'friends':'festival';break;
case 'hint':{const k=String(m.key||''),l=Number(m.level);if(!/^[a-z]{2,20}$/.test(k)||l!==(n.hints[k]||0)+1||l>3)return s;n.hints[k]=l;n.hintCount++;break;}
default:return s;
}
return n;
}
function test(){
let checks=0,s=fresh();const ok=(v,t)=>{checks++;if(!v)throw Error(t);};const a=(type,o={})=>s=reduce(s,{type,...o}),d=id=>a('draw',{id}),v=id=>a('view',{id});
ok(Object.keys(C).length===36&&Array.from({length:36},(_,i)=>i+1).every(i=>C[i]),'deck contiguous');a('start');d(6);ok(!owns(s,6)&&s.mistakes===1,'tower gated');d(14);ok(!owns(s,14),'item gated');d(7);d(8);d(9);d(10);d(11);d(3);d(12);a('unlock',{order:['star','circle','triangle']});ok(s.focus===32&&!owns(s,13),'wrong locker');v(12);a('unlock',{order:seq[12]});ok(s.focus===13&&s.retired.includes(12),'replace locker');d(14);d(15);v(1);d(31);a('show',{id:15});ok(s.cleared&&s.focus===30,'resolve misunderstanding');d(4);d(16);d(17);d(18);v(1);d(5);d(34);ok(owns(s,34),'decoy');d(19);a('use',{id:18});ok(s.focus===19&&!owns(s,20),'wrong item');a('use',{id:14});ok(s.focus===20&&[14,19].every(i=>s.retired.includes(i)),'cart replacement');d(21);a('use',{id:18});ok(s.focus===22&&owns(s,36)&&[21,18].every(i=>s.retired.includes(i)),'lamp repair');d(23);d(25);d(24);a('unlock',{order:['tree','flower','star']});ok(s.focus===33&&!owns(s,6),'wrong route');v(24);a('unlock',{order:seq[24]});ok(s.room===6&&s.focus===6&&s.retired.includes(24),'tower open');d(28);a('bell');ok(!s.bell,'bell safety');d(26);a('use',{id:22});ok(s.focus===27&&[26,22].every(i=>s.retired.includes(i)),'install');v(28);a('bell');ok(s.bell&&s.focus===29&&s.retired.includes(28),'bell');v(1);v(31);a('show',{id:29});ok(s.ready&&s.focus===35,'ready');const base=s;ok(reduce(base,{type:'finish'}).ending==='friends','friends');ok(reduce({...base,cleared:false},{type:'finish'}).ending==='festival','festival');ok(reduce({...base,ready:false},{type:'finish'}).ending===null,'no premature finish');v(12);ok(s.retired.includes(12),'retired readable');ok(reduce(s,{type:'unlock',order:seq[12]})===s,'retired unusable');a('hint',{key:'test',level:1});ok(s.hintCount===1,'hint');a('tick',{seconds:5000});ok(!s.ending&&s.elapsed===5,'no timeout');return {cards:Object.keys(C).length,places:Object.values(C).filter(x=>x[0]==='place').length,endings:Object.keys(E).length,checks};}
return {C,E,seq,fresh,owns,active,allowed,reduce,test};
}
export {engine};
