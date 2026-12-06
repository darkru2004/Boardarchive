// Public-state-only presentation cues. Does not modify engine state or AI strategy.
import S from '../data/seven-wonders-data.mjs';
import M from '../data/middle-earth-data.mjs';
import {pantheonDefinitions} from '../games/seven.mjs';
import {agoraDefinitions} from '../games/agora.mjs';
const index=xs=>Object.fromEntries(xs.map(x=>[x.id,x]));
const SC=index([...S.cards,...pantheonDefinitions.cards,...agoraDefinitions.cards]),ST=index([...S.progressTokens,...pantheonDefinitions.progress,...agoraDefinitions.progress]),MC=index(M.cards),MT=index(M.allianceTokens);
export function threats(g,seat){const p=g.players[seat],seven=g.kind==='seven';const ds=seven?[...p.cards.map(x=>SC[x]),...p.progress.map(x=>ST[x])]:[...p.cards.map(x=>MC[x]),...p.tokens.map(x=>MT[x])];const symbols=new Set(ds.flatMap(d=>d?.effects??[]).filter(e=>e.op===(seven?'science':'race_symbol')).map(e=>seven?e.symbol:e.race));if(p.divinities?.includes('ishtar'))symbols.add('law');if(p.snakeSymbol)symbols.add(p.snakeSymbol);return seven?{military:g.military*(seat===0?1:-1)>=6,symbols:symbols.size>=5,...(g.agora?{political:g.agora.chambers.filter(c=>c.controller===seat).length>=5}:{})}:{ring:g.ring[seat]>=11,regions:g.presence[seat]>=6,symbols:symbols.size>=5};}
export function publicEvent(before,after,move,actor,human){
 const bot=1-human;
 if(after.result){if(after.result.winner===null)return null;return {speaker:bot,key:after.result.winner===bot?'win':'lose'};}
 const a=threats(before.game,human),b=threats(after.game,human);
 if(Object.keys(b).some(k=>b[k]&&!a[k]))return {speaker:bot,key:'pressure',targetSeat:human};
 if(actor===human)return null;
 if(move.kind==='build')return {speaker:actor,key:'build'};
 if(move.kind==='discard')return {speaker:actor,key:'discard'};
 if(['wonder','landmark','activate','trigger_conspiracy','ally_enter','ally_exit'].includes(move.kind))return {speaker:actor,key:'build_special'};
 return null;
}
