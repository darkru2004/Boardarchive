import {ono99,lobo77,dos} from '../games/compact-cards/rules.mjs';
function rng(seed){let x=seed>>>0;const next=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};const int=n=>Math.floor(next()*n);return {next,int,pick:a=>a[int(a.length)],shuffle:a=>{a=a.slice();for(let i=a.length-1;i>0;i--){let j=int(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}};}
function smoke(impl){const checks=[];for(const [id,g,max] of impl){let count=0,maxMoves=0;for(let n=2;n<=max;n++)for(let seed=1;seed<=12;seed++){let r=rng(seed+100*n),s=g.newGame({players:Array.from({length:n},()=>({})),rng:r});let k=0;while(!g.isOver(s)&&k++<2500){let m=g.botChoose(s,{skill:seed%10+1},r).move;g.applyMove(s,m,r);let all=[...s.deck,...s.hands.flat(),...(s.dis||s.piles.flat())];if(all.length!==g.cards.length||new Set(all).size!==all.length)throw Error(id+" card conservation");if(k===10)s=JSON.parse(JSON.stringify(s));}if(!g.isOver(s))throw Error(id+" timeout");if(g.result(s).ranking.length!==n)throw Error(id+" rank");maxMoves=Math.max(maxMoves,k);count++;}checks.push({id,count,maxMoves});}return checks;}
console.log(smoke([["ono-99",ono99,6],["lobo-77",lobo77,8],["dos",dos,4]]));

// Digital submission challenge: no pre-submit threshold filter, no poisoned shared total.
{
 const r=rng(991),g=ono99,s=g.newGame({players:[{human:true},{},{}],rng:r,options:{firstSeat:0}});
 const id=g.cards.find(c=>c.kind==='number'&&c.value===5).id;
 const old=s.hands[0][0], idx=s.deck.indexOf(id);
 if(!s.hands[0].includes(id)){if(idx>=0)s.deck[idx]=old;else{const h=s.hands.find(h=>h.includes(id));h[h.indexOf(id)]=old;}s.hands[0][0]=id;}
 s.total=94;
 const m={type:'play',id};
 if(!g.legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m)))throw Error('danger card was filtered');
 const before=JSON.stringify(s.dis);
 g.applyMove(s,m,r);
 if(!s.out[0]||s.total!==94||s.last.after!==99||!s.last.failed||s.turn===0||JSON.stringify(s.dis)!==before)throw Error('danger submission result');
}
