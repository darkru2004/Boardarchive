/* Factual card metadata adapted from a-poor/game-room src/game_room/_harmonies_data.py, blob e151667888e9807292d943c4607b3e540e361237.
Score tracks cross-checked with miles2542/harmonies-bot docs/cards_database.json blob 2742715602e7a3bc60874b47a4d179098aeea6c3. Geometry still requires visual verification against original cards. No original art bundled.
MIT License

Copyright (c) 2026 Austin Poor

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
export const TOKEN_COUNTS=Object.freeze([0,23,23,21,19,19,15]);
export const COLORS=Object.freeze(['','blue','gray','brown','green','yellow','red']);
// Stack order is bottom-to-top. Pattern coordinates are axial relative to cube target (0,0); 0 is building base wildcard.
export const CARDS=Object.freeze([
  {"id":0,"name":"Crocodile","points":[4,9,15],"pattern":[[2,0,[3,3,4]],[1,0,[1]],[0,0,[1]]],"spirit":false},
  {"id":1,"name":"Stingray","points":[4,10,16],"pattern":[[1,0,[2]],[0,1,[2]],[0,0,[1]]],"spirit":false},
  {"id":2,"name":"Hippopotamus","points":[3,6,10,16],"pattern":[[1,0,[2,2,2]],[0,0,[1]]],"spirit":false},
  {"id":3,"name":"Otter","points":[5,10,16],"pattern":[[2,0,[4]],[1,0,[4]],[0,0,[1]]],"spirit":false},
  {"id":4,"name":"Frog","points":[2,4,6,10,15],"pattern":[[1,0,[4]],[0,0,[1]]],"spirit":false},
  {"id":5,"name":"Duck","points":[2,4,8,13],"pattern":[[1,0,[0,6]],[0,0,[1]]],"spirit":false},
  {"id":6,"name":"Flamingo","points":[4,10,16],"pattern":[[1,0,[5]],[0,0,[1]],[0,1,[5]]],"spirit":false},
  {"id":7,"name":"Lizard","points":[5,10,16],"pattern":[[2,0,[5]],[1,0,[5]],[0,0,[0,6]]],"spirit":false},
  {"id":8,"name":"Mouse","points":[5,10,17],"pattern":[[0,1,[5]],[0,0,[0,6]],[-1,0,[5]]],"spirit":false},
  {"id":9,"name":"Peacock","points":[5,10,17],"pattern":[[0,1,[1]],[0,0,[0,6]],[-1,0,[1]]],"spirit":false},
  {"id":10,"name":"Squirrel","points":[4,9,15],"pattern":[[1,0,[3,3,4]],[0,0,[0,6]]],"spirit":false},
  {"id":11,"name":"Hedgehog","points":[5,12],"pattern":[[1,0,[3,4]],[0,0,[0,6]],[0,1,[3,4]]],"spirit":false},
  {"id":12,"name":"Bee","points":[8,18],"pattern":[[0,1,[5]],[0,0,[3,4]],[-1,1,[5]],[-1,0,[5]]],"spirit":false},
  {"id":13,"name":"Bear","points":[5,11],"pattern":[[1,0,[2,2]],[0,0,[4]],[0,1,[2,2]]],"spirit":false},
  {"id":14,"name":"Rabbit","points":[5,10,17],"pattern":[[2,0,[0,6]],[1,0,[4]],[0,0,[4]]],"spirit":false},
  {"id":15,"name":"Toucan","points":[4,9,14],"pattern":[[1,0,[1]],[0,0,[3,4]],[0,1,[1]]],"spirit":false},
  {"id":16,"name":"Dog","points":[4,8,13],"pattern":[[1,0,[0,6]],[0,0,[3,4]]],"spirit":false},
  {"id":17,"name":"Koala","points":[3,6,10,15],"pattern":[[1,0,[4]],[0,0,[3,4]]],"spirit":false},
  {"id":18,"name":"Wolf","points":[4,10,16],"pattern":[[1,0,[5]],[0,0,[3,3,4]],[0,1,[5]]],"spirit":false},
  {"id":19,"name":"Kingfisher","points":[5,11,18],"pattern":[[0,1,[1]],[0,0,[3,3,4]],[-1,0,[1]]],"spirit":false},
  {"id":20,"name":"Penguin","points":[4,10,16],"pattern":[[0,1,[1]],[0,0,[2]],[-1,0,[1]]],"spirit":false},
  {"id":21,"name":"Bat","points":[3,6,10,15],"pattern":[[1,0,[3,3,4]],[0,0,[2]]],"spirit":false},
  {"id":22,"name":"Fennec Fox","points":[4,9,16],"pattern":[[2,0,[5]],[1,0,[2]],[0,0,[2]]],"spirit":false},
  {"id":23,"name":"Polar Bear","points":[5,11],"pattern":[[1,0,[1]],[0,0,[2,2]],[0,1,[1]]],"spirit":false},
  {"id":24,"name":"Eagle","points":[5,11],"pattern":[[1,0,[5]],[0,0,[2,2,2]]],"spirit":false},
  {"id":25,"name":"Meerkat","points":[2,5,9,14],"pattern":[[1,0,[5]],[0,0,[2]]],"spirit":false},
  {"id":26,"name":"Crow","points":[4,9],"pattern":[[0,1,[0,6]],[0,0,[5]],[-1,0,[0,6]]],"spirit":false},
  {"id":27,"name":"Llama","points":[5,12],"pattern":[[2,0,[2,2]],[1,0,[5]],[0,0,[5]]],"spirit":false},
  {"id":28,"name":"Heron","points":[5,10,17],"pattern":[[0,1,[3,4]],[0,0,[5]],[-1,0,[3,4]]],"spirit":false},
  {"id":29,"name":"Raccoon","points":[6,12],"pattern":[[0,1,[1]],[0,0,[5]],[-1,1,[1]],[-1,0,[1]]],"spirit":false},
  {"id":30,"name":"Ladybug","points":[2,5,8,12,17],"pattern":[[1,0,[4]],[0,0,[5]]],"spirit":false},
  {"id":31,"name":"Black Panther","points":[5,11],"pattern":[[2,0,[3,4]],[1,0,[3,4]],[0,0,[5]]],"spirit":false},
  {"id":32,"name":"Lion Spirit","points":[0],"pattern":[[1,0,[3,4]],[0,0,[5]],[-1,0,[5]]],"spirit":true},
  {"id":33,"name":"Butterfly Spirit","points":[0],"pattern":[[1,1,[5]],[1,0,[1]],[0,1,[1]],[0,0,[5]]],"spirit":true},
  {"id":34,"name":"Deer Spirit","points":[0],"pattern":[[1,0,[3,3,4]],[0,0,[3,4]],[-1,0,[4]]],"spirit":true},
  {"id":35,"name":"Owl Spirit","points":[0],"pattern":[[1,0,[4]],[0,0,[3,3,4]],[0,1,[4]]],"spirit":true},
  {"id":36,"name":"Raven Spirit","points":[0],"pattern":[[2,0,[0,6]],[1,0,[4]],[0,0,[0,6]]],"spirit":true},
  {"id":37,"name":"Stork Spirit","points":[0],"pattern":[[2,0,[5]],[1,0,[0,6]],[0,0,[0,6]]],"spirit":true},
  {"id":38,"name":"Ram Spirit","points":[0],"pattern":[[1,0,[2,2]],[0,0,[2,2,2]]],"spirit":true},
  {"id":39,"name":"Marmot Spirit","points":[0],"pattern":[[0,1,[2]],[0,0,[2,2]],[-1,0,[2]]],"spirit":true},
  {"id":40,"name":"Dragonfly Spirit","points":[0],"pattern":[[1,0,[3,4]],[0,0,[1]],[-1,0,[3,4]]],"spirit":true},
  {"id":41,"name":"Turtle Spirit","points":[0],"pattern":[[1,0,[2,2]],[0,0,[1]],[-1,0,[1]]],"spirit":true}
].map(c=>Object.freeze({...c,points:Object.freeze(c.points),pattern:Object.freeze(c.pattern.map(([q,r,s])=>Object.freeze([q,r,Object.freeze(s)])))})));
