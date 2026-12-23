import {defaultPrefs,setPreference,resolveThemeContext} from '../../sdk/core/theme-v3-engine.js';
import {createV3Session} from '../../sdk/src/theme-v3-renderers.js';
import {qwixxSpecs} from '../../sdk/src/dice-presenter.js';
const root=document.getElementById('lab'),registry=[{id:'flip7'}];
const app={portraits:new Map(),skinRecs:new Map(),lookup:()=>({color:'#7d5691',initial:'유'}),storage:{async get(){return undefined}}};
let session=null,shadow=null,dice=null;
const make=(tag,attrs={},text='')=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);e.textContent=text;return e};
function role(tag,id,content='',attrs={}){return make(tag,{'data-ui-role':id,...attrs},content)}
function structure(){
 root.replaceChildren();
 root.append(make('h2',{'data-v3-type':'title'},'THEME MASTER · Renderer LAB'));
 const panel=role('section','panel-table','',{id:'table',class:'row'});
 panel.append(role('button','button-primary','HIT',{'data-v3-type':'button',id:'hit'}),role('button','button-secondary','STAY',{'data-v3-type':'button',id:'stay'}),make('span',{class:'card',id:'identity'},'8'));root.append(panel);
 for(let i=0;i<3;i++){const p=role('section','panel-player','',{class:'row'});p.append(make('span',{'data-v3-type':'body'},['나','가사이 유노','윤서'][i]),make('span',{id:'score'+i,class:'score'},'original'),make('span',{id:'target'+i},'target'),make('span',{id:'round'+i},'round'),make('span',{id:'projected'+i},'projected'));root.append(p)}
 const extras=role('section','panel-standard','',{class:'row',id:'extras'});extras.append(role('span','avatar-active','',{class:'portrait',id:'portrait'}),role('span','bubble-speech','한 장 더?',{'data-v3-type':'speech',id:'bubble'}),make('span',{id:'chip',class:'chip'},'3'),role('span','slot-card','슬롯',{class:'slot'}),make('span',{id:'delta'},''),make('div',{id:'dice',style:'width:100%'},'1 / 6'));root.append(extras);
 root.append(make('section',{class:'art',id:'art'},'기존 배경'),make('section',{id:'back'},'테마 배경'));
 const host=make('div',{id:'shadowhost'});root.append(host);shadow=host.attachShadow({mode:'open'});const scope=make('section',{id:'shadowroot'});scope.append(role('button','button-primary','Shadow',{'data-v3-type':'button',id:'shadowbutton'}));shadow.append(scope);
}
async function start(theme='casino',fontPrefs={},settings=null,presentationPrefs={}){
 session?.dispose();structure();
 const context=resolveThemeContext({gameId:'flip7',registry,settings:settings||{v3:setPreference(defaultPrefs(),{value:theme})},fontPrefs,presentationPrefs});
 session=createV3Session({context,app,motionOptions:{enabled:()=>true}});
 session.attachScope(root);session.attachScope(shadow.querySelector('#shadowroot'));await session.ready;
 if(session.numbers){
  for(let i=0;i<3;i++){
   session.numbers.bind(document.getElementById('score'+i),'seat-'+i,'score-total',0);
   session.numbers.bind(document.getElementById('target'+i),'target-'+i,'score-target','/200');
   session.numbers.bind(document.getElementById('round'+i),'round-'+i,'score-round',[26,46,12][i]);
   session.numbers.bind(document.getElementById('projected'+i),'projected-'+i,'score-projected',[26,46,12][i]);
  }
  const d=session.numbers.render('delta','+26',{art:true});document.getElementById('delta').append(d);
  await session.numbers.ready();session.numbers.update(d,'delta','+26',{art:true});
 }
 document.getElementById('portrait').append(session.portrait('char',32));
 session.attachToken(document.getElementById('chip'));session.attachBackground(document.getElementById('art'));session.attachBackground(document.getElementById('back'));
 document.getElementById('extras').append(session.createIcon('icon-home','홈'));
 dice=session.createDice({ctx:{fast:true},height:'150px'});dice?.attach(document.getElementById('dice'),qwixxSpecs([1,6]),{key:'fixed',label:'1 · 6'});
 return session.diagnostics();
}
window.lab={app,start,get session(){return session},get dice(){return dice},dispose(){session?.dispose()},shadow:()=>shadow};
window.lab.initial=start();
await window.lab.initial;
