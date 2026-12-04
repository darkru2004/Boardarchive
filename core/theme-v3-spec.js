// V3 Stage 2 design contract. No runtime game dependencies or persistence.
import {THEME_PROFILES,THEME_IDS,RECOMMENDED} from './theme-spec.js';
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o)}return o};
export const VERSION=3;
export const VIEWPORTS=freeze([{w:360,h:800},{w:390,h:844},{w:430,h:932},{w:1280,h:800},{w:1920,h:1080}]);
export const TYPE=freeze({
 title:{size:24,weight:800,line:1.25,font:'display'},
 'score-total':{size:24,weight:800,line:1.25,font:'number'},
 'score-target':{size:14,weight:600,line:1.4,font:'numericText'},
 'score-round':{size:16,weight:700,line:1.4,font:'number'},
 'score-projected':{size:16,weight:700,line:1.4,font:'numericText'},
 'score-final':{size:24,weight:800,line:1.25,font:'number'},
 health:{size:20,weight:800,line:1.25,font:'number'},
 attack:{size:18,weight:700,line:1.25,font:'number'},
 defense:{size:18,weight:700,line:1.25,font:'number'},
 resource:{size:16,weight:700,line:1.4,font:'number'},
 count:{size:14,weight:600,line:1.4,font:'numericText'},
 turn:{size:14,weight:600,line:1.4,font:'numericText'},
 'deck-remaining':{size:14,weight:600,line:1.4,font:'numericText'},
 objective:{size:14,weight:600,line:1.4,font:'numericText'},
 progress:{size:14,weight:600,line:1.4,font:'numericText'},
 delta:{size:28,weight:800,line:1.25,font:'number'},
 body:{size:14,weight:400,line:1.45,font:'body'},
 button:{size:16,weight:700,line:1.4,font:'body'},
 label:{size:12,weight:500,line:1.4,font:'body'},
 log:{size:13,weight:400,line:1.45,font:'body'},
 speech:{size:13,weight:500,line:1.4,font:'body'},
 thought:{size:13,weight:500,line:1.4,font:'body'}
});
export const NUMERIC_ROLES=freeze({
 'score-total':{mode:'image',atlas:true,authoritative:true,minAtlasPx:16},
 'score-final':{mode:'image',atlas:true,authoritative:true,minAtlasPx:16},
 health:{mode:'image',atlas:true,authoritative:true,minAtlasPx:16},
 attack:{mode:'image',atlas:true,authoritative:true,minAtlasPx:16},
 defense:{mode:'image',atlas:true,authoritative:true,minAtlasPx:16},
 'score-target':{mode:'text',atlas:false,authoritative:true},
 'score-round':{mode:'image',atlas:true,authoritative:true,minAtlasPx:16},
 'score-projected':{mode:'text',atlas:false,authoritative:true},
 resource:{mode:'image',atlas:true,authoritative:true,minAtlasPx:16},
 count:{mode:'text',atlas:false,authoritative:true},
 turn:{mode:'text',atlas:false,authoritative:true},
 'deck-remaining':{mode:'text',atlas:false,authoritative:true},
 objective:{mode:'text',atlas:false,authoritative:true},
 progress:{mode:'text',atlas:false,authoritative:true},
 delta:{mode:'text',atlas:true,authoritative:false,minAtlasPx:28},
 'card-face':{mode:'identity',atlas:false,authoritative:true}
});
export const GEOMETRY=freeze({spacing:[4,8,12,16,24,32],screenPadding:8,panelPadding:12,border:1,buttonMin:44,avatar:36,cardAspect:[5,7],mobileOpponentColumns:2,wideBreakpoint:760});
const SANS='system-ui,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
const SERIF='"Noto Serif KR","Nanum Myeongjo",Georgia,serif';
const MONO='"Consolas","Courier New",monospace';
const DISPLAY={
 classic:'Georgia,'+SERIF,casino:'Georgia,'+SERIF,retro:MONO+',sans-serif',
 casual:'"Arial Rounded MT Bold","Trebuchet MS",'+SANS,mystery:'"Nanum Myeongjo",'+SERIF,
 modern:'Arial,'+SANS,industrial:MONO+',sans-serif',fantasy:'"Cormorant Garamond",'+SERIF,
 nature:'"Trebuchet MS",'+SANS,vintage:'"Nanum Myeongjo",'+SERIF
};
const FINISH={
 classic:{name:'월넛·황동',radius:6,surface:'wood',edge:'double',token:'wood',number:'Georgia,serif'},
 casino:{name:'펠트·황동',radius:8,surface:'felt',edge:'line',token:'resin',number:'Georgia,serif'},
 retro:{name:'인쇄지·컬러 블록',radius:2,surface:'print',edge:'line',token:'resin',number:MONO},
 casual:{name:'매트·라운드',radius:14,surface:'matte',edge:'soft',token:'resin',number:'Arial,sans-serif'},
 mystery:{name:'가죽·먹색',radius:4,surface:'leather',edge:'line',token:'stone',number:'Georgia,serif'},
 modern:{name:'무광·미니멀',radius:4,surface:'flat',edge:'line',token:'resin',number:'Arial,sans-serif'},
 industrial:{name:'브러시드 메탈',radius:2,surface:'metal',edge:'line',token:'metal',number:MONO},
 fantasy:{name:'마법석·은장',radius:10,surface:'crystal',edge:'double',token:'crystal',number:'Georgia,serif'},
 nature:{name:'원목·리넨',radius:12,surface:'linen',edge:'soft',token:'wood',number:'"Trebuchet MS",Arial,sans-serif'},
 vintage:{name:'종이·낡은 가죽',radius:3,surface:'paper',edge:'double',token:'ivory',number:'Georgia,serif'}
};
export const DOMAINS=freeze(['ui','font','number','icon','background','dice','token','avatar','bubble']);
export const PROFILES=freeze(Object.fromEntries(THEME_IDS.map(id=>{
 const p=THEME_PROFILES[id],f=FINISH[id];
 return [id,{id,label:p.label,palette:{...p.palette},finish:f,fonts:{body:SANS,display:DISPLAY[id],number:f.number,numericText:SANS},numberAtlasKey:'number:'+id+':atlas',fontScope:'_theme:'+id,uiAssetScope:'skin:theme-'+id+':',dice:{...p.dice},token:{material:f.token},icon:{style:f.edge==='double'?'outlined-ornate':'outlined-simple'},background:{material:f.surface}}];
})));
export {THEME_IDS,RECOMMENDED};
export function cssVariables(id){
 const p=PROFILES[id];if(!p)throw Error('unknown theme');
 const vars=Object.fromEntries(Object.entries(p.palette).map(([k,v])=>['--v3-'+k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),v]));
 for(const [k,v] of Object.entries(p.fonts))vars['--v3-font-'+k]=v;
 vars['--v3-radius']=p.finish.radius+'px';
 return vars;
}
function luminance(hex){const parts=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return parts[0]*.2126+parts[1]*.7152+parts[2]*.0722;}
export function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
export function contrastReport(id){
 const p=PROFILES[id].palette;
 return [['body','text','surface'],['header','text','bg'],['primary','ink','accent'],['speech','bubbleInk','bubble'],['danger','dangerText','danger']].map(([role,a,b])=>({role,ratio:contrast(p[a],p[b]),pass:contrast(p[a],p[b])>=4.5}));
}
// Fixed reference scene, not game rules and not actual game art.
export const REFERENCE=freeze({gameId:'flip7',round:1,target:200,deck:82,latest:'+10',players:[
 {name:'나',seat:0,total:0,round:26,projected:26,cards:['8','6','12'],count:3,status:'진행 중'},
 {name:'가사이 유노',seat:1,total:0,round:46,projected:46,cards:['8','10','1','12','5','+10'],count:5,status:'진행 중'},
 {name:'윤서',seat:2,total:0,round:12,projected:12,cards:['12'],count:1,status:'점수 확보'}
],logs:['윤서: 또 뽑네!','윤서: 이제 그만할래!']});
