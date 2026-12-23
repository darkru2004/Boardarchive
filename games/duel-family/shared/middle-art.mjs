// Middle-earth-only art slots. Permanent data IDs and one-based archive indices.
export const middleArtSlots=Object.freeze({
  "chapter-illustration": [
    "ch1-01",
    "ch1-02",
    "ch1-03",
    "ch1-04",
    "ch1-05",
    "ch1-06",
    "ch1-07",
    "ch1-08",
    "ch1-09",
    "ch1-10",
    "ch1-11",
    "ch1-12",
    "ch1-13",
    "ch1-14",
    "ch1-15",
    "ch1-16",
    "ch1-17",
    "ch1-18",
    "ch1-19",
    "ch1-20",
    "ch1-21",
    "ch1-22",
    "ch1-23",
    "ch2-01",
    "ch2-02",
    "ch2-03",
    "ch2-04",
    "ch2-05",
    "ch2-06",
    "ch2-07",
    "ch2-08",
    "ch2-09",
    "ch2-10",
    "ch2-11",
    "ch2-12",
    "ch2-13",
    "ch2-14",
    "ch2-15",
    "ch2-16",
    "ch2-17",
    "ch2-18",
    "ch2-19",
    "ch2-20",
    "ch2-21",
    "ch2-22",
    "ch2-23",
    "ch3-01",
    "ch3-02",
    "ch3-03",
    "ch3-04",
    "ch3-05",
    "ch3-06",
    "ch3-07",
    "ch3-08",
    "ch3-09",
    "ch3-10",
    "ch3-11",
    "ch3-12",
    "ch3-13",
    "ch3-14",
    "ch3-15",
    "ch3-16",
    "ch3-17",
    "ch3-18",
    "ch3-19",
    "ch3-20",
    "ch3-21",
    "ch3-22",
    "ch3-23"
  ],
  "chapter-frame": [
    "green",
    "blue",
    "yellow",
    "grey",
    "red",
    "purple"
  ],
  "chapter-back": [
    "1",
    "2",
    "3"
  ],
  "landmark-illustration": [
    "barad-dur",
    "bree",
    "erebor",
    "grey-havens",
    "helms-deep",
    "isengard",
    "minas-tirith"
  ],
  "landmark-frame": [
    "common"
  ],
  "alliance-token": [
    "elves-1",
    "elves-2",
    "elves-3",
    "dwarves-1",
    "dwarves-2",
    "dwarves-3",
    "hobbits-1",
    "hobbits-2",
    "hobbits-3",
    "humans-1",
    "humans-2",
    "humans-3",
    "ents-1",
    "ents-2",
    "ents-3",
    "wizards-1",
    "wizards-2",
    "wizards-3"
  ],
  "race": [
    "elves",
    "ents",
    "hobbits",
    "humans",
    "dwarves",
    "wizards"
  ],
  "skill": [
    "ruse",
    "strength",
    "courage",
    "knowledge",
    "leadership"
  ],
  "chain": [
    "harp",
    "anvil",
    "pot",
    "horseshoe",
    "fish",
    "pouch",
    "horse",
    "crossbow",
    "helmet",
    "sword",
    "acorn",
    "scroll",
    "campfire",
    "bedroll",
    "chest",
    "armor",
    "axe"
  ],
  "effect": [
    "race_symbol",
    "ring_advance",
    "coins",
    "produce_skills",
    "place_units",
    "produce_skill_choice",
    "opponent_loses_coin",
    "move_units",
    "remove_enemy_unit"
  ],
  "map": [
    "common"
  ],
  "army": [
    "0",
    "1"
  ],
  "fortress": [
    "0",
    "1"
  ],
  "ring-pawn": [
    "0",
    "1"
  ],
  "ring-track": [
    "common"
  ],
  "coin": [
    "common"
  ],
  "scene-portrait": [
    "common"
  ],
  "scene-landscape": [
    "common"
  ],
  "cover": [
    "common"
  ],
  "cover-landscape": [
    "common"
  ],
  "ally-illustration": [
    "tom-bombadil",
    "goldberry",
    "elrond",
    "arwen",
    "boromir",
    "lobelia-sackville-baggins",
    "faramir",
    "witch-king",
    "shelob",
    "uruk-hai-chief",
    "balrog",
    "warg",
    "cave-troll",
    "grima"
  ],
  "ally-frame": [
    "0",
    "1"
  ],
  "ally-back": [
    "0",
    "1"
  ],
  "power": [
    "common"
  ]
});
export function middleArt(ctx,group,id='common'){
 const i=middleArtSlots[group]?.indexOf(String(id))??-1;if(i<0)return null;
 const u=(ctx.artAt?ctx.artAt(group):ctx.art?.(group))?.[i];return typeof u==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(u)?u:null;
}
export function middleImage(doc,ctx,group,id='common',cls='middle-art-icon'){
 const u=middleArt(ctx,group,id);if(!u)return null;const im=doc.createElement('img');im.src=u;im.className=cls;im.alt='';im.draggable=false;return im;
}
export function middleVisual(doc,ctx,group,id,frameGroup,frameId='common'){
 const art=middleImage(doc,ctx,group,id,'middle-art-picture'),frame=middleImage(doc,ctx,frameGroup,frameId,'middle-art-frame');if(!art&&!frame)return null;
 const box=doc.createElement('div');box.className='middle-art-visual';if(art)box.append(art);if(frame)box.append(frame);return box;
}
export function middleCardArt(doc,ctx,c){return c?middleVisual(doc,ctx,'chapter-illustration',c.id,'chapter-frame',c.color):null;}
export function middleSymbols(doc,ctx,c){
 const out=doc.createElement('span');out.className='middle-art-symbols';
 const add=(g,k)=>{const im=middleImage(doc,ctx,g,k);if(im)out.append(im);};
 for(const k of Object.keys(c.cost?.skills??{}))add('skill',k);
 if(c.chainRequires)add('chain',c.chainRequires);if(c.chainGrants)add('chain',c.chainGrants);
 for(const e of c.effects??[]){if(e.race)add('race',e.race);for(const k of Object.keys(e.skills??{}))add('skill',k);add('effect',e.op);}
 return out.childElementCount?out:null;
}
export const middleArtCss=`
.g-duel-middle-earth .middle-art-visual{position:relative;aspect-ratio:5/7;width:100%;overflow:hidden;pointer-events:none;isolation:isolate}
.g-duel-middle-earth .middle-art-picture{position:absolute;inset:13% 9% 28%;width:82%;height:59%;object-fit:cover}
.g-duel-middle-earth .middle-art-frame{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none}
.g-duel-middle-earth .duel-face:has(.middle-art-visual){isolation:isolate}
.g-duel-middle-earth .duel-face>.middle-art-visual{position:absolute;inset:0;height:100%;z-index:-1}
.g-duel-middle-earth .duel-face:has(.middle-art-visual)>small,.g-duel-middle-earth .duel-face:has(.middle-art-visual)>b{background:#101911d9;border-radius:3px;padding:1px 3px;max-width:100%;text-align:center}
.g-duel-middle-earth .duel-face:has(.middle-art-visual)>.duel-symbol{visibility:hidden}
.g-duel-middle-earth .middle-art-icon{width:20px;height:20px;object-fit:contain;vertical-align:middle;pointer-events:none}
.g-duel-middle-earth .middle-art-symbols{display:flex;max-width:100%;flex-wrap:wrap;justify-content:center;gap:1px;background:#151b16a8;border-radius:3px}
.g-duel-middle-earth .middle-art-symbols img{width:13px;height:13px}
.g-duel-middle-earth .duel-exp-dialog-card .middle-art-visual{max-width:180px;margin:auto}
.g-duel-middle-earth .middle-landmark .middle-art-visual{aspect-ratio:10/7}
.g-duel-middle-earth .middle-landmark .middle-art-picture{inset:10% 6% 25%;width:88%;height:65%}
.g-duel-middle-earth .middle-landmark-market{display:flex;gap:4px;min-height:0}
.g-duel-middle-earth .middle-landmark-market button{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:3px;font-size:10px}
.g-duel-middle-earth .middle-landmark-market img{width:38px;height:24px;object-fit:cover;border-radius:3px}
.g-duel-middle-earth .duel-exp-cell .middle-art-icon{width:32px;height:32px;object-fit:cover;border-radius:3px}
.g-duel-middle-earth .duel-ring-track i.middle-ring-art{width:24px;height:24px;top:-8px;background:transparent!important;border:0;border-radius:0;overflow:visible}
.g-duel-middle-earth .middle-ring-art img{width:100%;height:100%;object-fit:contain}
.g-duel-middle-earth[data-middle-bg]{background:linear-gradient(#18231b88,#18231bcc),var(--middle-bg) center/cover!important}
@media(orientation:landscape){.g-duel-middle-earth[data-middle-bg]{background:linear-gradient(#18231b88,#18231bcc),var(--middle-bg-wide) center/cover!important}}
`;
