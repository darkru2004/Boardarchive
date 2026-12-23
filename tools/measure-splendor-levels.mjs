// S4 Splendor baseline: full level-pair matrix, equal deck seeds and seat rotation.
import sp from '../games/splendor/splendor.js';
import { makeRng } from '../sdk/core/rng.js';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const N=Number(process.argv[2]??40), seed=Number(process.argv[3]??92000);
if(!Number.isSafeInteger(N)||N<2||N%2||!Number.isSafeInteger(seed)||seed<0)throw Error('Use even positive games-per-pair and a nonnegative integer seed.');
const T=skill=>({skill,aggression:5,risk:5,patience:5,bluff:3,targetMode:'none'});
const matrix=[];
for(let lo=2;lo<10;lo++){
  const row=[];
  for(let hi=lo+1;hi<=10;hi++){
    let wins=0, delta=0, rounds=0, errors=0, firstError=null;
    for(let i=0;i<N;i++){
      const h=i%2, sd=seed+Math.floor(i/2);
      const s=sp.newGame({players:[{human:false},{human:false}],rng:makeRng(sd)});
      const rr=[makeRng(sd*7+11),makeRng(sd*7+13)];
      try{
        let n=0;
        while(!sp.isOver(s)){
          if(++n>1000)throw Error('action limit');
          const seat=s.turn;
          const ch=sp.botChoose(s,T(seat===h?hi:lo),rr[seat],{seat,allySeats:[],rivalSeats:[]});
          sp.applyMove(s,ch.move);
        }
        const a=sp.result(s).ranking, ws=a.filter(x=>x.rank===1);
        if(ws.some(x=>x.seat===h))wins+=1/ws.length;
        delta+=a.find(x=>x.seat===h).score-a.find(x=>x.seat!==h).score;
        rounds+=s.round;
      }catch(e){errors++;firstError??=String(e);}
    }
    const completed=N-errors;
    row.push({hi,completed,wins,winRate:completed?wins/completed:null,meanScoreGap:completed?delta/completed:null,meanRounds:completed?rounds/completed:null,errors,firstError});
  }
  matrix.push({lo,row});
}
const hash=path=>createHash('sha256').update(readFileSync(new URL(path,import.meta.url))).digest('hex');
const failures=matrix.reduce((a,r)=>a+r.row.reduce((b,x)=>b+x.errors,0),0);
console.log(JSON.stringify({gameId:'splendor',mode:'base',players:2,source:hash('../games/splendor/splendor.js'),rngSource:hash('../sdk/core/rng.js'),gamesPerPair:N,seed,total:N*36,failures,matrix},null,2));
if(failures)process.exitCode=1;
