import {loadLeagueGame,createBotJob,stepBotJob} from './super-league.js';
self.onmessage=async({data})=>{
 try{
  const {season,entry,matches}=data;const mod=await loadLeagueGame(entry);
  const jobs=matches.map(m=>createBotJob(mod,season,m));let active=jobs.slice();
  while(active.length){const next=[];for(const j of active){const result=stepBotJob(mod,j,24);
    if(result)self.postMessage({type:'result',id:j.match.id,result,steps:j.steps});
    else next.push(j);
   }self.postMessage({type:'progress',jobs:next.map(j=>({id:j.match.id,steps:j.steps}))});active=next;
   await new Promise(resolve=>setTimeout(resolve,0));
  }self.postMessage({type:'done'});
 }catch(e){self.postMessage({type:'error',message:String(e?.message||e)});}
};
