// Numerical mechanics, no artwork or original prose. Candidate source: https://github.com/Maximus220/faraway-cardgame/blob/master/class/cards.ts
// Base corrections: https://bodoge.hoobby.net/games/faraway/strategies/49360 ; https://tabletopscoring.com/games/faraway/ . #55 printed card checked against tile055.jpg; expansion transcription provisional.
// MIT License
// 
// Copyright (c) 2025 Maxime
// 
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
// 
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
// 
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.
// 
const colors=["red","green","blue","yellow","colorless"],wonder=["stone","chimera","thistle"];
const regionRows=[
[0,0,1,1,0,0,0,0,null],
[2,0,2,0,0,0,0,0,null],
[1,0,0,0,0,0,0,0,["fixed",4]],
[0,0,1,0,1,0,0,0,null],
[1,0,0,1,0,0,0,0,["fixed",2]],
[2,2,1,0,0,0,0,0,null],
[0,0,0,1,1,0,0,0,null],
[1,2,0,1,0,0,0,0,null],
[2,0,0,0,0,0,0,0,["fixed",5]],
[0,0,0,0,0,0,0,0,["night",3]],
[1,0,0,0,0,0,0,0,["clue",2]],
[3,2,0,0,1,0,0,0,null],
[2,0,0,0,0,0,0,0,["stone",2]],
[0,0,0,0,1,0,0,0,["night",2]],
[1,2,0,0,0,0,0,0,["chimera",2]],
[0,0,0,1,0,0,0,0,["chimera",2]],
[2,0,1,0,0,0,2,0,["stone",3]],
[1,0,0,1,0,0,0,0,["colorSet",10]],
[0,0,0,0,1,0,0,0,["thistle",2]],
[1,3,0,0,0,1,0,0,["night",2]],
[2,1,0,0,0,2,0,0,["fixed",8]],
[1,3,0,0,0,0,0,0,["clue",1]],
[0,1,1,1,0,0,0,0,["colorSet",10]],
[2,1,1,0,0,0,1,0,["night",2]],
[3,1,0,0,0,0,0,0,[["yellow","green"],1]],
[0,1,0,1,0,0,0,0,["thistle",3]],
[3,1,0,0,0,0,0,0,[["yellow","blue"],1]],
[0,1,1,0,0,0,0,0,["chimera",3]],
[3,1,0,0,1,0,0,0,["thistle",2]],
[0,1,1,0,0,0,0,0,["stone",2]],
[3,1,0,0,0,0,0,0,[["yellow","red"],1]],
[0,1,1,1,0,3,0,0,["fixed",7]],
[3,3,0,0,0,0,0,0,["thistle",3]],
[1,1,0,1,0,2,0,0,["chimera",3]],
[3,1,0,1,0,0,0,0,["colorSet",10]],
[0,1,0,0,0,0,2,0,["thistle",4]],
[3,1,0,0,0,0,0,1,["night",3]],
[1,1,1,0,0,0,1,1,["clue",3]],
[0,1,1,0,1,0,2,0,["fixed",9]],
[2,1,0,0,0,1,1,1,["night",3]],
[1,0,0,0,1,2,1,0,["night",4]],
[3,0,0,0,0,1,1,0,[["yellow","green"],2]],
[2,0,1,0,0,0,0,0,["colorSet",10]],
[3,0,0,0,0,1,0,1,[["yellow","blue"],2]],
[1,0,1,0,0,0,3,0,["fixed",13]],
[2,2,0,0,0,2,1,0,["fixed",10]],
[3,0,0,0,0,0,1,1,[["yellow","red"],2]],
[0,0,0,1,0,0,0,0,["stone",3]],
[2,2,0,0,0,2,0,1,["fixed",12]],
[3,0,1,0,0,0,0,2,["green",4]],
[2,0,1,0,0,4,0,0,["fixed",14]],
[0,0,0,0,0,3,0,0,["chimera",4]],
[3,0,0,1,0,0,0,2,["red",4]],
[1,0,0,1,0,0,0,2,["clue",4]],
[2,2,1,0,0,0,1,2,["stone",3]],
[3,0,0,0,1,1,2,0,["blue",4]],
[0,0,0,0,0,0,0,3,["stone",4]],
[1,2,0,0,0,0,3,0,["clue",3]],
[3,2,0,0,0,1,3,0,[["yellow","red"],3]],
[2,2,0,0,0,2,2,0,["fixed",16]],
[1,0,0,0,1,0,4,0,["fixed",17]],
[3,2,0,0,0,0,0,3,[["yellow","blue"],3]],
[1,2,0,0,0,0,2,1,["fixed",15]],
[2,2,0,0,0,2,0,2,["fixed",18]],
[3,2,0,0,0,0,0,3,[["yellow","green"],3]],
[2,0,0,0,0,4,0,0,["fixed",20]],
[1,2,0,0,0,0,2,2,["fixed",19]],
[2,0,0,0,0,5,0,0,["fixed",24]]
];
const sanctuaryRows=[
[1,0,0,0,0,0,0,0,["green",1]],
[0,0,0,0,0,0,0,0,["red",1]],
[2,0,0,0,0,0,0,0,["blue",1]],
[3,0,0,0,0,0,0,0,["yellow",1]],
[4,0,0,0,0,0,0,0,[["blue","yellow"],1]],
[4,0,0,0,0,0,0,0,[["green","red"],1]],
[4,0,0,0,0,0,0,0,[["red","yellow"],1]],
[4,0,0,0,0,0,0,0,[["yellow","green"],1]],
[4,0,0,0,0,0,0,0,[["green","blue"],1]],
[4,0,0,0,0,0,0,0,[["red","blue"],1]],
[2,0,0,1,0,0,0,0,null],
[2,0,1,0,0,0,0,0,null],
[2,0,0,0,1,0,0,0,null],
[1,0,0,1,0,0,0,0,null],
[1,0,1,0,0,0,0,0,null],
[1,2,0,0,0,0,0,0,null],
[0,0,0,1,0,0,0,0,null],
[0,0,0,0,1,0,0,0,null],
[0,0,1,0,0,0,0,0,null],
[3,0,1,0,0,0,0,0,null],
[3,2,0,0,0,0,0,0,null],
[3,0,0,0,0,0,0,0,["colorSet",4]],
[3,0,0,0,0,0,0,0,["clue",1]],
[4,0,0,0,0,0,0,0,["fixed",5]],
[2,2,0,0,0,0,0,0,null],
[4,2,1,0,0,0,0,0,null],
[4,2,0,1,0,0,0,0,null],
[4,2,0,0,1,0,0,0,null],
[4,0,0,0,0,0,0,0,["thistle",2]],
[4,0,0,0,0,0,0,0,["stone",2]],
[4,0,0,0,0,0,0,0,["chimera",2]],
[4,0,0,0,0,0,0,0,["clue",2]],
[4,2,0,0,0,0,0,0,["colorSet",4]],
[1,0,0,0,0,0,0,0,["night",1]],
[4,0,1,0,0,0,0,0,["night",1]],
[4,0,0,1,0,0,0,0,["clue",1]],
[4,0,1,0,0,0,0,0,["clue",1]],
[4,2,0,0,0,0,0,0,["clue",1]],
[4,0,1,0,0,0,0,0,["stone",1]],
[4,0,0,1,0,0,0,0,["chimera",1]],
[4,0,0,0,1,0,0,0,["thistle",1]],
[0,1,0,0,0,0,0,0,null],
[4,1,1,0,0,0,0,0,null],
[4,1,0,1,0,0,0,0,null],
[4,1,0,0,1,0,0,0,null]
];
function decode(row,id,kind){const [color,flags,a,b,c,d,e,f,reward]=row;const symbols=x=>Object.fromEntries(wonder.flatMap((k,i)=>x[i]?[[k,x[i]]]:[]));return {[kind]:id,biome:colors[color],night:!!(flags&1),clue:!!(flags&2),wonders:symbols([a,b,c]),quest:symbols([d,e,f]),fame:reward?(reward[0]==='fixed'?reward[1]:{per:Array.isArray(reward[0])?{region1:reward[0][0],region2:reward[0][1]}:reward[0],score:reward[1]}):undefined};}
export const catalog={regions:regionRows.map((r,i)=>decode(r,i+1,'number')),sanctuaries:sanctuaryRows.map((r,i)=>decode(r,i+1,'tile'))};

const expansionRegionRows=[[0,[4,0,1,1,1,0,0,0,null]],[69,[0,2,0,0,0,0,0,0,["wonderSet",7]]],[70,[4,2,0,0,0,0,0,0,["fixed",6]]],[71,[1,0,1,0,0,0,0,0,["wonderSet",7]]],[72,[4,3,0,0,0,0,5,0,["fixed",26]]],[73,[3,1,0,1,0,0,0,4,["colorless",5]]],[74,[4,1,0,0,1,0,0,0,["wonderSet",7]]],[75,[2,3,0,0,0,6,0,0,["fixed",28]]],[76,[4,1,0,0,0,2,2,2,["colorless",4]]]];
const expansionSanctuaryRows=[[46,[4,0,2,0,0,0,0,0,null]],[47,[4,2,0,0,0,0,0,0,["wonderSet",3]]],[48,[4,0,0,1,0,0,0,0,["colorless",1]]],[49,[4,0,0,0,1,0,0,0,["colorless",1]]],[50,[1,0,0,0,0,0,0,0,["wonderSet",3]]],[51,[2,0,0,0,0,0,0,0,["colorless",2]]],[52,[3,1,0,0,0,0,0,0,["colorless",1]]],[53,[0,0,0,0,0,0,0,0,["wonderSet",3]]]];
export const extendedCatalog={regions:[...catalog.regions,...expansionRegionRows.map(([id,r])=>decode(r,id,'number'))],sanctuaries:[...catalog.sanctuaries,...expansionSanctuaryRows.map(([id,r])=>decode(r,id,'tile'))]};
