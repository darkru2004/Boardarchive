import {loadLeagueGame,createBotJob,stepBotJob,matchGameId,checkSeasonGame} from './super-league.js';
self.onmessage=async({data})=>{
 try{
  const {season,entry,entries,matches}=data,byId=new Map((entries||[entry]).map(e=>[e.id,e])),mods=new Map();
  for(const m of matches){const id=matchGameId(season,m),e=byId.get(id);checkSeasonGame(season,e,m);if(!mods.has(id))mods.set(id,await loadLeagueGame(e));}
  const jobs=matches.map(m=>{const mod=mods.get(matchGameId(season,m));return {...createBotJob(mod,season,m),mod};});let active=jobs.slice();
  while(active.length){const next=[];for(const j of active){const result=stepBotJob(j.mod,j,24);
    if(result)self.postMessage({type:'result',id:j.match.id,result,steps:j.steps});
    else next.push(j);
   }self.postMessage({type:'progress',jobs:next.map(j=>({id:j.match.id,steps:j.steps}))});active=next;
   await new Promise(resolve=>setTimeout(resolve,0));
  }self.postMessage({type:'done'});
 }catch(e){self.postMessage({type:'error',message:String(e?.message||e)});}
};
