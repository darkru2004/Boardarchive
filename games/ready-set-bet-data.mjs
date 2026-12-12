// Ready Set Bet base-game data. No real-money transactions.
 // Official reference: https://www.alderac.com/wp-content/uploads/2025/04/ReadySetBet_BaseGame_Rulebook_Optimized.pdf
// Prop values use the conversation's research ledger, not a complete independent deck scan.
// The five explicitly authorized replacements are flagged "house". Stable IDs are local.
export const HORSES = Object.freeze([
  {id:3,label:"2/3",name:"딥 본드",color:"blue",bonus:3},
  {id:4,label:"4",name:"메이쇼 타바루",color:"blue",bonus:3},
  {id:5,label:"5",name:"마스커레드 볼",color:"orange",bonus:2},
  {id:6,label:"6",name:"티엠 오페라 오",color:"red",bonus:1},
  {id:7,label:"7",name:"이퀴녹스",color:"black",bonus:0},
  {id:8,label:"8",name:"키타산 블랙",color:"red",bonus:1},
  {id:9,label:"9",name:"오르페브르",color:"orange",bonus:2},
  {id:10,label:"10",name:"타스티에라",color:"blue",bonus:3},
  {id:11,label:"11/12",name:"골드쉽",color:"blue",bonus:3}
].map(Object.freeze));
const blue=[3,4,10,11],orange=[5,9];
const researched=[
 [3,[8],4,3],[7,blue,2,6],[6,orange,3,3],[5,[7],3,2],
 [5,[6],2,1],[7,orange,2,5],[5,[8],3,3],[3,[5],2,1],
 [9,[6],3,3],[10,[6],4,3],[9,[7],4,4],[6,blue,3,5],
 [11,[8],4,3],[8,orange,3,3],[11,[6],3,2],[10,[5],3,3],
 [10,[9],2,1],[11,[9],3,3],[8,blue,2,3],[11,[5],2,1],
 [4,[8],3,2],[4,[5],3,3],[3,[6],3,2]
];
const replacements=[[3,[9],3,3],[4,[6],4,3],[4,[9],3,3],[10,[8],3,2],[9,[8],2,1]];
export const PROP_CARDS=Object.freeze([...researched,...replacements].map(([horse,opponents,multiplier,loss],i)=>Object.freeze({
 id:"prop-"+String(i+1).padStart(2,"0"),horse,opponents:Object.freeze([...opponents]),multiplier,loss,source:i<researched.length?"research-ledger":"house"
})));
export const EXOTIC_CARDS=Object.freeze([
 {id:"tight-race",multiplier:6,loss:2},
 {id:"late-start",multiplier:4,loss:1},
 {id:"photo-finish",multiplier:5,loss:3},
 {id:"by-a-nose",multiplier:5,loss:3},
 {id:"blow-out",multiplier:4,loss:2}
].map(Object.freeze));
export const COLOR_SPOTS=Object.freeze([
 {id:"blue-wins",kind:"color",color:"blue",multiplier:5,loss:4},
 {id:"orange-wins",kind:"color",color:"orange",multiplier:3,loss:1},
 {id:"red-wins",kind:"color",color:"red",multiplier:2,loss:1},
 {id:"seven-fifth-or-worse",kind:"rank-worse",horse:7,rank:5,multiplier:4,loss:0}
].map(Object.freeze));
const vip=[];
function add(kind,variants){variants.forEach((variant,i)=>vip.push(Object.freeze({id:kind+"-"+(i+1),kind,...variant})));}
add("complimentary",[{}, {}, {}]);
add("snake-boxcars",[{}, {}, {}]);
add("favorite",[3,4,10,11].map(horse=>({horse})));
add("side-bet",[{horses:[5,6]},{horses:[8,9]}]);
add("high-roller",[{},{}]);
add("bold",[{},{}]);
add("last-minute",[{}]);
add("piggyback",[2,3,4].map(value=>({value})));
add("extra-token",["black","white"].flatMap(color=>[2,3,4,5,6,7].map(value=>({color,value,waiveSpotLoss:value===2,extraLoss:({2:0,3:0,4:1,5:2,6:3,7:5})[value]}))));
export const VIP_CARDS=Object.freeze(vip);
export const SIDE_PAY=Object.freeze({5:[10,8,3],6:[6,4,2],8:[6,4,2],9:[10,8,3]});
export const VIP_GRANT=Object.freeze([9,6,4]);
export const HIGH_ROLLER_BONUS=Object.freeze({blue:3,orange:2,red:1,black:0});

// Board photo: https://misutmeeple.com/2023/02/resena-ready-set-bet/
// Seven cells per horse: SHOW x2, PLACE x2, WIN x3.
// Multipliers and red-circle presence transcribed; tiny loss numerals need final review.
// provisionalLoss is deliberately distinct from verified original card data.
const boardRows={
 3:[[4,4,5,5,7,8,9],[4,3,4,3,2,2,2]],
 4:[[3,3,4,4,5,6,7],[3,0,1,0,1,0,0]],
 5:[[2,2,2,3,4,4,5],[2,0,2,2,2,0,0]],
 6:[[1,1,2,2,3,3,3],[2,0,1,1,1,1,0]],
 7:[[1,1,2,2,3,3,3],[2,1,2,2,2,2,1]],
 8:[[1,1,2,2,3,3,3],[2,0,1,1,1,1,0]],
 9:[[2,2,2,3,4,4,5],[2,0,2,2,2,0,0]],
 10:[[3,3,4,4,5,6,7],[3,0,1,0,1,0,0]],
 11:[[4,4,5,5,7,8,9],[4,3,4,3,2,2,2]]
};
export const BOARD_SPOTS=Object.freeze(HORSES.flatMap(h=>boardRows[h.id][0].map((multiplier,column)=>Object.freeze({
 id:"board-"+h.id+"-"+column,horse:h.id,column,kind:column<2?"show":column<4?"place":"win",
 multiplier,loss:boardRows[h.id][1][column],provisionalLoss:true
}))));
