import game,{EG} from '../games/embalming-girl/embalming-girl.js';
import {makeDialogue} from '../sdk/core/dialogue.js';
import fs from 'node:fs';
const roster=JSON.parse(fs.readFileSync(new URL('../sdk/data/characters.json',import.meta.url),'utf8')).characters;
const pack=JSON.parse(fs.readFileSync(new URL('../games/embalming-girl/dialogue/embalming-girl.json',import.meta.url),'utf8'));

function testMount(load,makeDialogue,roster,pack){
const assert=(v,m)=>{if(!v)throw Error(m)},eq=(a,b,m)=>assert(JSON.stringify(a)===JSON.stringify(b),m);
class El{
 constructor(tag){this.tagName=tag.toLowerCase();this.children=[];this.className='';this.dataset={};this.style={};this._text='';this.parent=null;this.classList={add:x=>{if(!this.className.split(' ').includes(x))this.className+=(this.className?' ':'')+x;}};}
 set textContent(t){this._text=String(t);this.replaceChildren();}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
 replaceChildren(...nodes){for(const x of this.children)x.parent=null;this.children=[];this.append(...nodes);}
 remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}}
 matches(s){const m=s.match(/^\[data-seat="(\d+)"\]$/);if(m)return String(this.dataset.seat)===m[1];if(s.startsWith('.'))return this.className.split(' ').includes(s.slice(1));return this.tagName===s;}
 querySelectorAll(s){const parts=s.trim().split(/\s+/);let out=[];const visit=e=>{for(const ch of e.children){if(ch.matches(parts[0])){if(parts.length===1)out.push(ch);else out.push(...ch.querySelectorAll(parts.slice(1).join(' ')));}visit(ch);}};visit(this);return out;}
 querySelector(s){return this.querySelectorAll(s)[0]??null;}
}
const document={createElement:t=>new El(t)};
let t=0,serial=0;const jobs=new Map();
const timer=(fn,ms,interval=false)=>{let id=++serial;jobs.set(id,{fn,at:t+Math.max(1,ms),ms,interval});return id;};
const cancel=id=>jobs.delete(id);
const next=()=>{const item=[...jobs].sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])[0];assert(item,'no timer');const [id,j]=item;t=j.at;if(j.interval)j.at+=j.ms;else jobs.delete(id);j.fn();};
const env={document,setTimeout:(f,m)=>timer(f,m),clearTimeout:cancel,setInterval:(f,m)=>timer(f,m,true),clearInterval:cancel,Date:{now:()=>t}};
const {game,EG}=load(env);
const wrap=r=>({next:r,pick:a=>a[Math.floor(r()*a.length)]});
const stats={games:0,decisions:0,spoken:0,resumes:0,pauses:0,privateHuman:0,secretBotFrames:0,fx:{},results:0};
for(let n=3;n<=6;n++)for(let k=0;k<2;k++){
const base=roster.slice((n+k*3)%20).concat(roster).slice(0,n);
const human=k===0?0:n-1;const ps=base.map((c,i)=>i===human?{seat:i,human:true,name:'나',traits:{}}:{seat:i,characterId:c.id,name:c.name,traits:c.traits});
let saved=null,final=null,cleared=0;const root=new El('main');
const dlg=()=>makeDialogue({gameId:'embalming-girl',players:ps,lookup:id=>roster.find(c=>c.id===id),pack,random:()=>0.1,now:()=>t});
const ctx={artAt:g=>['frame','portraits'].includes(g)?Array.from({length:g==='frame'?1:13},()=> 'data:image/png;base64,AA=='):[],players:ps,rng:wrap(EG.rng(20261202+n*97+k)),delay:x=>x,readMs:()=>3500,dialogue:dlg(),autosave:s=>saved=JSON.parse(JSON.stringify(s)),clearAutosave:()=>cleared++,finish:r=>final=r,fx:{scope:()=>({play:(key)=>stats.fx[key]=(stats.fx[key]||0)+1})}};
let instance=game.mount(root,ctx);const btn=label=>root.querySelectorAll('button').find(b=>b.textContent===label);
const rebuild=()=>{const g=new EG.Game(saved.n,saved.seed);for(const id of saved.journal)g.submit(id);return g;};
const resume=()=>{instance.destroy();assert(jobs.size===0,'timers leaked');instance=game.mount(root,{...ctx,dialogue:dlg(),resumeState:saved});stats.resumes++;};
const before=saved.journal.length;btn('AI 정지').onclick();const active=[...jobs.values()].filter(j=>!j.interval);assert(!active.length,'pause leaks active turn');assert(saved.journal.length===before,'pause advance');btn('AI 재개').onclick();stats.pauses++;
if(k===1){btn('빠르게').onclick();assert(btn('대화 중심'),'fast mode');btn('대화 중심').onclick();}
let g=rebuild(),guard=0,mid=false;while(!g.result){
assert(++guard<2000,'mount loop');if(g.prompt.kind==='alien_signal'){if(g.prompt.player!==human)stats.secretBotFrames++;else stats.privateHuman++;}
assert(!(g.prompt.kind==='alien_signal'&&g.prompt.player!==human),'secret bot prompt rendered');
const prev=saved.journal.length;
if(g.prompt.player===human){
if(g.prompt.kind==='action'){const card=root.querySelectorAll('.eg-card').find(x=>x.onclick);assert(card,'human card');const originalText=card.textContent;assert(!originalText.includes('승리')&&!originalText.includes('특기'),'inline details');card.onclick();const modal=root.querySelector('.eg-card-modal');assert(modal&&modal.textContent.includes('승리 조건')&&modal.textContent.includes('특기'),'details modal');assert(saved.journal.length===prev,'popup changed game');btn('닫기').onclick();assert(!root.querySelector('.eg-card-modal'),'close popup');root.querySelectorAll('.eg-card').find(x=>x.onclick).onclick();}
const action=root.querySelectorAll('.eg-actions button').find(b=>b.onclick);assert(action,'human action');action.onclick();
}else next();
if(saved.journal.length>prev){stats.decisions+=saved.journal.length-prev;g=rebuild();if(!mid&&!g.result&&saved.journal.length>=8){resume();mid=true;g=rebuild();}}
}
assert(root.querySelectorAll('.eg-result-role').length===0,'identity early');
assert(!saved.speechHistory.some(x=>String(x.eventId).startsWith('result:')),'result speech early');
btn('감금 결과 공개').onclick();assert(root.querySelectorAll('.eg-result-role').length===0,'identity stage 2');assert(saved.revealStage===1,'stage save');resume();assert(btn('최종 정체 공개'),'stage 2 resume');
btn('최종 정체 공개').onclick();assert(root.querySelectorAll('.eg-result-role').length===n,'identity stage 3');assert(saved.speechHistory.filter(x=>String(x.eventId).startsWith('result:')).length===n-1,'bot ending coverage');assert(saved.revealStage===2,'stage 3 save');
const history=JSON.stringify(saved.speechHistory);resume();assert(root.querySelectorAll('.eg-result-role').length===n,'stage 3 resume');eq(JSON.parse(history),saved.speechHistory,'speech replay');stats.spoken+=saved.speechHistory.length;
btn('결과 및 기록').onclick();eq(final,game.result(saved),'finish result');assert(cleared===1,'autosave clear');stats.results++;instance.destroy();assert(jobs.size===0,'destroy timers');stats.games++;
}
return stats;
}

const savedGlobals={};const oldNow=Date.now;try{const stats=testMount(env=>{for(const [k,v] of Object.entries(env)){if(k==='Date'){Date.now=v.now;continue;}savedGlobals[k]=globalThis[k];globalThis[k]=v;}return {game,EG};},makeDialogue,roster,pack);console.log(JSON.stringify(stats));}finally{Date.now=oldNow;for(const [k,v] of Object.entries(savedGlobals))globalThis[k]=v;}
