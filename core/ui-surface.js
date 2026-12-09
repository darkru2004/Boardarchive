// UI Surface V1: opt-in finishing only. Theme V4 remains the single art owner.
// All dimensions are paint-only; no padding, width, height or display rules.
const MATERIALS=Object.freeze({
 wood:Object.freeze({depth:4,light:.25,shade:.55,contact:.45}),
 brass:Object.freeze({depth:4,light:.42,shade:.62,contact:.48}),
 soft:Object.freeze({depth:3,light:.33,shade:.35,contact:.32})
});
const THEME_MATERIAL=Object.freeze({classic:'wood',casino:'brass',retro:'wood',casual:'soft',mystery:'wood',modern:'soft',industrial:'brass',fantasy:'brass',nature:'wood',vintage:'wood'});
const ROLES=Object.freeze({'button-normal':'button','button-primary':'button','button-secondary':'button','button-danger':'button','panel-standard':'panel','panel-modal':'panel','panel-log':'panel','bubble-speech':'bubble','bubble-thought':'bubble','counter-score':'counter','counter-resource':'counter','counter-health':'counter'});
export function surfaceProfile(theme,role){
 if(!Object.hasOwn(THEME_MATERIAL,theme)||!Object.hasOwn(ROLES,role))return null;
 const material=THEME_MATERIAL[theme],kind=ROLES[role],m=MATERIALS[material];
 const depth=kind==='button'?m.depth:kind==='panel'?3:2;
 const light='rgba(255,255,255,'+m.light+')',shade='rgba(0,0,0,'+m.shade+')',contact='rgba(0,0,0,'+m.contact+')';
 const face='inset 0 1px 1px '+light+', inset 0 -2px 2px '+shade;
 return Object.freeze({material,kind,vars:Object.freeze({
  '--surface-rest':face+', 0 '+depth+'px 0 '+shade+', 0 '+(depth+3)+'px 7px '+contact,
  '--surface-pressed':'inset 0 2px 4px '+shade+', 0 1px 1px '+contact,
  '--surface-selected':face+', 0 '+depth+'px 0 '+shade+', 0 0 8px var(--te-accent,var(--v3-accent,var(--uik-accent,#e5c17e)))',
  '--surface-press-y':Math.min(2,depth)+'px',
  '--surface-focus':'var(--te-accent,var(--v3-accent,var(--uik-accent,#e5c17e)))'
 })});
}
