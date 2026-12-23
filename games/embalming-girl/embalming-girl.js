import {BoardDrag} from '../../sdk/src/board-drag.js';
'use strict';
const EG=(()=>{
const DATA={alien:['외계인',-1,1,1,'감금되면 승리'],infected:['감염자',0,1,2,'조합 실패 시 승리'],criminal:['범인',0,1,3,'감금되지 않으면 승리'],accomplice:['공범',0,1,3,'범인이 승리하면 승리'],president:['학생회장',3,1,4,'조합 성공 시 승리'],class:['반장',2,2,4,'조합 성공 시 승리'],talent:['수재',2,2,4,'조합 성공 시 승리'],discipline:['선도부장',1,2,4,'조합 성공 시 승리'],health:['보건부장',1,2,4,'조합 성공 시 승리'],library:['도서부장',1,3,4,'조합 성공 시 승리'],lady:['영애',1,3,4,'조합 성공 시 승리'],news:['신문부장',1,3,4,'조합 성공 시 승리'],home:['귀가부',0,3,5,'상위 승리자가 없으면 승리']};
const SKILL={alien:'수재 조사에 거짓 신호 가능',infected:'다음 차례 시작 시 조합 1장 회수',criminal:'직접 사용 불가',accomplice:'의혹 카드 1장 이동',president:'첫 플레이어 결정',class:'서로 선택한 손패 1장 교환',talent:'범인 소지자 신호 확인',discipline:'한 명의 손패 확인',health:'타인의 공개 특기 1장 회수 (보건부장 제외)',library:'조합 카드 모두 확인',lady:'상대 무작위 카드 1장 가져온 후 1장 반환',news:'행동 가능한 플레이어끼리 왼쪽으로 1장 전달',home:'조합 카드와 손패 1장 교환'};
const copy=x=>JSON.parse(JSON.stringify(x)), name=c=>DATA[c.type][0], mp=c=>DATA[c.type][1];
function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
const pick=(a,r)=>a[Math.floor(r()*a.length)];
function deck(n){if(![3,4,5,6].includes(n))throw Error('bad player count');let exclude=n===3?['library','accomplice','talent','discipline','lady','news','home']:n===5?[]:['library'];return Object.entries(DATA).flatMap(([type,d])=>Array.from({length:d[2]-(exclude.includes(type)?1:0)},(_,i)=>({type,id:type+'-'+i})));}
function judge(hands,emb,sus,n){const roles=hands.map(h=>h[0].type),total=emb.reduce((s,c)=>s+mp(c),0),success=total>=12-n,points=sus.map(a=>Math.max(0,a.reduce((s,c)=>s+mp(c),0))),max=Math.max(...points),jailed=points.map(x=>x===max&&points.some(y=>y!==max));const criminalWins=roles.some((r,i)=>r==='criminal'&&!jailed[i]);const qualifies=roles.map((r,i)=>r==='alien'?jailed[i]:r==='infected'?!success:r==='criminal'?!jailed[i]:r==='accomplice'?criminalWins:r==='home'?true:success);const priority=Math.min(Infinity,...roles.map((r,i)=>qualifies[i]?DATA[r][3]:Infinity));return {roles,total,success,points,jailed,priority:Number.isFinite(priority)?priority:null,winners:roles.flatMap((r,i)=>qualifies[i]&&DATA[r][3]===priority?[i]:[]),emb:copy(emb),sus:copy(sus)};}
class Game{
 constructor(n,seed=1){this.n=n;this.seed=seed;this.r=rng(seed);let d=deck(n);for(let i=d.length-1;i>0;i--){let j=Math.floor(this.r()*(i+1));[d[i],d[j]]=[d[j],d[i]];}this.ids=d.map(c=>c.id).sort();this.hands=Array.from({length:n},(_,i)=>d.slice(i*d.length/n,(i+1)*d.length/n));this.used=Array.from({length:n},()=>[]);this.sus=Array.from({length:n},()=>[]);this.emb=[];this.done=Array(n).fill(false);this.delayed=Array(n).fill(null);this.public=[];this.private=Array.from({length:n},()=>[]);this.turn=this.hands.findIndex(h=>h.some(c=>c.type==='president'));this.start=this.turn;this.steps=0;this.decisions=0;this.result=null;this.log('학생회장을 가진 '+this.p(this.turn)+'부터 시작',{kind:'start',player:this.turn});this.iter=this.run();this.prompt=this.iter.next().value;}
 p(i){return 'P'+(i+1)}
 log(text,meta={}){this.public.push({text,...meta})}
 note(i,text,meta={}){this.private[i].push({text,...meta})}
 remove(i,id){const k=this.hands[i].findIndex(c=>c.id===id);if(k<0)throw Error('missing hand card');return this.hands[i].splice(k,1)[0];}
 options(i,filter=()=>true){return this.hands[i].filter(filter).map(c=>({id:c.id,type:c.type,label:name(c)}));}
 targets(i,active=true){return this.hands.flatMap((h,j)=>j!==i&&(!active||!this.done[j])?[{id:j,label:this.p(j),count:h.length}]:[]);}
 *ask(player,kind,options,context={}){if(!options.length)return null;const a=yield {player,kind,options,context};return a;}
 view(player){let q=this.prompt;if(!q||q.player!==player)throw Error('not decision owner');return copy({player,n:this.n,turn:this.turn,start:this.start,steps:this.steps,hand:this.hands[player],counts:this.hands.map(h=>h.length),done:this.done,used:this.used,embCount:this.emb.length,susCounts:this.sus.map(x=>x.length),public:this.public,private:this.private[player],target:12-this.n,prompt:q});}
 submit(id){if(!this.prompt)throw Error('finished');if(!this.prompt.options.some(o=>o.id===id))throw Error('illegal choice');this.decisions++;const next=this.iter.next(id);this.prompt=next.done?null:next.value;this.audit();}
 audit(){const all=[...this.hands.flat(),...this.used.flat(),...this.sus.flat(),...this.emb].map(c=>c.id).sort();if(all.join('|')!==this.ids.join('|'))throw Error('card conservation');for(let i=0;i<this.n;i++){if(this.hands[i].length<1&&!this.prompt)throw Error('empty final hand');if(this.done[i]&&this.hands[i].length!==1)throw Error('locked hand changed');}if(this.steps>150||this.decisions>1500)throw Error('loop');}
 slots(arr){return arr.map((_,i)=>({id:i,label:'카드 '+(i+1)}));}
 *swap(a,b){let x=yield* this.ask(a,'exchange',this.options(a),{target:b}),y=yield* this.ask(b,'exchange',this.options(b),{target:a});let c=this.remove(a,x),d=this.remove(b,y);this.hands[a].push(d);this.hands[b].push(c);this.note(a,`교환: ${name(c)} → ${this.p(b)}, ${name(d)} 받음`,{kind:'exchange',target:b,gave:c.type,got:d.type});this.note(b,`교환: ${name(d)} → ${this.p(a)}, ${name(c)} 받음`,{kind:'exchange',target:a,gave:d.type,got:c.type});this.log(`${this.p(a)} ↔ ${this.p(b)} 카드 교환`,{kind:'exchange',actor:a,target:b});}
 *effect(i,c){let t,j,k,a,b;const targets=()=>this.targets(i);switch(c.type){
 case 'alien':case 'president':break;
 case 'infected':this.delayed[i]=c.id;break;
 case 'accomplice':{const from=this.sus.flatMap((s,p)=>s.length&&this.hands.some((_,q)=>q!==i&&q!==p)?[{id:p,label:this.p(p)}]:[]);t=yield* this.ask(i,'sus_from',from);if(t===null)break;k=yield* this.ask(i,'sus_slot',this.slots(this.sus[t]),{target:t});j=yield* this.ask(i,'sus_to',this.targets(i,false).filter(x=>x.id!==t),{from:t});this.sus[j].push(this.sus[t].splice(k,1)[0]);this.log(`의혹 이동: ${this.p(t)} → ${this.p(j)}`,{kind:'sus_move',from:t,to:j,slot:k});break;}
 case 'class':t=yield* this.ask(i,'target',targets(),{skill:c.type});if(t!==null)yield* this.swap(i,t);break;
 case 'talent':{let signals=[];for(let p=0;p<this.n;p++){if(p===i)continue;let h=this.hands[p];if(h.some(x=>x.type==='criminal'))signals.push(p);else if(h.some(x=>x.type==='alien')){let yes=yield* this.ask(p,'alien_signal',[{id:'yes',label:'범인인 척 신호'},{id:'no',label:'신호 없음'}],{investigator:i});if(yes==='yes')signals.push(p);}}this.note(i,'수재 조사 신호: '+(signals.map(p=>this.p(p)).join(', ')||'없음'),{kind:'signals',players:signals});break;}
 case 'discipline':t=yield* this.ask(i,'target',this.targets(i,false),{skill:c.type});if(t!==null)this.note(i,`${this.p(t)} 손패: ${this.hands[t].map(name).join(', ')}`,{kind:'peek_hand',target:t,cards:this.hands[t].map(x=>x.type)});break;
 case 'health':{let choices=this.used.flatMap((s,p)=>p===i?[]:s.filter(x=>x.type!=='health').map(x=>({id:x.id,type:x.type,label:this.p(p)+' '+name(x),owner:p})));a=yield* this.ask(i,'recover_used',choices);if(a!==null){let p=choices.find(x=>x.id===a).owner;this.hands[i].push(this.used[p].splice(this.used[p].findIndex(x=>x.id===a),1)[0]);this.log(`${this.p(i)} 공개 특기 회수: ${name(this.hands[i].at(-1))}`,{kind:'recover_used',player:i,from:p,type:this.hands[i].at(-1).type});}break;}
 case 'library':this.note(i,'조합 확인: '+(this.emb.map(name).join(', ')||'없음'),{kind:'peek_emb',cards:this.emb.map(x=>x.type)});break;
 case 'lady':t=yield* this.ask(i,'target',targets(),{skill:c.type});if(t===null)break;{let taken=this.hands[t].splice(Math.floor(this.r()*this.hands[t].length),1)[0];this.hands[i].push(taken);this.note(i,'가져온 카드: '+name(taken),{kind:'lady_take',target:t,type:taken.type});a=yield* this.ask(i,'lady_return',this.options(i),{target:t,taken:taken.id});let returned=this.remove(i,a);this.hands[t].push(returned);this.note(t,`영애 교환: ${name(taken)} → ${name(returned)}`,{kind:'exchange',target:i,gave:taken.type,got:returned.type});this.note(i,'반환: '+name(returned));this.log(`${this.p(i)} 영애 교환 → ${this.p(t)}`,{kind:'exchange',actor:i,target:t});}break;
 case 'news':{let active=Array.from({length:this.n},(_,p)=>p).filter(p=>!this.done[p]);if(active.length<2)break;let ids=[];for(let p of active)ids.push(yield* this.ask(p,'news_pass',this.options(p),{target:active[(active.indexOf(p)+1)%active.length]}));let cards=active.map((p,k)=>this.remove(p,ids[k]));for(let x=0;x<active.length;x++){let p=active[x],prev=(x+active.length-1)%active.length;this.hands[p].push(cards[prev]);this.note(p,`신문부: ${name(cards[x])} 전달, ${name(cards[prev])} 받음`,{kind:'news',gave:cards[x].type,got:cards[prev].type,from:active[prev],to:active[(x+1)%active.length]});}this.log('신문부장: 활동 중인 플레이어 순환 교환',{kind:'news',players:active});break;}
 case 'home':if(!this.emb.length)break;k=yield* this.ask(i,'emb_slot',this.slots(this.emb),{skill:'home'});a=yield* this.ask(i,'home_give',this.options(i),{slot:k});b=this.remove(i,a);let old=this.emb[k];this.emb[k]=b;this.hands[i].push(old);this.note(i,`조합 교환: ${name(b)} → ${name(old)}`,{kind:'home_swap',slot:k,gave:b.type,got:old.type});this.log(`${this.p(i)} 조합 ${k+1}번 교환`,{kind:'emb_swap',player:i,slot:k});break;
 }}
 *run(){while(!this.done.every(Boolean)){const i=this.turn;this.steps++;let delay=this.delayed[i];this.delayed[i]=null;if(delay&&this.used[i].some(c=>c.id===delay)&&this.emb.length){let k=yield* this.ask(i,'emb_slot',this.slots(this.emb),{skill:'infected'});let c=this.emb.splice(k,1)[0];this.hands[i].push(c);this.note(i,'감염자 회수: '+name(c),{kind:'infected_take',slot:k,type:c.type});this.log(`${this.p(i)} 조합 ${k+1}번 회수`,{kind:'emb_remove',player:i,slot:k});}
 let options=[];for(let c of this.hands[i])if(c.type!=='criminal'){for(let mode of ['skill','emb'])options.push({id:c.id+'/'+mode,card:c.id,type:c.type,mode,label:name(c)+' · '+(mode==='skill'?'특기':'조합')});for(let p=0;p<this.n;p++)if(p!==i)options.push({id:c.id+'/sus/'+p,card:c.id,type:c.type,mode:'sus',target:p,label:name(c)+' · '+this.p(p)+' 의혹'});}
 let id=yield* this.ask(i,'action',options);if(id===null)throw Error('no legal action');let o=options.find(x=>x.id===id),c=this.remove(i,o.card);if(o.mode==='skill'){this.used[i].push(c);this.log(`${this.p(i)} 특기: ${name(c)}`,{kind:'skill',actor:i,type:c.type});yield* this.effect(i,c);}else if(o.mode==='emb'){let slot=this.emb.length;this.emb.push(c);this.log(`${this.p(i)} 조합 카드 추가`,{kind:'emb',actor:i,slot});this.note(i,'조합: '+name(c),{kind:'own_emb',slot,type:c.type});}else{let slot=this.sus[o.target].length;this.sus[o.target].push(c);this.log(`${this.p(i)} → ${this.p(o.target)} 의혹`,{kind:'sus',actor:i,target:o.target,slot});this.note(i,'의혹: '+name(c)+' → '+this.p(o.target),{kind:'own_sus',target:o.target,slot,type:c.type});}
 if(this.hands[i].length===1){this.done[i]=true;this.log(`${this.p(i)} 정체 확정`,{kind:'locked',player:i});}if(!this.done.every(Boolean)){do{this.turn=(this.turn+1)%this.n;}while(this.done[this.turn]);}}
 this.result=judge(this.hands,this.emb,this.sus,this.n);this.log('최종 판정');}
}
// Baselines only see a serialized decision view; no engine object or true hidden zones.
function randomAI(v,r){return pick(v.prompt.options,r).id;}
function basicAI(v,r){const q=v.prompt,o=q.options;const value=t=>{if(t==='criminal')return 7;if(t==='infected')return v.embCount*1.05<v.target?5:2;if(t==='alien')return v.susCounts[v.player]>=Math.max(...v.susCounts)?4.5:1.6;if(t==='accomplice')return 2.7;if(t==='home')return 0.8;return 2.5+Math.min(2,v.embCount*0.35);};const sorted=v.hand.slice().sort((a,b)=>value(b.type)-value(a.type));const keep=sorted[0]?.id;const role=sorted[0]?.type;let score=x=>{if(q.kind==='action'){let p=DATA[x.type][1],s=-(x.card===keep?7:0);if(x.mode==='emb')s+=(role==='infected'?2-p*1.7:role==='criminal'||role==='accomplice'?p*.5:p*1.65)+(v.embCount<v.target?1:0);if(x.mode==='sus'){let target=x.target;s+=p*(role==='criminal'||role==='accomplice'?1.3:0.8)+(v.susCounts[target]||0)*0.22;const signals=v.private.filter(e=>e.kind==='signals').at(-1);if(signals?.players.includes(target)&&role!=='criminal'&&role!=='accomplice')s+=1.2*p;}if(x.mode==='skill'){let sk={infected:2.3,health:2.4,home:1.3,class:0.9,lady:1.1,news:0.7,talent:1.6,discipline:1.6,library:1.1,accomplice:1.4,alien:-1,president:-2};s+=sk[x.type]||0;if(x.type==='infected'&&v.hand.length<=2)s-=3;if(x.type==='health'&&!v.used.some((u,j)=>j!==v.player&&u.some(c=>c.type!=='health')))s-=3;if(['home','library'].includes(x.type)&&!v.embCount)s-=3;}return s;}
 if(['exchange','news_pass','lady_return','home_give'].includes(q.kind))return -value(x.type)+(x.id===keep?-3:0);
 if(q.kind==='recover_used')return x.type==='infected'?3:DATA[x.type][1]+1;
 if(q.kind==='alien_signal')return x.id==='yes'?1:0;
 if(q.kind==='sus_to')return v.susCounts[x.id]||0;
 if(q.kind==='sus_from')return x.id===v.player?4:0;
 return 0;};let best=o.map(x=>({x,s:score(x)+r()*0.65})).sort((a,b)=>b.s-a.s)[0];return best.x.id;}
function simulate(n,seed,policies){let g=new Game(n,seed),rs=Array.from({length:n},(_,i)=>rng((seed^0x9e3779b9)+i*7919));while(g.prompt){let i=g.prompt.player;g.submit(policies[i](g.view(i),rs[i]));}return {result:g.result,steps:g.steps,decisions:g.decisions,public:g.public};}
return {DATA,SKILL,deck,judge,Game,rng,randomAI,basicAI,simulate};})();

'use strict';
// Capacity edges represent physical card movements, including cards left in a hand.
// A full flow allocation is a witness for every boundary in the observed timeline.
function beliefModel(E, v) {
  const types=Object.keys(E.DATA), criminal=types.indexOf('criminal'), alien=types.indexOf('alien');
  const supply=types.map(t=>E.deck(v.n).filter(c=>c.type===t).length);
  const edges=[], signals=[], n=v.n, me=v.player;
  let nodes=2, privateAt=0;
  const source=0, sink=1, fresh=()=>nodes++;
  const hands=[], count=[], used=Array.from({length:n},()=>[]), emb=[], sus=Array.from({length:n},()=>[]);
  function note(kind) {
    const e=v.private[privateAt++];
    if(!e || (kind && e.kind!==kind)) throw Error('Private observation mismatch: '+kind);
    return e;
  }
  function edge(a,b,cap,known=[],ban=[]) {
    const fixed=Array(types.length).fill(0);
    for(const t of known) fixed[types.indexOf(t)]++;
    const e={a,b,cap,fixed,ban:new Set(ban.map(t=>types.indexOf(t)))};
    edges.push(e);return e;
  }
  for(let p=0;p<n;p++){
    hands[p]=fresh();count[p]=supply.reduce((a,b)=>a+b)/n;
    edge(source,hands[p],count[p],p===v.start?['president']:[]);
  }
  function cut(p,known=[],ban=[]) {
    const old=hands[p];hands[p]=fresh();
    return edge(old,hands[p],count[p],known,ban);
  }
  function take(p,type,action=false) {
    const old=hands[p], token=fresh();
    count[p]--; cut(p);
    edge(old,token,1,type?[type]:[],action?['criminal']:[]);
    return token;
  }
  function give(p,t){edge(t,hands[p],1);count[p]++;}
  function exchange(a,b,x,y){
    const one=take(a,x),two=take(b,y);
    give(a,two);give(b,one);
  }
  let lastSkill;
  for(const [idx,e] of v.public.entries()){
    const p=e.actor, mine=p===me;
    switch(e.kind){
      case 'skill': {
        lastSkill=e.type;
        used[p].push({type:e.type,node:take(p,e.type,true)});
        if(!mine) break;
        const pending=idx===v.public.length-1 && v.prompt.kind==='target';
        if(e.type==='discipline'&&!pending){const s=note('peek_hand');cut(s.target,s.cards);}
        if(e.type==='library'){
          const s=note('peek_emb');
          if(s.cards.length!==emb.length)throw Error('Shelf snapshot');
          emb.forEach((t,i)=>{const next=fresh();edge(t,next,1,[s.cards[i]]);emb[i]=next;});
        }
        if(e.type==='talent'){
          const s=note('signals'), positive=s.players.map(x=>cut(x));
          for(let i=0;i<n;i++)if(i!==me&&!s.players.includes(i))cut(i,[],['criminal']);
          if(positive.length) signals.push(positive);
        }
        break;
      }
      case 'emb': emb.push(take(p,mine?note('own_emb').type:null,true));break;
      case 'sus': sus[e.target].push(take(p,mine?note('own_sus').type:null,true));break;
      case 'emb_remove': {
        const token=emb.splice(e.slot,1)[0];
        if(e.player===me){const known=note('infected_take');const t=fresh();edge(token,t,1,[known.type]);give(me,t);}
        else give(e.player,token);
        break;
      }
      case 'emb_swap': {
        const rec=e.player===me?note('home_swap'):null, old=emb[e.slot];
        emb[e.slot]=take(e.player,rec?.gave);
        const t=fresh();edge(old,t,1,rec?[rec.got]:[]);give(e.player,t);
        break;
      }
      case 'sus_move': sus[e.to].push(sus[e.from].splice(e.slot,1)[0]);break;
      case 'recover_used': {
        const i=used[e.from].findIndex(t=>t.type===e.type);
        give(e.player,used[e.from].splice(i,1)[0].node);break;
      }
      case 'exchange': {
        let x,y;
        if(mine && lastSkill==='lady'){
          y=note('lady_take').type;
          const returned=note().text;
          x=types.find(t=>returned==='반환: '+E.DATA[t][0]);
          if(!x)throw Error('Lady return observation');
        }else if(mine || e.target===me){
          const rec=note('exchange');
          [x,y]=mine?[rec.gave,rec.got]:[rec.got,rec.gave];
        }
        if(lastSkill==='lady'){
          give(p,take(e.target,y));give(e.target,take(p,x));
        }else exchange(p,e.target,x,y);
        break;
      }
      case 'news': {
        const seats=e.players,rec=seats.includes(me)?note('news'):null;
        const tokens=seats.map(i=>take(i,i===me?rec.gave:i===rec?.from?rec.got:null));
        seats.forEach((i,k)=>give(seats[(k+1)%seats.length],tokens[k]));break;
      }
    }
  }
  if(v.prompt.kind==='lady_return'){
    const rec=note('lady_take');give(me,take(rec.target,rec.type));
  }
  if(privateAt!==v.private.length || count.some((k,i)=>k!==v.counts[i]))throw Error('Timeline mismatch');
  const H=hands.map((h,i)=>edge(h,sink,count[i],i===me?v.hand.map(c=>c.type):[]));
  const B=emb.map(t=>edge(t,sink,1)), S=sus.map(p=>p.map(t=>edge(t,sink,1)));
  used.flat().forEach(t=>edge(t.node,sink,1,[t.type]));
  return {nodes,edges,signals,supply,types,source,sink,H,B,S,criminal,alien};
}

function shuffleInPlace(a,r){
  for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
// Integral single-commodity paths, reserving every known type first.
// A failed ordering is discarded. No relaxed or contradictory sample is returned.
function sampleWorld(m,r,attempts=18) {
  const {edges,types,supply,nodes}=m, nt=types.length;
  for(let attempt=0;attempt<attempts;attempt++){
    const flows=edges.map(e=>e.fixed.slice()), index=new Map(edges.map((e,i)=>[e,i]));
    for(const group of m.signals){
      const flip=r()<0.5;
      group.forEach((e,k)=>{const t=(k===0)===flip?m.criminal:m.alien;flows[index.get(e)][t]=1;});
    }
    const free=edges.map((e,i)=>e.cap-flows[i].reduce((a,b)=>a+b,0));
    if(free.some(k=>k<0))continue;
    const order=shuffleInPlace(types.map((_,i)=>i).filter(i=>i!==m.criminal&&i!==m.alien),r);
    order.unshift(m.criminal,m.alien);
    const edgeOrder=shuffleInPlace(edges.map((_,i)=>i),r);
    let valid=true;
    for(const t of order){
      if(!supply[t])continue;
      const extra=nodes, end=nodes+1;
      const graph=Array.from({length:nodes+2},()=>[]), balance=new Int16Array(nodes);
      balance[m.source]=supply[t];balance[m.sink]=-supply[t];
      function arc(a,b,cap){
        const f={to:b,cap,rev:graph[b].length},back={to:a,cap:0,rev:graph[a].length};
        graph[a].push(f);graph[b].push(back);return f;
      }
      const arcs=[];
      for(const i of edgeOrder){
        const e=edges[i],k=flows[i][t];balance[e.a]-=k;balance[e.b]+=k;
        if(free[i]&&!e.ban.has(t))arcs.push([i,arc(e.a,e.b,free[i])]);
      }
      let demand=0;
      for(let i=0;i<nodes;i++){if(balance[i]>0){arc(extra,i,balance[i]);demand+=balance[i];}else if(balance[i]<0)arc(i,end,-balance[i]);}
      const prev=new Int16Array(nodes+2),via=new Int16Array(nodes+2),queue=new Int16Array(nodes+2);
      while(demand>0){
        prev.fill(-1);prev[extra]=extra;queue[0]=extra;let head=0,tail=1;
        while(head<tail && prev[end]===-1){
          const a=queue[head++],out=graph[a];
          for(let j=0;j<out.length;j++){const f=out[j];if(f.cap && prev[f.to]===-1){prev[f.to]=a;via[f.to]=j;queue[tail++]=f.to;}}
        }
        if(prev[end]===-1){valid=false;break;}
        let amt=demand;
        for(let b=end;b!==extra;b=prev[b])amt=Math.min(amt,graph[prev[b]][via[b]].cap);
        for(let b=end;b!==extra;b=prev[b]){const f=graph[prev[b]][via[b]];f.cap-=amt;graph[b][f.rev].cap+=amt;}
        demand-=amt;
      }
      if(!valid)break;
      for(const [i,f] of arcs){flows[i][t]+=free[i]-f.cap;free[i]=f.cap;}
    }
    if(!valid)continue;
    const cards=e=>flows[index.get(e)].flatMap((n,t)=>Array(n).fill(types[t]));
    return {hands:m.H.map(cards),emb:m.B.map(e=>cards(e)[0]),sus:m.S.map(p=>p.map(e=>cards(e)[0])),flows};
  }
  return null;
}

'use strict';
const createAdvancedAI=(E,buildModel,drawWorld)=>{
  const points=t=>E.DATA[t][1];
  const student=t=>E.DATA[t][3]===4;
  const sum=a=>a.reduce((v,x)=>v+points(x),0);
  const sigmoid=x=>1/(1+Math.exp(-Math.min(25,Math.max(-25,x))));
  function preference(t,emb,jail){
    if(t==='criminal')return 5.1-2.3*jail;
    if(t==='infected')return 5.6-5.2*emb;
    if(t==='alien')return .55+6*jail;
    if(t==='accomplice')return 2.8;
    if(t==='home')return .35;
    return 2.2+1.35*emb;
  }
  function makeProjection(v,w,r){
    const me=v.player, n=v.n, noise=Array.from({length:n},()=>r());
    const future=w.hands.map((h,i)=>Math.max(0,h.length-1));
    const raw=w.sus.map(sum), maximum=Math.max(...raw);
    const initial=sum(w.emb);
    const early=sigmoid((initial+future.reduce((a,b)=>a+b,0)*.55-v.target+.5)/1.6);
    const roles=w.hands.map((hand,i)=>{
      let best=-Infinity,role;
      for(const t of hand){
        const jail=maximum>0?sigmoid((raw[i]-maximum+.25)*2):.18;
        const value=preference(t,early,jail)+(r()-.5)*1.1+(t==='criminal'?3:0);
        if(value>best){best=value;role=t;}
      }
      return role;
    });
    // Forecast opponents' remaining contributions. The candidate's own remaining
    // cards are evaluated separately for each possible final identity.
    let extra=0;
    const pressure=raw.slice();
    for(let i=0;i<n;i++)if(i!==me){
      const cards=w.hands[i].slice();cards.splice(cards.indexOf(roles[i]),1);
      for(const t of cards){
        let p=points(t), roll=r();
        if(t==='criminal')continue;
        if((roles[i]==='infected'?p<=0&&roll<.35:roles[i]==='criminal'||roles[i]==='accomplice'?roll<.14:p>0&&roll<.73))extra+=p;
        else if(roll>.52 && p>0){
          const other=Array.from({length:n},(_,k)=>k).filter(k=>k!==i);
          const target=other.reduce((a,b)=>(raw[b]*.22+noise[b]>raw[a]*.22+noise[a])?b:a);
          pressure[target]+=p;
        }
      }
    }
    return {w,roles,noise,pressure,total:initial+extra,raw,future,early,otherTurns:future.reduce((a,b,i)=>a+(i===me?0:b),0)};
  }
  function evaluate(v,P,hand,delta=0,target=-1,added=0,second=-1,removed=0,roleChanges=null){
    const n=v.n, me=v.player, roles=roleChanges||P.roles;
    const potential=hand.reduce((s,t)=>s+Math.max(0,points(t)),0);
    let best=-1;
    for(const role of new Set(hand)){
      const left=hand.length-1, canPush=role==='infected'?0:Math.max(0,potential-Math.max(0,points(role)));
      const effort=student(role)?.83:role==='criminal'||role==='accomplice'?.53:0;
      const expected=P.total+delta+effort*canPush;
      const success=P.otherTurns+left===0?Number(expected>=v.target):sigmoid((expected-v.target+.5)/(.62+P.otherTurns*.13+left*.08));
      let maximum=0, minimum=Infinity;
      const pts=P.pressure.map((x,i)=>Math.max(0,x+(i===target?added:0)-(i===second?removed:0)));
      const bad=roles.indexOf('criminal');
      if(student(role)&&bad>=0&&bad!==me&&left>0)pts[bad]+=.29*canPush;
      for(const x of pts){maximum=Math.max(maximum,x);minimum=Math.min(minimum,x);}
      function jail(i){
        if(!P.otherTurns&&!left)return Number(pts[i]===maximum&&maximum>minimum);
        const peers=pts.filter((_,j)=>j!==i),diff=pts[i]-Math.max(...peers);
        if(maximum===minimum)return .12;
        return sigmoid((diff+.55)/(.6+P.otherTurns*.09));
      }
      let alien=0,infect=0,criminal=0,students=0,accomplices=0,homes=0;
      for(let i=0;i<n;i++){
        const t=i===me?role:roles[i];
        if(t==='alien')alien=jail(i);
        else if(t==='infected')infect=1-success;
        else if(t==='criminal')criminal=1-jail(i);
        else if(t==='accomplice')accomplices++;
        else if(t==='home')homes++;
        else students++;
      }
      const pass1=(1-alien),pass2=pass1*(1-infect),pass3=pass2*(1-criminal);
      let win=student(role)?pass3*success:role==='alien'?alien:role==='infected'?pass1*infect:role==='home'?pass3*(students?1-success:1):pass2*criminal;
      const share=student(role)?students:role==='home'?homes:role==='criminal'||role==='accomplice'?1+accomplices:1;
      win*=.6+.4/Math.max(1,share);
      if(role!=='criminal'&&hand.includes('criminal')){
        const canTrade=hand.some(t=>['home','lady','news','class'].includes(t));
        win*=canTrade?.65:Math.min(.35,.06*P.otherTurns);
      }
      best=Math.max(best,win);
    }
    return best;
  }
  function altScore(v,P,x,ranks){
    const q=v.prompt,k=q.kind,me=v.player,w=P.w, hand=v.hand.map(c=>c.type);
    const without=t=>{const h=hand.slice();h.splice(h.indexOf(t),1);return h;};
    const base=(h,delta=0,target=-1,p=0)=>evaluate(v,P,h,delta,target,p);
    const takeSwap=(give,get,target)=>{
      const h=without(give).concat(get);
      const roles=P.roles.slice();
      if(target!=null && roles[target]===get){
        const others=w.hands[target].slice();others.splice(others.indexOf(get),1);others.push(give);
        roles[target]=others.reduce((a,b)=>preference(b,P.early,.25)>preference(a,P.early,.25)?b:a);
      }
      return evaluate(v,P,h,0,-1,0,-1,0,roles);
    };
    if(k==='action'){
      const h=without(x.type),p=points(x.type);
      if(x.mode==='emb')return base(h,p);
      if(x.mode==='sus')return base(h,0,x.target,p);
      let val=base(h),info=.0;
      if(x.type==='health'){
        const choices=v.used.flatMap((u,i)=>i===me?[]:u.filter(c=>c.type!=='health'));
        for(const c of choices)val=Math.max(val,base(h.concat(c.type))+.025);
      }else if(x.type==='infected'&&h.length>1&&w.emb.length){
        val=.35*val+.65*Math.max(...w.emb.map(t=>base(h.concat(t),-points(t))));
      }else if(x.type==='home'&&w.emb.length){
        const slot=ranks.slot%w.emb.length;
        val=Math.max(...h.map(g=>{const a=h.slice();a.splice(a.indexOf(g),1,w.emb[slot]);return base(a,points(g)-points(w.emb[slot]));}));
      }else if(['lady','class','news'].includes(x.type)&&w.hands.some((_,i)=>i!==me&&!v.done[i])){
        const pool=w.hands.flatMap((a,i)=>i===me||v.done[i]?[]:a);
        const t=pool[ranks.card%pool.length];
        const next=h.slice(),give=next.reduce((a,b)=>preference(a,P.early,.24)<preference(b,P.early,.24)?a:b);
        next.splice(next.indexOf(give),1,t);
        val=x.type==='lady'?Math.max(val,base(next)):base(next);
      }else if(x.type==='talent'||x.type==='discipline'||x.type==='library')info=h.length>1?.022:0;
      else if(x.type==='accomplice'&&w.sus.some(s=>s.length))info=.02;
      return val+info;
    }
    if(k==='recover_used')return base(hand.concat(x.type));
    if(k==='home_give'){const t=w.emb[q.context.slot];return base(without(x.type).concat(t),points(x.type)-points(t));}
    if(k==='emb_slot'){
      const t=w.emb[x.id];
      if(q.context.skill==='infected')return base(hand.concat(t),-points(t));
      return Math.max(...hand.map(g=>base(without(g).concat(t),points(g)-points(t))));
    }
    if(k==='lady_return'){
      const roles=P.roles.slice(),t=q.context.target;
      if(!w.hands[t].length||preference(x.type,P.early,.3)>preference(roles[t],P.early,.3))roles[t]=x.type;
      return evaluate(v,P,without(x.type),0,-1,0,-1,0,roles);
    }
    if(k==='exchange'||k==='news_pass'){
      let other=q.context.target;
      if(k==='news_pass'){do{other=(other+v.n-1)%v.n;}while(other===me||v.done[other]);}
      const h=w.hands[other], c=h[ranks.card%h.length];
      return takeSwap(x.type,c,k==='exchange'?other:null);
    }
    if(k==='target'){
      const pool=w.hands[x.id];
      if(q.context.skill==='discipline')return pool.length===1?.24:.3+1/(pool.length+1);
      const c=pool[ranks.card%pool.length];
      return Math.max(...hand.map(g=>takeSwap(g,c,x.id)),q.context.skill==='lady'?base(hand):0);
    }
    if(k==='alien_signal'){
      const likely=hand.includes('alien')&&hand.every(t=>t==='alien'||preference(t,P.early,.4)<3.8);
      return x.id==='yes'?(likely?.7:.25):.42;
    }
    const move=(from,to,p)=>evaluate(v,P,hand,0,to,p,from,p);
    if(k==='sus_from')return Math.max(...w.sus[x.id].flatMap(t=>w.sus.map((_,j)=>j===me||j===x.id?-1:move(x.id,j,points(t)))));
    if(k==='sus_slot')return Math.max(...w.sus.map((_,j)=>j===me||j===q.context.target?-1:move(q.context.target,j,points(w.sus[q.context.target][x.id]))));
    if(k==='sus_to'){const from=q.context.from, p=w.sus[from].reduce((s,t)=>s+points(t),0)/w.sus[from].length;return move(from,x.id,p);}
    throw Error('Unknown prompt '+k);
  }
  function* iterate(v,r,budget=v.n===3?4:8,stats){
    const opts=v.prompt.options;
    if(opts.length===1)return opts[0].id;
    const m=buildModel(E,v),scores=new Map(), flat=[];
    for(const x of opts){
      const key=x.mode?[x.type,x.mode,x.target].join('/'):x.type?[x.type,x.owner].join('/'):x.id;
      if(!scores.has(key)){scores.set(key,0);flat.push([key,x]);}
    }
    let accepted=0;
    for(let i=0;i<budget;i++){
      yield;
      const w=drawWorld(m,r);if(!w){if(stats)stats.rejected++;continue;}
      accepted++;const proj=makeProjection(v,w,r),ranks={card:r()*65536|0,slot:r()*65536|0};
      for(const [key,x] of flat)scores.set(key,scores.get(key)+altScore(v,proj,x,ranks));
    }
    if(stats){stats.samples+=accepted;if(!accepted)stats.fallback++;}
    if(!accepted)return E.basicAI(v,r);
    const fallback=E.basicAI(v,r),preferred=opts.find(x=>x.id===fallback);
    let best=-Infinity,id;
    for(const [key,x] of flat){
      const same=preferred.id===x.id||(preferred.type&&preferred.type===x.type&&x.mode===preferred.mode&&x.target===preferred.target&&x.owner===preferred.owner);
      const s=scores.get(key)/accepted+(same?.033:0)+r()*.012;
      if(s>best){best=s;id=x.id;}
    }
    return id;
  }
  function choose(...args){
    const steps=iterate(...args);
    let step=steps.next();
    while(!step.done)step=steps.next();
    return step.value;
  }
  choose.iterate=iterate;
  return choose;
};

'use strict';
const createCharacterAI=(E,buildModel,drawWorld)=>{
  const points=t=>E.DATA[t][1];
  const student=t=>E.DATA[t][3]===4;
  const sum=a=>a.reduce((v,x)=>v+points(x),0);
  const sigmoid=x=>1/(1+Math.exp(-Math.min(25,Math.max(-25,x))));
  function traits(v,i=v.player){return v.cast?.[i]?.traits||{skill:5,aggression:5,risk:5,patience:5,bluff:5,targetMode:'none'};}
  const coop=t=>(10-t.aggression+10-t.risk+t.patience)/30;
  function affinity(v,i,j){const a=v.cast?.[i],b=v.cast?.[j];if(!a||!b)return 0;const rel=a.relations?.find(z=>z.id===b.id);return !rel?0:rel.type==='rival'?-.8:rel.type==='ally'?.35*(rel.strength||1):.18;}
  function preference(t,emb,jail){
    if(t==='criminal')return 5.1-2.3*jail;
    if(t==='infected')return 5.6-5.2*emb;
    if(t==='alien')return .55+6*jail;
    if(t==='accomplice')return 2.8;
    if(t==='home')return .35;
    return 2.2+1.35*emb;
  }
  function makeProjection(v,w,r){
    const me=v.player, n=v.n, noise=Array.from({length:n},()=>r());
    const future=w.hands.map((h,i)=>Math.max(0,h.length-1));
    const raw=w.sus.map(sum), maximum=Math.max(...raw);
    const initial=sum(w.emb);
    const early=sigmoid((initial+future.reduce((a,b)=>a+b,0)*.55-v.target+.5)/1.6);
    const roles=w.hands.map((hand,i)=>{
      let best=-Infinity,role;
      for(const t of hand){
        const jail=maximum>0?sigmoid((raw[i]-maximum+.25)*2):.18;
        const tr=traits(v,i);const value=preference(t,early,jail)+(r()-.5)*1.1+(t==='criminal'?3:0)+(student(t)?(coop(tr)-.5)*2.8:t==='alien'?(tr.risk-5)*.16:t==='infected'?(tr.bluff-5)*.12:0);
        if(value>best){best=value;role=t;}
      }
      return role;
    });
    // Forecast opponents' remaining contributions. The candidate's own remaining
    // cards are evaluated separately for each possible final identity.
    let extra=0;
    const pressure=raw.slice();
    for(let i=0;i<n;i++)if(i!==me){
      const cards=w.hands[i].slice();cards.splice(cards.indexOf(roles[i]),1);
      for(const t of cards){
        let p=points(t), roll=r(), tr=traits(v,i);
        if(t==='criminal')continue;
        if((roles[i]==='infected'?p<=0&&roll<.35:roles[i]==='criminal'||roles[i]==='accomplice'?roll<.14:p>0&&roll<(.55+.35*coop(tr))))extra+=p;
        else if(roll>.52 && p>0){
          const other=Array.from({length:n},(_,k)=>k).filter(k=>k!==i);
          const target=other.reduce((a,b)=>(raw[b]*.22+noise[b]-affinity(v,i,b)>raw[a]*.22+noise[a]-affinity(v,i,a))?b:a);
          pressure[target]+=p;
        }
      }
    }
    return {w,roles,noise,pressure,total:initial+extra,raw,future,early,otherTurns:future.reduce((a,b,i)=>a+(i===me?0:b),0)};
  }
  function evaluate(v,P,hand,delta=0,target=-1,added=0,second=-1,removed=0,roleChanges=null){
    const n=v.n, me=v.player, roles=roleChanges||P.roles;
    const potential=hand.reduce((s,t)=>s+Math.max(0,points(t)),0);
    let best=-1; const tr=traits(v);
    for(const role of new Set(hand)){
      const left=hand.length-1, canPush=role==='infected'?0:Math.max(0,potential-Math.max(0,points(role)));
      const effort=student(role)?.83:role==='criminal'||role==='accomplice'?.53:0;
      const expected=P.total+delta+effort*canPush;
      const success=P.otherTurns+left===0?Number(expected>=v.target):sigmoid((expected-v.target+.5)/(.62+P.otherTurns*.13+left*.08));
      let maximum=0, minimum=Infinity;
      const pts=P.pressure.map((x,i)=>Math.max(0,x+(i===target?added:0)-(i===second?removed:0)));
      const bad=roles.indexOf('criminal');
      if(student(role)&&bad>=0&&bad!==me&&left>0)pts[bad]+=.29*canPush;
      for(const x of pts){maximum=Math.max(maximum,x);minimum=Math.min(minimum,x);}
      function jail(i){
        if(!P.otherTurns&&!left)return Number(pts[i]===maximum&&maximum>minimum);
        const peers=pts.filter((_,j)=>j!==i),diff=pts[i]-Math.max(...peers);
        if(maximum===minimum)return .12;
        return sigmoid((diff+.55)/(.6+P.otherTurns*.09));
      }
      let alien=0,infect=0,criminal=0,students=0,accomplices=0,homes=0;
      for(let i=0;i<n;i++){
        const t=i===me?role:roles[i];
        if(t==='alien')alien=jail(i);
        else if(t==='infected')infect=1-success;
        else if(t==='criminal')criminal=1-jail(i);
        else if(t==='accomplice')accomplices++;
        else if(t==='home')homes++;
        else students++;
      }
      const pass1=(1-alien),pass2=pass1*(1-infect),pass3=pass2*(1-criminal);
      let win=student(role)?pass3*success:role==='alien'?alien:role==='infected'?pass1*infect:role==='home'?pass3*(students?1-success:1):pass2*criminal;
      const share=student(role)?students:role==='home'?homes:role==='criminal'||role==='accomplice'?1+accomplices:1;
      win*=.6+.4/Math.max(1,share);
      // Strategic utility is independent of personality; cast affects prediction.
      if(role!=='criminal'&&hand.includes('criminal')){
        const canTrade=hand.some(t=>['home','lady','news','class'].includes(t));
        win*=canTrade?.65:Math.min(.35,.06*P.otherTurns);
      }
      best=Math.max(best,win);
    }
    return best;
  }
  function altScore(v,P,x,ranks){
    const q=v.prompt,k=q.kind,me=v.player,w=P.w, hand=v.hand.map(c=>c.type);
    const without=t=>{const h=hand.slice();h.splice(h.indexOf(t),1);return h;};
    const base=(h,delta=0,target=-1,p=0)=>evaluate(v,P,h,delta,target,p);
    const takeSwap=(give,get,target)=>{
      const h=without(give).concat(get);
      const roles=P.roles.slice();
      if(target!=null && roles[target]===get){
        const others=w.hands[target].slice();others.splice(others.indexOf(get),1);others.push(give);
        roles[target]=others.reduce((a,b)=>preference(b,P.early,.25)>preference(a,P.early,.25)?b:a);
      }
      return evaluate(v,P,h,0,-1,0,-1,0,roles);
    };
    if(k==='action'){
      const h=without(x.type),p=points(x.type);
      if(x.mode==='emb')return base(h,p);
      if(x.mode==='sus')return base(h,0,x.target,p);
      let val=base(h),info=.0;
      if(x.type==='health'){
        const choices=v.used.flatMap((u,i)=>i===me?[]:u.filter(c=>c.type!=='health'));
        for(const c of choices)val=Math.max(val,base(h.concat(c.type))+.025);
      }else if(x.type==='infected'&&h.length>1&&w.emb.length){
        val=.35*val+.65*Math.max(...w.emb.map(t=>base(h.concat(t),-points(t))));
      }else if(x.type==='home'&&w.emb.length){
        const slot=ranks.slot%w.emb.length;
        val=Math.max(...h.map(g=>{const a=h.slice();a.splice(a.indexOf(g),1,w.emb[slot]);return base(a,points(g)-points(w.emb[slot]));}));
      }else if(['lady','class','news'].includes(x.type)&&w.hands.some((_,i)=>i!==me&&!v.done[i])){
        const pool=w.hands.flatMap((a,i)=>i===me||v.done[i]?[]:a);
        const t=pool[ranks.card%pool.length];
        const next=h.slice(),give=next.reduce((a,b)=>preference(a,P.early,.24)<preference(b,P.early,.24)?a:b);
        next.splice(next.indexOf(give),1,t);
        val=x.type==='lady'?Math.max(val,base(next)):base(next);
      }else if(x.type==='talent'||x.type==='discipline'||x.type==='library')info=h.length>1?.022:0;
      else if(x.type==='accomplice'&&w.sus.some(s=>s.length))info=.02;
      return val+info;
    }
    if(k==='recover_used')return base(hand.concat(x.type));
    if(k==='home_give'){const t=w.emb[q.context.slot];return base(without(x.type).concat(t),points(x.type)-points(t));}
    if(k==='emb_slot'){
      const t=w.emb[x.id];
      if(q.context.skill==='infected')return base(hand.concat(t),-points(t));
      return Math.max(...hand.map(g=>base(without(g).concat(t),points(g)-points(t))));
    }
    if(k==='lady_return'){
      const roles=P.roles.slice(),t=q.context.target;
      if(!w.hands[t].length||preference(x.type,P.early,.3)>preference(roles[t],P.early,.3))roles[t]=x.type;
      return evaluate(v,P,without(x.type),0,-1,0,-1,0,roles);
    }
    if(k==='exchange'||k==='news_pass'){
      let other=q.context.target;
      if(k==='news_pass'){do{other=(other+v.n-1)%v.n;}while(other===me||v.done[other]);}
      const h=w.hands[other], c=h[ranks.card%h.length];
      return takeSwap(x.type,c,k==='exchange'?other:null);
    }
    if(k==='target'){
      const pool=w.hands[x.id];
      if(q.context.skill==='discipline')return pool.length===1?.24:.3+1/(pool.length+1);
      const c=pool[ranks.card%pool.length];
      return Math.max(...hand.map(g=>takeSwap(g,c,x.id)),q.context.skill==='lady'?base(hand):0);
    }
    if(k==='alien_signal'){
      const tr=traits(v), max=Math.max(...P.raw), pressure=P.raw[me], jail=max>0?sigmoid((pressure-max+.25)*2):.18;
      const signal=hand.includes('alien') && !hand.includes('criminal');
      const alternative=Math.max(0,...hand.filter(t=>t!=='alien').map(t=>preference(t,P.early,jail)));
      const intent=sigmoid((preference('alien',P.early,Math.min(.95,jail+.38))-alternative)*1.2+(tr.risk-5)*.17);
      const benefit=(1-jail)*intent*(.24+.045*tr.bluff), harm=(1-intent)*(.25+.035*(10-tr.risk));
      return x.id==='yes'&&signal?.45+benefit-harm:.45;
    }
    const move=(from,to,p)=>evaluate(v,P,hand,0,to,p,from,p);
    if(k==='sus_from')return Math.max(...w.sus[x.id].flatMap(t=>w.sus.map((_,j)=>j===me||j===x.id?-1:move(x.id,j,points(t)))));
    if(k==='sus_slot')return Math.max(...w.sus.map((_,j)=>j===me||j===q.context.target?-1:move(q.context.target,j,points(w.sus[q.context.target][x.id]))));
    if(k==='sus_to'){const from=q.context.from, p=w.sus[from].reduce((s,t)=>s+points(t),0)/w.sus[from].length;return move(from,x.id,p);}
    throw Error('Unknown prompt '+k);
  }
  function* iterate(v,r,budget,stats,cast){
    v={...v,cast};const tr=traits(v);budget=budget??Math.max(2,Math.round((v.n===3?4:8)*(.45+.055*tr.skill)));
    if(tr.random)return E.randomAI(v,r);
    const opts=v.prompt.options;
    if(opts.length===1)return opts[0].id;
    const m=buildModel(E,v),scores=new Map(), flat=[];
    for(const x of opts){
      const key=x.mode?[x.type,x.mode,x.target].join('/'):x.type?[x.type,x.owner].join('/'):x.id;
      if(!scores.has(key)){scores.set(key,0);flat.push([key,x]);}
    }
    let accepted=0;
    for(let i=0;i<budget;i++){
      yield;
      const w=drawWorld(m,r);if(!w){if(stats)stats.rejected++;continue;}
      accepted++;const proj=makeProjection(v,w,r),ranks={card:r()*65536|0,slot:r()*65536|0};
      for(const [key,x] of flat)scores.set(key,scores.get(key)+altScore(v,proj,x,ranks));
    }
    if(stats){stats.samples+=accepted;if(!accepted)stats.fallback++;}
    if(!accepted)return E.basicAI(v,r);
    const phase=Math.max(0,Math.min(1,1-(v.counts.reduce((a,b)=>a+b,0)-v.n)/(E.deck(v.n).length-v.n)));
    const decisive=v.hand.length<=2||phase>.85;
    const top=Math.max(...flat.map(([key])=>scores.get(key)/accepted));
    const margin=decisive?.012:(.038+(10-tr.skill)*.005)*(1-.40*phase);
    let best=-Infinity,id,chosenRaw;
    for(const [key,x] of flat){
      const raw=scores.get(key)/accepted;
      if(top-raw>margin+1e-10)continue;
      let bias=0;
      if(x.mode==='emb'){
        const viableStudent=v.hand.some(c=>c.id!==x.card&&student(c.type));
        // A small cooperative tie-break when a student identity is still available.
        bias=((coop(tr)-.5)*.09+(viableStudent&&points(x.type)>0?.035:0))*(points(x.type)>0?1:.12);
      }
      if(x.mode==='sus'){
        const a=affinity(v,v.player,x.target);bias=(tr.aggression-5)*.004-a*.024;
        const attacks=v.public.filter(e=>e.kind==='sus'&&e.actor===x.target&&e.target===v.player).length;
        bias+=Math.min(2,attacks)*.004*(tr.aggression/5);
        if(tr.targetMode==='human'&&v.cast?.[x.target]?.human)bias+=.006;
        if(tr.targetMode==='leader'&&v.counts[x.target]===Math.max(...v.counts))bias+=.006;
        if(tr.targetMode==='random')bias+=r()*.008;
      }
      if(x.mode==='skill'&&['talent','discipline','library'].includes(x.type))bias+=(tr.patience-5)*.004;
      if(v.prompt.kind==='alien_signal')bias=x.id==='yes'?(tr.bluff-5)*.012:0;
      const noise=.004+(10-tr.skill)*.003+(10-tr.patience)*.001;
      const scale=decisive?.18:1-.50*phase;
      const s=raw+scale*(bias+(r()-.5)*noise);
      if(s>best){best=s;id=x.id;chosenRaw=raw;}
    }
    if(stats){stats.gated=(stats.gated||0)+1;stats.gap=(stats.gap||0)+(top-chosenRaw);stats.maxGap=Math.max(stats.maxGap||0,top-chosenRaw);if(decisive){stats.decisive=(stats.decisive||0)+1;stats.decisiveMax=Math.max(stats.decisiveMax||0,top-chosenRaw);}}
    return id;
  }
  function choose(...args){
    const steps=iterate(...args);
    let step=steps.next();
    while(!step.done)step=steps.next();
    return step.value;
  }
  choose.iterate=iterate;
  return choose;
};

// Archive adapter: generator state is reconstructed from seed + legal decision journal.
// Rule engine and v0.4 policy above are kept unchanged.
const meta={id:'embalming-girl',name:'차가운 그녀가 눈을 뜨기 전에',version:'0.5.3',players:{min:3,max:6},minutes:20,campaign:null,autosave:{schema:1},net:{guests:1,multiGuests:3}};
const neutral={skill:5,aggression:5,risk:5,patience:5,bluff:5,targetMode:'none'};
const MASTER_V8_FALLBACK={"rapi":{"name":"라피","traits":{"skill":8,"aggression":4,"risk":2,"patience":9,"bluff":2,"targetMode":"none"},"relations":[]},"edel":{"name":"에델가르트","traits":{"skill":9,"aggression":8,"risk":6,"patience":5,"bluff":7,"targetMode":"leader"},"relations":[{"id":"yuno","type":"rival","strength":1}]},"yuno":{"name":"가사이 유노","traits":{"skill":6,"aggression":9,"risk":9,"patience":3,"bluff":5,"targetMode":"human"},"relations":[{"id":"edel","type":"rival","strength":1},{"id":"yukiteru","type":"ally","strength":3}]},"yukiteru":{"name":"아마노 유키테루","traits":{"skill":4,"aggression":2,"risk":3,"patience":5,"bluff":2,"targetMode":"none"},"relations":[{"id":"yuno","type":"friend","strength":1}]},"scarlet":{"name":"홍련","traits":{"skill":7,"aggression":5,"risk":7,"patience":6,"bluff":5,"targetMode":"none"},"relations":[]},"frieren":{"name":"프리렌","traits":{"skill":9,"aggression":3,"risk":4,"patience":10,"bluff":4,"targetMode":"none"},"relations":[{"id":"fern","type":"ally","strength":1},{"id":"stark","type":"ally","strength":1}]},"fern":{"name":"페른","traits":{"skill":8,"aggression":4,"risk":3,"patience":7,"bluff":3,"targetMode":"none"},"relations":[{"id":"frieren","type":"ally","strength":1},{"id":"stark","type":"ally","strength":1}]},"stark":{"name":"슈타르크","traits":{"skill":4,"aggression":3,"risk":5,"patience":4,"bluff":1,"targetMode":"none"},"relations":[{"id":"frieren","type":"ally","strength":1},{"id":"fern","type":"ally","strength":1}]},"levi":{"name":"리바이 아커만","traits":{"skill":10,"aggression":7,"risk":4,"patience":6,"bluff":3,"targetMode":"none"},"relations":[{"id":"erwin","type":"ally","strength":2},{"id":"eren","type":"ally","strength":1},{"id":"mikasa","type":"friend","strength":1}]},"eren":{"name":"에렌 예거","traits":{"skill":5,"aggression":8,"risk":9,"patience":2,"bluff":2,"targetMode":"none"},"relations":[{"id":"mikasa","type":"friend","strength":1},{"id":"levi","type":"friend","strength":1}]},"mikasa":{"name":"미카사 아커만","traits":{"skill":8,"aggression":5,"risk":3,"patience":7,"bluff":3,"targetMode":"none"},"relations":[{"id":"eren","type":"ally","strength":3},{"id":"levi","type":"friend","strength":1}]},"erwin":{"name":"엘빈 스미스","traits":{"skill":10,"aggression":4,"risk":9,"patience":6,"bluff":8,"targetMode":"none"},"relations":[{"id":"levi","type":"ally","strength":1}]},"shinchan":{"name":"짱구","traits":{"skill":2,"aggression":6,"risk":9,"patience":1,"bluff":4,"targetMode":"none"},"relations":[]},"chiikawa":{"name":"치이카와","traits":{"skill":2,"aggression":1,"risk":2,"patience":6,"bluff":0,"targetMode":"none"},"relations":[{"id":"hachiware","type":"ally","strength":1},{"id":"usagi","type":"friend","strength":1}]},"hachiware":{"name":"하치와레","traits":{"skill":3,"aggression":3,"risk":6,"patience":4,"bluff":2,"targetMode":"none"},"relations":[{"id":"chiikawa","type":"ally","strength":1},{"id":"usagi","type":"friend","strength":1}]},"usagi":{"name":"우사기","traits":{"skill":3,"aggression":8,"risk":10,"patience":0,"bluff":5,"targetMode":"random"},"relations":[{"id":"chiikawa","type":"friend","strength":1},{"id":"hachiware","type":"friend","strength":1}]},"yunseo":{"name":"윤서","traits":{"skill":1,"aggression":5,"risk":5,"patience":5,"bluff":0,"targetMode":"none","random":true},"relations":[]},"hitori":{"name":"고토 히토리","traits":{"skill":6,"aggression":1,"risk":2,"patience":8,"bluff":1,"targetMode":"none"},"relations":[{"id":"ryo","type":"friend","strength":1},{"id":"kita","type":"friend","strength":1}]},"ryo":{"name":"야마다 료","traits":{"skill":7,"aggression":5,"risk":6,"patience":7,"bluff":7,"targetMode":"none"},"relations":[{"id":"hitori","type":"friend","strength":1},{"id":"kita","type":"friend","strength":1}]},"kita":{"name":"키타 이쿠요","traits":{"skill":5,"aggression":4,"risk":5,"patience":5,"bluff":3,"targetMode":"none"},"relations":[{"id":"hitori","type":"friend","strength":1},{"id":"ryo","type":"ally","strength":1}]}};
const cache=new WeakMap();
const ai=createCharacterAI(EG,beliefModel,sampleWorld);
const seedFrom=r=>Math.floor(r.next()*4294967296)>>>0;
const clone=x=>JSON.parse(JSON.stringify(x));
function castFor(players){return players.map((p,i)=>{const master=MASTER_V8_FALLBACK[p.characterId],known=p.relations??master?.relations??[];const present=id=>players.some(o=>o.characterId===id);const rel=known.filter(x=>present(x.id)&&(x.type==='friend'||(x.type==='ally'&&p.allySeats===undefined)||(x.type==='rival'&&p.rivalSeats===undefined)));for(const k of p.allySeats||[]){if(players[k.seat]?.characterId)rel.push({id:players[k.seat].characterId,type:'ally',strength:k.strength||1});}for(const k of p.rivalSeats||[]){if(players[k]?.characterId)rel.push({id:players[k].characterId,type:'rival'});}return {id:p.characterId??null,name:p.name??master?.name??`P${i+1}`,human:!!p.human,traits:{...neutral,...master?.traits,...p.traits},relations:rel};});}
function newGame({players,options={},rng}){const s={seed:seedFrom(rng),n:players.length,journal:[],cast:castFor(players)};cache.set(s,{g:new EG.Game(s.n,s.seed),len:0});return s;}
function engine(s){let c=cache.get(s);if(!c||c.len!==s.journal.length){let g=new EG.Game(s.n,s.seed);for(const id of s.journal)g.submit(id);c={g,len:s.journal.length};cache.set(s,c);}return c.g;}
// Never transmit seed, replay journal, private signal recipient or other hands.
// The UI-shaped projection is not a replayable engine state.
function viewFor(s,seat){
 const g=engine(s),mine=g.prompt?.player===seat;
 return clone({n:s.n,turn:g.turn,start:g.start,done:g.done,hands:g.hands.map((h,i)=>i===seat?h:h.map(()=>null)),sus:g.sus.map(h=>h.map(()=>null)),emb:g.emb.map(()=>null),used:g.used,public:g.public,private:g.private.map((p,i)=>i===seat?p:[]),prompt:mine?g.prompt:null,shownSeat:g.prompt?.kind==='alien_signal'&&!mine?g.turn:g.prompt?.player??null,result:g.result,speechHistory:s.speechHistory||[]});
}
const currentSeat=s=>engine(s).prompt?.player??-1;
const isOver=s=>!!engine(s).result;
const legalMoves=s=>engine(s).prompt?.options.map(o=>({id:o.id}))??[];
function applyMove(s,m,rng){let g=engine(s);if(!g.prompt?.options.some(o=>o.id===m?.id))throw Error('illegal move');g.submit(m.id);s.journal.push(m.id);cache.set(s,{g,len:s.journal.length});}
function botChoose(s,traits,rng,opts={}){const g=engine(s),i=g.prompt.player,v=g.view(i),cast=clone(s.cast);cast[i].traits={...neutral,...cast[i].traits,...traits};if(opts.allySeats||opts.rivalSeats){const rel=(cast[i].relations||[]).filter(x=>x.type==='friend');for(const a of opts.allySeats||[]){const k=a.seat;if(cast[k]?.id!=null)rel.push({id:cast[k].id,type:'ally',strength:a.strength||1});}for(const k of opts.rivalSeats||[])if(cast[k]?.id!=null)rel.push({id:cast[k].id,type:'rival'});cast[i].relations=rel;}return {move:{id:ai(v,()=>rng.next(),undefined,undefined,cast)},reason:traits?.random?'random':'character-v04'};}
function result(s){const r=engine(s).result;if(!r)throw Error('not finished');return {ranking:r.roles.map((role,seat)=>({seat,rank:r.winners.includes(seat)?1:2,score:r.points[seat]})),summary:`조합 ${r.total}/${12-s.n} MP · ${r.winners.length?'우선순위 '+r.priority:'전원 패배'}`,detail:{roles:r.roles,points:r.points,jailed:r.jailed,winners:r.winners,total:r.total,success:r.success,priority:r.priority}};}
const roles=Object.keys(EG.DATA);
const labels={action:'카드를 고르고 사용 방법을 선택해.',target:'대상을 선택해.',exchange:'교환할 카드 선택',alien_signal:'조사에 어떤 신호를 보낼까?',recover_used:'회수할 특기 선택',lady_return:'반환할 카드 선택',news_pass:'전달할 카드 선택',home_give:'조합에 넣을 카드 선택',emb_slot:'조합 카드 위치 선택',sus_from:'의혹을 가져올 대상',sus_slot:'옮길 의혹 위치',sus_to:'의혹을 보낼 대상'};
// Public-only dramatic events. No private hand, observation, score or AI intent.
function publicDialogueEvents(log,from=0,profiles=[]){
 const out=[];
 const add=(seat,key,eventId,targetSeat,reply=false)=>out.push({seat,key,eventId,...(targetSeat===undefined?{}:{targetSeat}),reply});
 for(let i=from;i<log.length;i++){
  const e=log[i],past=log.slice(0,i),id='public:'+i;
  if(e.kind==='emb')add(e.actor,'emb',id);
  else if(e.kind==='sus'){
   const counter=past.some(x=>x.kind==='sus'&&x.actor===e.target&&x.target===e.actor);
   add(e.actor,counter?'counter':'accuse',id,e.target);
   const attackers=new Set(past.filter(x=>x.kind==='sus'&&x.target===e.target).map(x=>x.actor));attackers.add(e.actor);
   const contributed=past.some(x=>x.kind==='emb'&&x.actor===e.target);
   const tr=profiles[e.target]?.traits;
   // A public, character-driven taunt. It is intentionally NOT linked to owning the alien.
   const bait=attackers.size>=2&&tr&&!tr.random&&((tr.bluff??0)>=6||(tr.risk??0)>=8)&&((i+e.target)%3!==0);
   add(e.target,bait?'defend.bait':attackers.size>=2?'defend.pile':contributed?'defend.contrib':'defend',id,e.actor,true);
  }else if(e.kind==='skill')add(e.actor,['talent','discipline','library'].includes(e.type)?'investigate':'skill',id);
  else if(e.kind==='exchange')add(e.actor,'exchange',id,e.target);
  else if(e.kind==='emb_remove'||e.kind==='emb_swap')add(e.player,'emb.change',id);
  else if(e.kind==='locked')add(e.player,'locked',id);
 }
 return out;
}
function resultDialogueEvents(r,n){
 return Array.from({length:n},(_,seat)=>({seat,key:r.winners.includes(seat)?(r.priority<=2?'twist':'win'):'lose',eventId:'result:'+seat,reply:false}));
}
function seededPolicy(s,p,i){
 const r=EG.rng((s.seed^0x9e3779b9^Math.imul(s.journal.length+1,7919))>>>0);
 return game.botChoose(s,p.traits,{next:r,pick:a=>a[Math.floor(r()*a.length)]},{seat:i,allySeats:p.allySeats,rivalSeats:p.rivalSeats}).move;
}
// Resolve secret bot responses before drawing; preserve identical per-journal RNG.
function drainPrivateSignals(s,players,human){
 let count=0,g=engine(s);
 while(g.prompt?.kind==='alien_signal'&&g.prompt.player!==human){
  if(++count>s.n)throw Error('private signal loop');
  const i=g.prompt.player;applyMove(s,seededPolicy(s,players[i],i));
 }
 return count;
}
function mount(container,ctx){
 const root=document.createElement('div');root.className='g-embalming-girl';container.append(root);const style=document.createElement('style');style.textContent=CSS+"[data-ui-theme] .g-embalming-girl .eg-panel[data-ui-role]:not(#_):not(#_){min-width:0;padding:10px}[data-ui-theme] .g-embalming-girl .eg-seat[data-ui-role]:not(#_):not(#_){padding:8px;min-width:0}[data-ui-theme] .g-embalming-girl .eg-current{outline:2px solid #a6c6b7;outline-offset:-2px}[data-ui-theme] .g-embalming-girl .eg-avatar[data-ui-role]{width:42px;height:42px;padding:4px;flex:none;overflow:visible}[data-ui-theme] .g-embalming-girl .eg-avatar>.av{width:100%!important;height:100%!important;min-width:0;min-height:0;margin:0!important;border-radius:50%;overflow:hidden}[data-ui-theme] .g-embalming-girl .eg-bubble[data-ui-role]:not(#_):not(#_){padding:5px 7px;overflow-wrap:anywhere}[data-ui-theme] .g-embalming-girl .eg-btn[data-ui-role]:not(#_):not(#_){min-height:44px;padding:5px 8px}[data-ui-theme] .g-embalming-girl .eg-ident b{min-width:0;overflow-wrap:anywhere}[data-ui-theme] .g-embalming-girl .eg-hand{min-width:0}[data-ui-theme] .g-embalming-girl .eg-muted{color:var(--uik-light);opacity:.8}@media(max-width:600px){[data-ui-theme] .g-embalming-girl .eg-panel[data-ui-role]:not(#_):not(#_){padding:6px}[data-ui-theme] .g-embalming-girl .eg-seat[data-ui-role]:not(#_):not(#_){padding:5px}[data-ui-theme] .g-embalming-girl .eg-avatar[data-ui-role]{width:30px;height:30px;padding:3px}[data-ui-theme] .g-embalming-girl .eg-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}";style.textContent+=MOBILE_PORTRAIT_CSS;root.append(style);
 const content=document.createElement('div');content.className='eg-content';root.append(content);
 const fx=ctx.fx?.scope?.(root),net=ctx.net,host=net?.role==='host',guest=net?.role==='guest',offs=[],remote=seat=>host&&net.isRemote(seat);let waiting=false,lost=!!net?.lost,lastRev=guest?net.rev:-1;let s=guest?net.view:ctx.resumeState?clone(ctx.resumeState):newGame({players:ctx.players,rng:ctx.rng});
 const state=()=>guest?s:engine(s),over=()=>!!state().result,localPrompt=()=>!waiting&&!lost&&state().prompt?.player===human?state().prompt:null;
 // Seat relationships are supplied by the archive; keep master skill boosts as provided.
 if(!guest)s.cast=castFor(ctx.players); const human=guest?net.seat:ctx.players.findIndex(p=>p.human);let timer=null,replyTimer=null,dead=false,paused=false,selected=null,finished=false,revealStage=over()?Math.max(0,Math.min(2,Number(s.revealStage)||0)):0,fastSpeech=false;
 let speech=Array.isArray(s.speechHistory)?s.speechHistory.filter(x=>x&&typeof x.text==='string'&&Number.isInteger(x.seat)).slice(-80):[];if(revealStage<2)speech=speech.filter(x=>!String(x.eventId).startsWith('result:'));s.speechHistory=speech;const bubbles=new Map();
 const el=(tag,cl='',txt)=>{let e=document.createElement(tag);if(cl)e.className=cl;if(txt!==undefined)e.textContent=txt;return e;};
 const button=(txt,fn,cl='')=>{let e=el('button','eg-btn '+cl,txt);e.type='button';if(!cl.includes('eg-card'))e.dataset.uiRole=cl.includes('eg-primary')?'button-primary':txt.includes('의혹')?'button-danger':'button-secondary';e.onclick=fn;return e;};
 const panel=(title)=>{let e=el('section','eg-panel');e.dataset.uiRole='panel-standard';if(title)e.append(el('h3','',title));return e;};
 const slot=(g,i=0)=>(ctx.artAt?ctx.artAt(g)?.[i]:ctx.art?.(g)?.[i])||null;
 const art=(e,url)=>{if(url)e.style.backgroundImage=`url(${JSON.stringify(url)})`;};
 function symbol(e,key){const url=slot(key);if(url){const i=el('span','eg-art-icon');i.style.backgroundImage='url('+JSON.stringify(url)+')';e.append(i);}return e;}
 art(root,slot('bg'));
 const nm=i=>ctx.players[i]?.name||`P${i+1}`;
 const logText=e=>e.text.replace(/P(\d+)/g,(_,x)=>nm(Number(x)-1));
 function bot(i){const p=ctx.players[i];return !!p&&!p.human&&!p.remote&&!!p.characterId;}
 function say(e){
  if(guest||dead||finished||!bot(e.seat)||speech.some(x=>x.seat===e.seat&&x.key===e.key&&x.eventId===e.eventId))return false;
  const opts={eventId:e.eventId};if(e.targetSeat!==undefined)opts.targetSeat=e.targetSeat;
  const text=ctx.dialogue?ctx.dialogue.say(e.seat,e.key,opts):(['intro','win','twist','lose'].includes(e.key)?ctx.say?.(e.seat,e.key==='intro'?'start':e.key==='lose'?'lose':'win'):null);
  if(!text)return false;
  const row={seat:e.seat,key:e.key,eventId:e.eventId,text,...(e.targetSeat===undefined?{}:{targetSeat:e.targetSeat})};
  speech.push(row);if(speech.length>80)speech.splice(0,speech.length-80);
  const duration=ctx.readMs?.(text)??Math.max(3500,2200+text.length*95);
  bubbles.set(e.seat,{row,until:Date.now()+Math.max(3500,duration)});
  return true;
 }
 function utterance(e,cl='eg-utterance'){
  const row=el('div',cl);if(cl==='eg-bubble')row.dataset.uiRole='bubble-speech';row.dataset.speaker=e.seat;
  if(e.targetSeat!==undefined)row.dataset.target=e.targetSeat;
  row.append(el('b','',nm(e.seat)+(e.targetSeat===undefined?'':' → '+nm(e.targetSeat))),el('span','',e.text));return row;
 }
 function paintSpeech(){
  if(dead)return;
  for(const seat of root.querySelectorAll('.eg-seat')){
   const node=seat.querySelector('.eg-bubble-slot'),b=bubbles.get(Number(seat.dataset.seat));
   if(node){node.replaceChildren();if(b&&b.until>Date.now())node.append(utterance(b.row,'eg-bubble'));}
  }
  const stage=root.querySelector('.eg-talk-feed');
  if(stage){stage.replaceChildren();for(const row of speech.slice(-80).reverse())stage.append(utterance(row));if(!speech.length)stage.append(el('p','eg-muted','아직 공개 발언이 없습니다.'));}
 }
 function save(){if(dead||finished)return;if(host)net.refreshState(s);else if(!guest)ctx.autosave?.(clone(s));}
 function publicTalk(from){
  clearTimeout(replyTimer);replyTimer=null;
  const g=engine(s),events=publicDialogueEvents(g.public,from,s.cast);
  const order={counter:0,accuse:0,exchange:1,'emb.change':1,investigate:2,emb:3,locked:4,skill:5};
  const primary=events.filter(x=>!x.reply).sort((a,b)=>(order[a.key]??9)-(order[b.key]??9));
  let spoken=false;for(const e of primary){if(say(e)){spoken=true;break;}}
  const reply=events.find(e=>e.reply&&bot(e.seat));
  if(reply){
   if(!spoken)say(reply);
   else {const at=g.public.length;replyTimer=setTimeout(()=>{replyTimer=null;if(dead||finished||engine(s).public.length!==at)return;if(say(reply)){paintSpeech();save();}},ctx.delay?.(700)??700);}
  }
 }
 function finalTalk(){const r=state().result;for(const e of resultDialogueEvents(r,s.n).sort((a,b)=>Number(r.winners.includes(b.seat))-Number(r.winners.includes(a.seat))))say(e);}
 function advanceReveal(){
  if(dead||finished||!state().result||revealStage>=2)return;
  revealStage++;s.revealStage=revealStage;if(revealStage===2){clearTimeout(replyTimer);finalTalk();}
  draw();save();
  if(revealStage===1){const rows=[...root.querySelectorAll('.eg-reveal-role')];fx?.play('reveal',{els:rows,power:1});}
  else{const won=state().result.winners.includes(human);Promise.resolve(fx?.play('reveal',{els:[...root.querySelectorAll('.eg-result-role')],power:1})).then(()=>{if(!dead&&!finished&&revealStage===2)fx?.play(won?'win':'lose',{el:root.querySelector('.eg-handpanel'),text:won?'승리':'패배'});});}
 }
 function backs(n,mode=''){let e=el('div','eg-stack');for(let i=0;i<n;i++){let b=el('span','eg-back '+mode,String(i+1));art(b,slot('back'));e.append(b);}return e;}
 function card(c,fn){
  const d=EG.DATA[c.type],b=fn?button('',fn,'eg-card'):el('div','eg-card'),frame=slot('frame'),portrait=slot('portraits',roles.indexOf(c.type));
  if(fn)b.dataset.egCard=String(c.id);if(c.id===selected&&fn)b.classList.add('eg-selected');
  if(frame)b.classList.add('eg-framed');
  const pic=el('span','eg-picture');art(pic,portrait);b.append(pic);
  if(frame){const border=el('span','eg-frame-layer');art(border,frame);b.append(border);}
  const title=el('b','eg-card-name',d[0]),mp=el('span','eg-card-mp');mp.append(el('span','eg-mp-label','MP'),el('strong','eg-mp-number',String(d[1])));
  b.append(title,mp);
  b.setAttribute?.('aria-label',d[0]+' MP '+d[1]+(fn?' 상세 보기':''));return b;
 }
 function actionLabel(o,q){return q.kind==='action'?(o.mode==='emb'?'조합':o.mode==='skill'?'특기':nm(o.target)+' 의혹'):o.label.replace(/P(\d+)/g,(_,n)=>nm(Number(n)-1));}
 function actionButton(o,q){const b=button(actionLabel(o,q),()=>act({id:o.id}),o.mode==='emb'?'eg-primary':'');return q.kind==='action'?symbol(b,'icon-'+o.mode):b;}
 function closeCard(){selected=null;draw();}
 function cardPopup(g,q){
  if(!selected||g.result)return;
  const cc=g.hands[human].find(x=>x.id===selected);if(!cc){selected=null;return;}
  const d=EG.DATA[cc.type],overlay=el('div','eg-card-overlay'),modal=el('section','eg-card-modal');
  modal.setAttribute?.('role','dialog');modal.setAttribute?.('aria-modal','true');modal.setAttribute?.('aria-label',d[0]+' 카드 상세');
  overlay.onclick=e=>{if(e.target===overlay)closeCard();};
  overlay.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();closeCard();}};
  const heading=el('div','eg-modal-heading'),close=button('닫기',closeCard,'eg-modal-close');heading.append(el('h3','',d[0]+' 카드'),close);modal.append(heading);
  const body=el('div','eg-modal-body'),info=el('div','eg-modal-info');info.append(el('b','eg-modal-label','특기'),el('p','',EG.SKILL[cc.type]),el('b','eg-modal-label','승리 조건'),el('p','',d[4]));body.append(card(cc,null),info);modal.append(body);
  const options=q?(q.kind==='action'?q.options.filter(o=>o.card===cc.id):q.options.filter(o=>o.id===cc.id)):[];
  if(options.length){const actions=el('div','eg-actions eg-modal-actions');for(const o of options){if(q.kind==='action')actions.append(actionButton(o,q));else actions.append(button('이 카드 선택',()=>act({id:o.id}),'eg-primary'));}modal.append(actions);}
  else modal.append(el('p','eg-muted','카드 정보만 확인할 수 있습니다.'));
  overlay.append(modal);content.append(overlay);
 }
 let egHistoryOpen=false;
  function draw(){if(dead)return;let g=state(),q=localPrompt();const shownSeat=guest?g.shownSeat:g.prompt?.kind==='alien_signal'&&g.prompt.player!==human?g.turn:g.prompt?.player;content.replaceChildren();const seats=panel('플레이어');seats.classList.add('eg-seats');const grid=el('div','eg-grid');for(let i=0;i<s.n;i++){let p=el('article','eg-seat'+(shownSeat===i?' eg-current':''));p.dataset.seat=i;p.dataset.uiRole='panel-player';let h=el('div','eg-ident');let av=ctx.avatar?.(i,ctx.ui?.theme?'css':42);if(av){if(ctx.ui?.theme){let frame=el('div','eg-avatar');frame.dataset.uiRole=shownSeat===i?'avatar-active':'avatar-inactive';frame.append(av);h.append(frame);}else h.append(av);}h.append(g.done[i]?symbol(el('b','',nm(i)+' · 확정'),'icon-locked'):el('b','',nm(i)));p.append(h,el('small','',`손패 ${g.hands[i].length}장`),backs(g.hands[i].length),symbol(el('small','',`의혹 ${g.sus[i].length}장`),'icon-sus'),backs(g.sus[i].length,'eg-sus'),el('small','',`공개 특기: ${g.used[i].map(c=>EG.DATA[c.type][0]).join(' · ')||'없음'}`));p.append(el('div','eg-bubble-slot'));grid.append(p);}seats.append(grid);content.append(seats);
 const center=panel();center.classList.add('eg-center');let corpse=el('div','eg-corpse','소녀');art(corpse,slot('corpse'));const ci=el('div');ci.append(symbol(el('h3','',`조합 목표 ${12-s.n} MP`),'icon-emb'),el('small','',`제출 ${g.emb.length}장 · MP 비공개`),backs(g.emb.length,'eg-emb'));center.append(corpse,ci);content.append(center);
 const talk=panel('공개 발언');talk.classList.add('eg-talk');talk.dataset.uiRole='panel-log';talk.append(el('small','eg-muted','발언은 주장입니다. 정체와 카드의 실제 내용은 공개 전까지 알 수 없습니다.'),el('div','eg-talk-feed'));content.append(talk);
 const hand=panel(g.result?'최종 판정':'내 손패');hand.classList.add('eg-handpanel');if(g.result){
 let r=g.result;hand.classList.add('eg-reveal');
 hand.append(el('div','eg-reveal-step','최종 공개 '+(revealStage+1)+' / 3'),symbol(el('h3','',revealStage===0?'조합 공개':revealStage===1?'감금 판정':'정체와 승리자'),revealStage===0?'icon-emb':revealStage===1?'icon-jailed':'icon-reveal'));
 hand.append(el('p','eg-reveal-total',`조합 ${r.total}/${12-s.n} MP · ${r.success?'성공':'실패'}`));
 const cards=el('div','eg-revealed-cards');for(const cc of r.emb)cards.append(el('span','eg-reveal-chip',EG.DATA[cc.type][0]+' '+EG.DATA[cc.type][1]+'MP'));if(!r.emb.length)cards.append(el('span','eg-muted','조합 카드 없음'));hand.append(cards);
 if(revealStage>=1){const list=el('div','eg-reveal-list');for(let i=0;i<s.n;i++){const row=el('div','eg-reveal-role'+(r.jailed[i]?' eg-jailed':''));const metric=el('span','',`의혹 ${r.points[i]} MP${r.jailed[i]?' · 감금':''}`);ctx.numberMotion?.bind(metric,'eg-reveal-score-'+i,r.points[i],{tier:'hero',semanticRole:'score-final',prefix:'의혹 ',suffix:` MP${r.jailed[i]?' · 감금':''}`,animate:false});row.append(el('b','',nm(i)),metric);if(revealStage===2)row.append(el('span','eg-result-role',EG.DATA[r.roles[i]][0]),el('strong',r.winners.includes(i)?'eg-victor':'eg-muted',r.winners.includes(i)?'승리':'패배'));list.append(row);}hand.append(list);}
 if(revealStage===2)hand.append(el('h3','eg-reveal-winner',r.winners.length?'승리: '+r.winners.map(nm).join(', '):'전원 패배'),el('p','eg-muted',r.winners.length?'승리 우선순위 '+r.priority:'승리 조건을 충족한 사람이 없습니다.'),button('결과 및 기록',finish,'eg-primary'));
 else hand.append(button(revealStage===0?'감금 결과 공개':'최종 정체 공개',advanceReveal,'eg-primary'));
 }else{let bar=el('div','eg-bar');bar.append(el('b','',q?labels[q.kind]:g.done[human]?'정체 확정 · 나머지 플레이 대기':`${nm(shownSeat)} 결정 중`),button(net?'연결 중':paused?'AI 재개':'AI 정지',()=>{if(net)return;paused=!paused;clearTimeout(timer);if(paused){clearTimeout(replyTimer);replyTimer=null;}draw();pump();}),button(fastSpeech?'대화 중심':'빠르게',()=>{fastSpeech=!fastSpeech;draw();pump();}));hand.append(bar);let row=el('div','eg-hand');for(let c of g.hands[human]){row.append(card(c,()=>{selected=c.id;draw();root.querySelector('.eg-modal-close')?.focus?.();}));}hand.append(row);if(q&&q.kind!=='action'){let actions=el('div','eg-actions');for(const o of q.options)actions.append(actionButton(o,q));hand.append(actions);}}content.append(hand);
 const logs=panel('공개 행동 기록 / 내가 확인한 정보');logs.classList.add('eg-logs');logs.dataset.uiRole='panel-log';for(const [name,entries] of [['공개',g.public],['내 정보',g.private[human]]]){let l=el('div','eg-log');l.append(el('b','',name));for(const e of entries.slice(-16).reverse())l.append(el('div','',logText(e)));logs.append(l);}if(globalThis.matchMedia?.('(max-width:700px) and (orientation:portrait)')?.matches){const history=el('details','eg-history-disclosure');history.open=egHistoryOpen;history.append(el('summary','','공개 행동 기록 · 내 정보'),logs);history.addEventListener('toggle',()=>{egHistoryOpen=history.open});content.append(history)}else content.append(logs);paintSpeech();cardPopup(g,q);}
 function finish(){if(dead||finished)return;const res=guest?net.result:result(s);if(!res){draw();return;}finished=true;if(!net)ctx.clearAutosave?.();ctx.finish(res);}
 function act(m,automatic=false,fromRemote=false){
 if(dead||over())return false;if(guest){const q=localPrompt();if(!q?.options.some(x=>x.id===m?.id))return false;waiting=net.move(m);selected=null;draw();return waiting;}let g=engine(s),q=g.prompt,o=q.options.find(x=>x.id===m?.id);if(!o||host&&remote(q.player)&&!fromRemote||host&&!automatic&&!fromRemote&&q.player!==human)return false;selected=null;const from=g.public.length;
 const actor=root.querySelector(`.eg-seat[data-seat="${q.player}"]`),origin=q.kind==='action'?fx?.rect?.(actor?.querySelector('.eg-back')||actor):null;
 // All submitted suspicion/combination cards stay face down, including AI actions.
 const ghost=q.kind==='action'&&o.mode!=='skill'?backs(1,o.mode==='sus'?'eg-sus':'eg-emb').firstElementChild:null;
 if(ghost){ghost.textContent='';Object.assign(ghost.style,{width:'48px',height:'67px',boxSizing:'border-box'});}
 applyMove(s,m,ctx.rng);if(!host)drainPrivateSignals(s,ctx.players,human);
 if(g.public.length>from)publicTalk(from);
 draw();save();if(host)net.publish(s);
 if(q.kind==='action'){
  if(o.mode==='skill'){const dst=root.querySelector(`.eg-seat[data-seat="${q.player}"] .eg-ident`);if(dst)fx?.play('cardAction',{el:dst,kind:'ritualJoin',text:EG.DATA[o.type][0]+' 특기',power:1});}
  else{const dst=o.mode==='sus'?root.querySelector(`.eg-seat[data-seat="${o.target}"] .eg-sus:last-child`):root.querySelector('.eg-center .eg-emb:last-child');
   if(dst&&origin&&ghost)Promise.resolve(fx?.play('play',{from:origin,to:dst,node:ghost,power:1})).then(()=>{if(!dead&&dst.isConnected)fx?.play('cardAction',{el:dst,kind:o.mode==='sus'?'suspicionMark':'ritualJoin',sound:false});});else if(dst)fx?.play('cardAction',{el:dst,kind:o.mode==='sus'?'suspicionMark':'ritualJoin'});
  }
 }
 if(isOver(s)){fx?.play('roundEnd',{text:'모든 정체 확정',sub:'최종 공개를 시작합니다.'});return true;}pump();return true;
 }
 function pump(){clearTimeout(timer);if(guest||dead||paused||isOver(s)||currentSeat(s)===human||remote(currentSeat(s)))return;const seat=currentSeat(s),rev=s.journal.length;timer=setTimeout(()=>{if(dead||paused||isOver(s)||currentSeat(s)!==seat||s.journal.length!==rev||remote(seat))return;const i=currentSeat(s),p=ctx.players[i];try{act(seededPolicy(s,p,i),true);}catch(e){paused=true;draw();content.append(el('p','',`AI 중단: ${e.message}`));}},ctx.delay?.(fastSpeech?180:1050)??(fastSpeech?180:1050));}
 const dragStyle=document.createElement('style');dragStyle.textContent='.g-embalming-girl .eg-hand [data-eg-card]{touch-action:pan-x;cursor:grab}.g-embalming-girl .eg-center.ba-stage-drop{outline:3px solid #c1d5b7;outline-offset:-3px}';root.append(dragStyle);
 const dragAllowed=()=>!dead&&!over()&&!selected&&localPrompt()?.kind==='action';
 const dragTargets=t=>{if(!dragAllowed())return [];const q=localPrompt();if(q?.kind!=='action')return [];return q.options.filter(o=>String(o.card)===t.id&&o.mode==='emb').map(o=>({zone:'emb',id:o.id}))};
 const dragMaster=BoardDrag.mount(root,{
  selector:'.eg-hand [data-eg-card]',keyboard:false,enabled:dragAllowed,revision:()=>{const g=state();return [g.turn,g.prompt?.kind,g.prompt?.player,g.hands[human].map(c=>c.id).join(',')].join(':')},anchor:'center',touchLift:24,
  source:n=>{const t={id:n.dataset.egCard};return dragTargets(t).length?t:null},
  ghost:(t,n)=>BoardDrag.visualClone(n),
  target:p=>BoardDrag.hitDOM(root,p,'.eg-center')?{zone:'emb'}:null,targets:t=>dragTargets(t).map(m=>({zone:m.zone})),key:a=>a.zone,
  validate:(t,a)=>a.zone==='emb'&&dragTargets(t).length>0,
  preview:(t,a,v)=>root.querySelector('.eg-center')?.classList.toggle('ba-stage-drop',!!a&&v.ok),
  commit:(t,a)=>{if(a.zone!=='emb'||!dragTargets(t).length)return false;const c=state().hands[human].find(c=>String(c.id)===t.id);if(!c)return false;selected=c.id;draw();return true}
 });
 if(!net)drainPrivateSignals(s,ctx.players,human);
 if(!guest&&!ctx.resumeState){const start=engine(s).start,first=Array.from({length:s.n},(_,i)=>(start+i)%s.n).find(bot);if(first!==undefined)say({seat:first,key:'intro',eventId:'intro'});}
 if(host){offs.push(net.onMove((seat,m)=>remote(seat)&&currentSeat(s)===seat&&act(m,false,true)),net.on('lost',()=>{s.cast=castFor(ctx.players);draw();pump()}),net.on('restored',()=>{s.cast=castFor(ctx.players);draw();pump()}));net.publish(s)}
 else if(guest){offs.push(net.on('view',(v,rev)=>{if(dead||rev<lastRev)return;const old=s,continuous=lastRev>=0&&rev===lastRev+1;lastRev=rev;waiting=false;lost=!!net.lost;selected=null;dragMaster.cancel();s=v;speech=v.speechHistory||[];draw();if(continuous&&old&&!old.result){const add=(el,kind)=>{if(el)fx?.play('cardAction',{el,kind,power:.85})};for(let i=0;i<v.n;i++){if(v.sus[i].length>old.sus[i].length)add(root.querySelector(`.eg-seat[data-seat="${i}"] .eg-sus:last-child`),'suspicionMark');if(v.used[i].length>old.used[i].length)add(root.querySelector(`.eg-seat[data-seat="${i}"] .eg-ident`),'ritualJoin');}if(v.emb.length>old.emb.length)add(root.querySelector('.eg-center .eg-emb:last-child'),'ritualJoin');}}),net.on('reject',()=>{waiting=false;draw()}),net.on('lost',()=>{lost=true;waiting=false;dragMaster.cancel();draw()}),net.on('end',()=>draw()),net.on('takeover',()=>draw()),net.on('restored',()=>draw()))}
 draw();save();pump();
 const speechClock=setInterval(()=>{if(!dead){for(const [i,b] of bubbles)if(b.until<=Date.now())bubbles.delete(i);for(const seat of root.querySelectorAll('.eg-seat'))if(!bubbles.has(Number(seat.dataset.seat)))seat.querySelector('.eg-bubble-slot')?.replaceChildren();}},500);
 return {destroy(){dead=true;offs.forEach(off=>off());dragMaster.destroy();clearTimeout(timer);clearTimeout(replyTimer);clearInterval(speechClock);root.remove();}};
}
const CSS=`.g-embalming-girl{min-height:80dvh;padding:12px;color:#e8e9e6;background:#15191f center/cover;font-family:var(--fk,system-ui)}.g-embalming-girl *{box-sizing:border-box}.g-embalming-girl h3{font-family:var(--fd,system-ui);margin:0 0 8px;font-size:18px}.g-embalming-girl .eg-content{display:grid;gap:10px;max-width:1800px;margin:auto}.g-embalming-girl .eg-panel{background:#222831ed;border:1px solid #424a55;border-radius:10px;padding:12px;min-width:0}.g-embalming-girl .eg-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:8px}.g-embalming-girl .eg-seat{padding:9px;background:#2c3541;border:1px solid #5a6674;border-radius:8px;min-width:0}.g-embalming-girl .eg-current{border:2px solid #a6c6b7}.g-embalming-girl .eg-ident,.g-embalming-girl .eg-bar{display:flex;align-items:center;gap:8px;justify-content:space-between}.g-embalming-girl .eg-stack,.g-embalming-girl .eg-hand,.g-embalming-girl .eg-actions{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.g-embalming-girl .eg-back{width:26px;aspect-ratio:5/7;border:1px solid #8995a2;border-radius:4px;background:#44536a center/cover;display:grid;place-items:center;font-size:11px}.g-embalming-girl .eg-sus{background-color:#713f4e}.g-embalming-girl .eg-emb{background-color:#416a59}.g-embalming-girl .eg-center{display:flex;gap:14px;align-items:center}.g-embalming-girl .eg-corpse{width:75px;flex-shrink:0;aspect-ratio:5/7;background:#353b42 center/cover;display:grid;place-items:center;border:1px solid #777;border-radius:7px}.g-embalming-girl .eg-btn{min-height:44px;border:1px solid #829387;border-radius:7px;background:#37434d;color:#fff;padding:8px;cursor:pointer;font:inherit}.g-embalming-girl .eg-primary{background:#416a59}.g-embalming-girl .eg-card{width:clamp(115px,13vw,175px);aspect-ratio:5/7;min-height:0;background:#deddd2 center/cover;color:#202829;border:1px solid #abb8ad;border-radius:8px;display:flex;flex-direction:column;justify-content:space-between;gap:4px;padding:8px;text-align:left;font-size:14px;overflow:hidden}.g-embalming-girl .eg-picture{flex:1;min-height:12px;background-position:center;background-size:cover}.g-embalming-girl .eg-card small{font-size:11px;line-height:1.3}.g-embalming-girl .eg-selected{outline:3px solid #8de0b7}.g-embalming-girl .eg-win{font-weight:bold}.g-embalming-girl .eg-logs{display:grid;grid-template-columns:1fr 1fr;gap:8px}.g-embalming-girl .eg-logs h3{grid-column:1/-1}.g-embalming-girl .eg-log{max-height:130px;overflow:auto;font-size:12px}.g-embalming-girl .eg-log div{padding:4px;border-bottom:1px solid #ffffff12}@media(max-width:600px){.g-embalming-girl{padding:6px}.g-embalming-girl .eg-panel{padding:8px}.g-embalming-girl .eg-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.g-embalming-girl .eg-card{width:calc((100% - 12px)/3);font-size:12px;padding:5px}.g-embalming-girl .eg-card small{font-size:10px}.g-embalming-girl .eg-back{width:20px}.g-embalming-girl .eg-logs{grid-template-columns:1fr}.g-embalming-girl .eg-actions button{flex-grow:1}}.g-embalming-girl .eg-talk{border-color:#7b7770;background:#272a32f2}.g-embalming-girl .eg-muted{color:#aeb8c1}.g-embalming-girl .eg-talk-feed{display:grid;gap:5px;max-height:144px;overflow-y:auto;margin-top:6px;overscroll-behavior:contain}.g-embalming-girl .eg-utterance{display:grid;grid-template-columns:minmax(80px,auto) 1fr;gap:9px;padding:6px 9px;border-left:2px solid #a6c6b7;background:#ffffff08;align-items:center;font-size:13px;overflow-wrap:anywhere}.g-embalming-girl .eg-utterance b{color:#b5d8c6;font-size:12px}.g-embalming-girl .eg-utterance:first-child{background:#a6c6b714}.g-embalming-girl .eg-bubble-slot{min-height:3em;margin-top:5px}.g-embalming-girl .eg-bubble{background:#111b22;border:1px solid #a6c6b766;border-radius:8px;padding:5px 7px;font-size:12px;line-height:1.4;overflow-wrap:anywhere}.g-embalming-girl .eg-bubble b{display:none}.g-embalming-girl .eg-bar{flex-wrap:wrap}.g-embalming-girl .eg-reveal{border:1px solid #aa9080;background:#25272eef}.g-embalming-girl .eg-reveal-step{font-size:12px;letter-spacing:.12em;color:#b5d8c6;margin-bottom:8px}.g-embalming-girl .eg-reveal-total{font-family:var(--fd,system-ui);font-size:clamp(17px,3vw,25px);color:#d2e9d8}.g-embalming-girl .eg-revealed-cards{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.g-embalming-girl .eg-reveal-chip{border:1px solid #8aab98;border-radius:5px;background:#2e5144;padding:5px 8px;font-size:12px}.g-embalming-girl .eg-reveal-list{display:grid;gap:6px;margin:10px 0}.g-embalming-girl .eg-reveal-role{display:grid;grid-template-columns:1fr 1fr 1fr auto;gap:6px;align-items:center;background:#333b47;border:1px solid #4c5667;border-radius:6px;padding:8px;overflow-wrap:anywhere}.g-embalming-girl .eg-jailed{border-color:#a75e6c;background:#512f3c}.g-embalming-girl .eg-victor,.g-embalming-girl .eg-reveal-winner{color:#b9e7c8}.g-embalming-girl .eg-reveal button{width:100%;margin-top:8px}@media(max-width:600px){.g-embalming-girl .eg-bubble-slot{min-height:2.7em}.g-embalming-girl .eg-bubble{font-size:11px}.g-embalming-girl .eg-talk-feed{max-height:115px}.g-embalming-girl .eg-utterance{grid-template-columns:1fr;gap:2px;font-size:12px;padding:5px}.g-embalming-girl .eg-reveal-role{grid-template-columns:1fr 1fr;font-size:12px}.g-embalming-girl .eg-bar button{flex:1;min-width:85px}.g-embalming-girl .eg-bar b{flex-basis:100%}}.g-embalming-girl .eg-art-icon{display:inline-block;width:1.15em;height:1.15em;vertical-align:-.2em;margin-left:.35em;background-position:center;background-size:contain;background-repeat:no-repeat;pointer-events:none}.g-embalming-girl .eg-card.eg-framed{background-color:#131925;color:#f5efe2;background-size:100% 100%;text-shadow:0 1px 3px #000}.g-embalming-girl .eg-card.eg-framed .eg-picture{background-size:contain;background-repeat:no-repeat}.g-embalming-girl .eg-card.eg-framed small{background:#111827d9;border-radius:2px;padding:1px 2px}
.g-embalming-girl .eg-card{position:relative;display:block;aspect-ratio:5/7;padding:0;gap:0;isolation:isolate;container-type:inline-size;background:#172130;color:#f5efe2;border:1px solid #687988;border-radius:7px;box-shadow:0 2px 6px #0004;min-width:0;min-height:0;cursor:pointer}
.g-embalming-girl .eg-card.eg-framed{border:0;background:#15202c;text-shadow:0 1px 3px #000}
.g-embalming-girl .eg-card .eg-picture{position:absolute;z-index:0;left:5.5%;right:5.5%;top:16%;bottom:28.5%;background-position:center;background-size:contain;background-repeat:no-repeat;min-height:0;border-radius:2px;background-color:#15202c}
.g-embalming-girl .eg-card.eg-framed .eg-picture{background-size:contain}
.g-embalming-girl .eg-frame-layer{position:absolute;inset:0;z-index:1;background-position:center;background-size:100% 100%;background-repeat:no-repeat;pointer-events:none}
.g-embalming-girl .eg-card-name{position:absolute;z-index:2;top:9%;left:12%;right:12%;height:6.3%;display:flex;align-items:center;justify-content:center;font:700 clamp(10px,10cqw,18px)/1 var(--fk,system-ui);white-space:nowrap;letter-spacing:-.04em;color:#f8f2e8}
.g-embalming-girl .eg-card-mp{position:absolute;z-index:2;top:75%;bottom:9%;left:10%;right:10%;display:flex;justify-content:center;align-items:center;gap:6%;color:#eee3cf}
.g-embalming-girl .eg-mp-label{font:600 clamp(9px,9cqw,15px)/1 system-ui;letter-spacing:.06em;opacity:.82}
.g-embalming-girl .eg-mp-number{font:700 clamp(17px,18cqw,32px)/1 var(--fd,system-ui);font-variant-numeric:tabular-nums}
.g-embalming-girl .eg-card.eg-selected{outline:2px solid #c8e5cf;outline-offset:1px}
.g-embalming-girl .eg-card-overlay{position:fixed;inset:0;z-index:10000;background:#070c16dc;display:flex;align-items:center;justify-content:center;padding:16px;overscroll-behavior:contain}
.g-embalming-girl .eg-card-modal{width:min(100%,480px);max-height:86dvh;overflow:auto;background:linear-gradient(145deg,#222d3b,#101721);border:1px solid #a89a85;border-radius:14px;padding:16px;box-shadow:0 18px 65px #000c;color:#f4efe5}
.g-embalming-girl .eg-modal-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:14px}
.g-embalming-girl .eg-modal-heading h3{margin:0;font-size:19px}
.g-embalming-girl .eg-modal-body{display:grid;grid-template-columns:minmax(96px,36%) 1fr;align-items:start;gap:14px}
.g-embalming-girl .eg-modal-body .eg-card{width:100%;cursor:default}
.g-embalming-girl .eg-modal-info{min-width:0;overflow-wrap:anywhere;font-family:var(--fk,system-ui)}
.g-embalming-girl .eg-modal-label{color:#c4dccc;font-size:13px;display:block;margin:4px 0}
.g-embalming-girl .eg-modal-info p{font-size:14px;line-height:1.55;margin:4px 0 15px}
.g-embalming-girl .eg-modal-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:16px 0 0}
.g-embalming-girl .eg-modal-actions button{white-space:normal;min-width:0;min-height:44px;overflow-wrap:anywhere}
@media(max-width:600px){.g-embalming-girl .eg-hand{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.g-embalming-girl .eg-hand>.eg-card{width:100%}.g-embalming-girl .eg-card-modal{padding:13px}.g-embalming-girl .eg-modal-body{gap:10px}}
`;
const game={meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,viewFor,mount};
export default game;
export {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,EG,publicDialogueEvents,resultDialogueEvents,drainPrivateSignals};

// MOBILE UI RESET stage 8: native portrait only.
const MOBILE_PORTRAIT_CSS = `
@media(max-width:700px) and (orientation:portrait){
.g-embalming-girl.g-embalming-girl{padding:4px;min-height:calc(100dvh - 12px - env(safe-area-inset-top) - env(safe-area-inset-bottom))}
.g-embalming-girl.g-embalming-girl .eg-content{display:flex;flex-direction:column;gap:4px;min-height:calc(100dvh - 20px - env(safe-area-inset-top) - env(safe-area-inset-bottom))}
.g-embalming-girl.g-embalming-girl .eg-panel{padding:4px!important;min-width:0}
.g-embalming-girl.g-embalming-girl h3{font-size:13px;margin:0 0 3px}
.g-embalming-girl.g-embalming-girl .eg-seats{padding-right:43px!important}
.g-embalming-girl.g-embalming-girl .eg-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:3px}
.g-embalming-girl.g-embalming-girl .eg-seat{position:relative;padding:4px;min-width:0;overflow:visible}
.g-embalming-girl.g-embalming-girl .eg-ident{gap:3px}
.g-embalming-girl.g-embalming-girl .eg-seat small{font-size:10px;overflow-wrap:anywhere}
.g-embalming-girl.g-embalming-girl .eg-stack{gap:2px;margin:2px 0}
.g-embalming-girl.g-embalming-girl .eg-back{width:15px}
.g-embalming-girl.g-embalming-girl .eg-bubble-slot{position:absolute!important;inset:auto 2px calc(100% - 2px) 2px!important;min-height:0!important;margin:0!important;pointer-events:none!important;z-index:25}
.g-embalming-girl.g-embalming-girl .eg-bubble-slot:empty{display:none}
.g-embalming-girl.g-embalming-girl .eg-bubble{max-height:4.2em;overflow:hidden;padding:4px!important;box-shadow:0 3px 8px #0007}
.g-embalming-girl.g-embalming-girl .eg-center{gap:5px}
.g-embalming-girl.g-embalming-girl .eg-corpse{width:clamp(50px,15vw,70px)}
.g-embalming-girl.g-embalming-girl .eg-talk-feed{max-height:85px;gap:3px;margin-top:3px;overflow:auto}
.g-embalming-girl.g-embalming-girl .eg-utterance{padding:3px;gap:2px;font-size:11px}
.g-embalming-girl.g-embalming-girl .eg-handpanel{flex:1;display:flex;flex-direction:column;justify-content:center}
.g-embalming-girl.g-embalming-girl .eg-hand{flex-wrap:nowrap;overflow-x:auto;gap:4px;margin:4px 0;padding:2px 0}
.g-embalming-girl.g-embalming-girl .eg-hand .eg-card{flex:0 0 clamp(80px,26vw,120px);width:clamp(80px,26vw,120px)}
.g-embalming-girl.g-embalming-girl .eg-bar{gap:3px;flex-wrap:wrap}
.g-embalming-girl.g-embalming-girl .eg-actions{gap:3px;margin:3px 0}
.g-embalming-girl.g-embalming-girl .eg-btn{min-height:44px;padding:4px 6px}
.g-embalming-girl.g-embalming-girl .eg-logs{grid-template-columns:repeat(2,minmax(0,1fr));gap:3px}
.g-embalming-girl.g-embalming-girl .eg-log{max-height:66px;overflow:auto;min-width:0;font-size:11px}
.g-embalming-girl.g-embalming-girl .eg-hand{display:flex;align-items:stretch;justify-content:safe start;scrollbar-width:thin}
.g-embalming-girl.g-embalming-girl .eg-handpanel{justify-content:flex-start}
.g-embalming-girl.g-embalming-girl .eg-history-disclosure>summary{min-height:44px;display:flex;align-items:center;cursor:pointer;background:#26323a;border:1px solid #7b7770;border-radius:6px;padding:4px 8px;font-size:12px}
.g-embalming-girl.g-embalming-girl .eg-history-disclosure .eg-log{max-height:25dvh}
.g-embalming-girl.g-embalming-girl .eg-bar{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center}
.g-embalming-girl.g-embalming-girl .eg-bar b{min-width:0;font-size:12px;overflow-wrap:anywhere}
.g-embalming-girl.g-embalming-girl .eg-bar button{min-width:0;font-size:11px}
}
@media(min-width:701px),(orientation:landscape){.g-embalming-girl .eg-history-disclosure{display:contents}.g-embalming-girl .eg-history-disclosure>summary{display:none}}
`;
