// UNO family deck catalog, isolated from the deployed classic UNO v1 IDs.
// Data only: no game registration until rules, UI and assets are integrated.
export const FAMILY_COLORS = Object.freeze(['red','yellow','green','blue']);
const colors=FAMILY_COLORS;
function build(set, expected, fill) {
  const cards=[];
  const add=(color,kind,count,extra={})=>{
    for(let i=0;i<count;i++) cards.push(Object.freeze({id:`${set}:${cards.length}`,set,color,kind,...extra}));
  };
  const colored=(kind,count=1,extra={})=>colors.forEach(color=>add(color,kind,count,extra));
  fill(add,colored);
  if(cards.length!==expected||new Set(cards.map(c=>c.id)).size!==expected) throw Error('Invalid deck: '+set);
  return Object.freeze(cards);
}
const standardPack=(id,a,b,c,d)=>build(id,16,(add,colored)=>{
  colored(a);colored(b);add(null,c,4);add(null,d,4);
});
export const CLASSIC_PACKS=Object.freeze({
  stack:standardPack('stack','stack1','stack2','wildStack3','wildStackNumber'),
  reverse:standardPack('reverse','reverseDraw2','reverseSkip','wildPowerReverse','wildNoU'),
  swap:standardPack('swap','swap1','refreshHand','wildForceTrade','wildPassHands'),
  speed:build('speed',16,add=>{
    for(const [color,start] of [['yellow',1],['red',3],['blue',5],['green',7]])
      for(let n=start;n<start+3;n++) add(color,String(n),1,{speed:1});
    add(null,'wildDoubleSpeed',4,{speed:2});
  }),
  billie:build('billie',16,(add,colored)=>{
    colored('revealHands');
    for(const kind of ['wildPassColor','trickWild','wildColorChallenge']) add(null,kind,4);
  }),
  defense:build('defense',16,add=>{
    for(const kind of ['wildBlock','wildBlockRebound','wildBlockDeflect','wildRedirect']) add(null,kind,4);
  })
});
export const ALL_WILD=build('all-wild',112,add=>{
  for(const [kind,n] of Object.entries({wild:54,wildDraw2:10,wildSkip:14,wildReverse:14,wildSkip2:6,wildTargetDraw2:4,wildDraw4:6,wildForcedSwap:4})) add(null,kind,n);
});
export const NO_MERCY=build('no-mercy',168,(add,colored)=>{
  for(const color of colors){
    for(let n=0;n<=9;n++) add(color,String(n),2);
    for(const [kind,count] of Object.entries({draw2:3,skip:3,reverse:3,skipEveryone:2,draw4:2,discardAll:3})) add(color,kind,count);
  }
  for(const [kind,count] of Object.entries({wildReverseDraw4:8,wildColorRoulette:8,wildDraw6:4,wildDraw10:4})) add(null,kind,count);
});
export const SPIN=build('spin-2005',108,(add,colored)=>{
  for(const color of colors){
    add(color,'0',1);
    for(let n=1;n<=9;n++){
      add(color,String(n),1);
      add(color,String(n),1,n<=5?{spin:true}:{});
    }
    for(const kind of ['draw2','skip','reverse']) add(color,kind,2);
  }
  add(null,'wild',4);add(null,'wild4',4);
});
export const SPIN_REFERENCE=build('spin-reference',4,add=>add(null,'wheelReference',4,{playable:false}));
export const GOLF=build('golf',112,(add,colored)=>{
  for(const color of colors){
    for(let n=0;n<=6;n++) add(color,String(n),3,{points:n});
    add(color,'reverse',2,{points:10});
    add(color,'skip',2,{points:11});
    add(color,'draw2',2,{points:12});
    add(color,'doubleDraw2',1,{points:22});
  }
});
export const MERCY_EXPANSION=build('mercy-expansion',24,(add,colored)=>{
  colored('10',2,{replay:true});
  add(null,'wildDiscardAll',8);add(null,'wildReverseDraw8',4);
  add(null,'wildFinalAttack',2);add(null,'wildSuddenDeath',2);
});
export const MERCY_COINS=Object.freeze(Array.from({length:6},(_,i)=>Object.freeze({id:'mercy-coin:'+i,sides:Object.freeze(['mercy','noMercy'])})));
export const FAMILY_DECKS=Object.freeze({'all-wild':ALL_WILD,'no-mercy':NO_MERCY,'spin-2005':SPIN,golf:GOLF});
export const SOURCES=Object.freeze({
  stack:['https://service.mattel.com/instruction_sheets/JCV58-Stack.pdf','https://cardgameuno.fandom.com/wiki/UNO_Stack_Pack'],
  reverse:['https://service.mattel.com/instruction_sheets/JCV56-Reverse.pdf','https://cardgameuno.fandom.com/wiki/UNO_Reverse_Pack'],
  swap:['https://service.mattel.com/instruction_sheets/JCV59-Swap.pdf','https://cardgameuno.fandom.com/wiki/UNO_Swap_Pack'],
  speed:['https://service.mattel.com/instruction_sheets/JCV57-Speed.pdf','https://cardgameuno.fandom.com/wiki/UNO_Speed_Pack'],
  billie:['https://service.mattel.com/instruction_sheets/JHG45_English.pdf','https://cardgameuno.fandom.com/wiki/UNO_Billie_Eilish_Pack'],
  defense:['https://manuals.plus/m/54928635506f6eb485a71c88f6fc569746c78e69c5fe5ceba2b4c22d0814f1c0','https://www.target.com/p/-/A-94788180','https://matteluno.fandom.com/wiki/Uno_Add-On_Packs'],
  'all-wild':['https://boardgamegeek.com/boardgame/352997','https://gigazine.net/news/20220514-uno-all-wild/','https://cardgameuno.fandom.com/wiki/UNO_All_Wild%21'],
  'no-mercy':['https://service.mattel.com/instruction_sheets/HVW18-Eng.pdf','https://www.reddit.com/r/unocardgame/comments/1uqxy3u/help/','https://boardgamegeek.com/thread/3703982/whats-the-card-count','https://steamcommunity.com/sharedfiles/filedetails/?id=3099720582'],
  'spin-2005':['https://service.mattel.com/instruction_sheets/J3719.pdf'],
  golf:['https://service.mattel.com/instruction_sheets/JGM11_DOM.pdf','https://matteluno.fandom.com/wiki/Uno_Golf'],
  'mercy-expansion':['https://service.mattel.com/instruction_sheets/JJB29_English.pdf','https://www.reddit.com/r/unocardgame/comments/1iu2s9h/details_about_uno_no_mercy_expansion_packjjb29/','https://boardgamegeek.com/boardgame/450636/uno-show-em-no-mercy-expansion-pack']
});
// Never mutate classic v1 CARDS. Copy its existing IDs only when assembling
// an isolated expansion state. Unknown or repeated pack IDs fail closed.
export function assembleClassic(base,packs=[]){
  if(base.length!==108||new Set(base.map(c=>c.id)).size!==108)throw Error('Expected classic 108');
  if(!Array.isArray(packs)||new Set(packs).size!==packs.length||packs.some(id=>!Object.hasOwn(CLASSIC_PACKS,id)))throw Error('Unknown or duplicate pack');
  return [...base,...packs.flatMap(id=>CLASSIC_PACKS[id])];
}
export function assembleMercy(expanded=false){return [...NO_MERCY,...(expanded?MERCY_EXPANSION:[])];}
export function assertConservation(cards,zones){
  const expected=new Set(cards.map(c=>c.id)),ids=zones.flat();
  if(expected.size!==cards.length||ids.length!==expected.size||new Set(ids).size!==expected.size||ids.some(id=>!expected.has(id)))throw Error('Card conservation violation');
}
