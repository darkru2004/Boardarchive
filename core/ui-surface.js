// UI Surface V1.1: opt-in physical finish. V4 remains the single art owner.
// Paint-only: 9-slice visual width, bevel, sidewall, contact shadow and press travel.
const MATERIALS=Object.freeze({
 wood:Object.freeze({depth:7,light:.42,shade:.64,contact:.48,rim:[11,13],panel:12,small:7,body:'#634126',base:'#352217'}),
 brass:Object.freeze({depth:6,light:.60,shade:.67,contact:.48,rim:[10,12],panel:12,small:7,body:'#98703e',base:'#50361e'}),
 soft:Object.freeze({depth:6,light:.46,shade:.42,contact:.35,rim:[9,11],panel:10,small:6,body:'#536777',base:'#2c3948'})
});
const THEME_MATERIAL=Object.freeze({classic:'wood',casino:'brass',retro:'wood',casual:'soft',mystery:'wood',modern:'soft',industrial:'brass',fantasy:'brass',nature:'wood',vintage:'wood'});
const ROLES=Object.freeze({'button-normal':'button','button-primary':'button','button-secondary':'button','button-danger':'button','panel-standard':'panel','panel-modal':'panel','panel-log':'panel','bubble-speech':'bubble','bubble-thought':'bubble','counter-score':'counter','counter-resource':'counter','counter-health':'counter'});
export function surfaceProfile(theme,role){
 if(!Object.hasOwn(THEME_MATERIAL,theme)||!Object.hasOwn(ROLES,role))return null;
 const material=THEME_MATERIAL[theme],kind=ROLES[role],m=MATERIALS[material];
 const depth=kind==='button'?m.depth:kind==='panel'?5:3;
 const rim=kind==='button'?m.rim.map(v=>v+'px').join(' '):kind==='panel'?m.panel+'px':m.small+'px';
 const travel=kind==='button'?4:0;
 const light='rgba(255,255,255,'+m.light+')',shade='rgba(0,0,0,'+m.shade+')',contact='rgba(0,0,0,'+m.contact+')';
 const face='inset 0 3px 3px '+light+', inset 0 -4px 5px '+shade+', inset 0 0 8px #0003';
 const side='0 2px 0 '+m.body+', 0 '+Math.max(2,depth-2)+'px 0 '+m.body+', 0 '+depth+'px 0 '+m.base;
 const accent='var(--te-accent,var(--v3-accent,var(--uik-accent,#e5c17e)))';
 return Object.freeze({material,kind,vars:Object.freeze({
  '--surface-rim':rim,
  '--surface-rest':face+', '+side+', 0 '+(depth+4)+'px 9px '+contact,
  '--surface-pressed':'inset 0 3px 5px '+shade+', 0 1px 0 '+m.body+', 0 2px 0 '+m.base+', 0 3px 4px '+contact,
  '--surface-selected':face+', '+side+', 0 0 10px '+accent,
  '--surface-press-y':travel+'px',
  '--surface-focus':accent
 })});
}
