/* Optional common image-only backup namespace. */
export const TOKEN_ART_IDS=Object.freeze([
  "token-chip-plastic",
  "token-chip-casino",
  "token-coin-metal",
  "token-wood-cube",
  "token-wood-disc",
  "token-wood-bar",
  "token-wood-hex",
  "token-wood-meeple",
  "token-wood-pawn",
  "token-wood-worker",
  "token-wood-house",
  "token-base-round",
  "token-base-square",
  "token-base-hex",
  "token-marker-score",
  "token-marker-first",
  "token-marker-target",
  "token-marker-direction",
  "token-state-injured",
  "token-state-locked",
  "token-state-exhausted",
  "token-state-active",
  "token-state-target",
  "token-state-protected",
  "token-tray-round",
  "token-tray-rect",
  "token-tray-slot"
]);
function createTokenArt(ids){
 const known=new Set(ids);
 const key=id=>known.has(id)?'art:token-engine:'+id+':01':null;
 const valid=url=>typeof url==='string'&&url.length<=8_000_000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(url);
 const resolve=(portraits,id)=>{const k=key(id);if(!k)return null;const u=portraits?.get?.(k);return valid(u)?u:null;};
 return Object.freeze({key,resolve,valid});
}
export const tokenArt=createTokenArt(TOKEN_ART_IDS);
