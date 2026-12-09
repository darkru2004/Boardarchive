// UI Surface V1.2: opt-in physical finish. V4 remains the single art owner.
// Paint-only: 9-slice visual width, bevel, sidewall, contact shadow and press travel.
const MATERIALS=Object.freeze({
 wood:Object.freeze({depth:6,light:.14,shade:.38,contact:.48,rim:[9,11],panel:10,small:6}),
 brass:Object.freeze({depth:6,light:.22,shade:.45,contact:.48,rim:[9,11],panel:11,small:6}),
 soft:Object.freeze({depth:6,light:.18,shade:.32,contact:.35,rim:[9,11],panel:10,small:6})
});
const THEME_MATERIAL=Object.freeze({classic:'wood',casino:'brass',retro:'wood',casual:'soft',mystery:'wood',modern:'soft',industrial:'brass',fantasy:'brass',nature:'wood',vintage:'wood'});
const ROLES=Object.freeze({'button-normal':'button','button-primary':'button','button-secondary':'button','button-danger':'button','panel-standard':'panel','panel-modal':'panel','panel-log':'panel','bubble-speech':'bubble','bubble-thought':'bubble','counter-score':'counter','counter-resource':'counter','counter-health':'counter'});
export function surfaceProfile(theme,role){
 if(!Object.hasOwn(THEME_MATERIAL,theme)||!Object.hasOwn(ROLES,role))return null;
 const material=THEME_MATERIAL[theme],kind=ROLES[role],m=MATERIALS[material];
 const depth=kind==='button'?m.depth:kind==='panel'?4:2;
 const rim=kind==='button'?m.rim.map(v=>v+'px').join(' '):kind==='panel'?m.panel+'px':m.small+'px';
 const travel=kind==='button'?4:0;
 const light='rgba(255,255,255,'+m.light+')',shade='rgba(0,0,0,'+m.shade+')',contact='rgba(0,0,0,'+m.contact+')';
 // The sidewall uses the SAME role colour as the face, never a separate wood pedestal.
 const token=role==='button-primary'?'accent':role==='button-danger'?'danger':role.startsWith('bubble-')?'bubble':role==='panel-log'?'bg':'surface';
 const fallback={accent:'#d5ac66',danger:'#84323b',bubble:'#ead8b4',bg:'#261c16',surface:'#483427'}[token];
 const faceColor='var(--surface-face,var(--te-'+token+',var(--v3-'+token+','+fallback+')))';
 const body='color-mix(in srgb,'+faceColor+' 66%,#18110d)';
 const base='color-mix(in srgb,'+faceColor+' 36%,#0b0908)';
 // Remove the bright outer bevel; the illustrated rim itself supplies the highlight.
 const face='inset 0 1px 2px '+light+', inset 0 -2px 4px '+shade;
 const side='0 2px 0 '+body+', 0 '+Math.max(2,depth-1)+'px 0 '+body+', 0 '+depth+'px 0 '+base;
 const accent='var(--te-accent,var(--v3-accent,var(--uik-accent,#e5c17e)))';
 return Object.freeze({material,kind,vars:Object.freeze({
  '--surface-rim':rim,
  '--surface-radius':kind==='button'?'5px':'4px',
  '--surface-rest':face+', '+side+', 0 '+(depth+4)+'px 9px '+contact,
  '--surface-pressed':'inset 0 3px 5px '+shade+', 0 1px 0 '+body+', 0 2px 0 '+base+', 0 3px 4px '+contact,
  '--surface-selected':face+', '+side+', 0 0 10px '+accent,
  '--surface-press-y':travel+'px',
  '--surface-focus':accent
 })});
}

// V4 default: shared/theme decoration is not a reason to restore a frame.
// Explicit game-specific artwork and functional slots/icons remain game-owned.
export function isFramelessRole(role){
 return typeof role==='string'&&(/^(button|panel|bubble|counter|avatar)-/.test(role)||['decor-bar','decor-corner','decor-divider','decor-badge'].includes(role));
}
export function suppressSharedFrame(role,asset,gameId){
 if(!isFramelessRole(role))return false;
 // A per-game explicitly installed role image is not a shared theme decoration.
 return !(asset?.mode==='image'&&typeof asset.key==='string'&&asset.key.startsWith('skin:'+gameId+':')&&gameId!=='all');
}
