#!/usr/bin/env node
import {dialoguePackPath} from '../sdk/core/dialogue.js';
// Character onboarding: name -> authoring order -> validated append-only registration.
// No runtime AI, new game rules, existing character mutations or new dialogue hooks.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {validateCharacter,LINE_KEYS,ID_RE} from '../sdk/core/schema.js';
import {validateDialoguePack} from '../sdk/core/dialogue.js';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
const exists=p=>existsSync(join(root,p));
const requireOK=(v,m)=>{if(!v)throw Error(m)};
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
const clean=s=>String(s||'').normalize('NFC').trim();
const write=(p,v)=>writeFileSync(join(root,p),JSON.stringify(v,null,2)+'\n');
const digest=s=>createHash('sha256').update(s).digest('hex');
const minFor=(e,s)=>s?.minLines||Math.max(1,Math.min(2,...Object.values(e.lines||{}).map(a=>a.length)));
const rosterPath='sdk/data/characters.json',profilePath='sdk/data/dialogue/profiles.json';
const packPath=id=>dialoguePackPath(id);
const specPath=id=>'tools/dialogue-events/'+id+'.json';
function getState(){
 const roster=read(rosterPath),master=read(profilePath),catalog=read('games/index.json');
 const games=catalog.games.filter(g=>!g.retired&&g.players?.max>1);
 requireOK(roster.characters.every(c=>own(master.profiles,c.id)),'existing profile missing');
 return {roster,master,games};
}
function identity(name,id,roster){
 name=clean(name);requireOK(name&&name.length<=80,'name required, up to 80 characters');
 const slug=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,32);
 id=id||(ID_RE.test(slug)?slug:'char-'+digest(name).slice(0,12));
 requireOK(ID_RE.test(id),'invalid id');
 requireOK(!roster.characters.some(c=>c.id===id||clean(c.name).toLowerCase()===name.toLowerCase()),'character name/id already registered');
 return {name,id};
}
function plan(name,id,state){
 const {roster,master,games}=state,identityData=identity(name,id,roster);
 const gamePlans=games.map(g=>{
  const spec=exists(specPath(g.id))?read(specPath(g.id)):null;
  requireOK(!g.dialoguePack||exists(packPath(g.id)),g.id+': registered pack missing');
  const pack=g.dialoguePack?read(packPath(g.id)):null;
  const legacyKeys=[...new Set(roster.characters.flatMap(c=>Object.keys(c.gameTweaks?.[g.id]?.lines||{})))];
  // Direct literal calls can be discovered, wrapper/dynamic event calls cannot be assumed.
  const srcPath='games/'+g.file,src=exists(srcPath)?readFileSync(join(root,srcPath),'utf8'):'';
  const direct=[...src.matchAll(/\bctx(?:\?\.|\.)say\s*\(\s*[^,\n]+,\s*['"]([a-z][a-z0-9._-]*)['"]/g)].map(m=>m[1]);
  // Shared UNO adapter calls ctx.say for draw/UNO/win, with common good/bad keys.
  // Resolve the actual shared presenter instead of treating thin variant wrappers as missing.
  const family=/from ['"]\.\/uno-family-game\.js['"]/.test(src);
  const familySource=family&&exists('games/uno-family/uno-family-ui.js')?readFileSync(join(root,'games/uno-family/uno-family-ui.js'),'utf8'):'';
  const familyKeys=familySource.includes("ctx.say?.(e.seat,e.k==='draw'?'bad':'good')")?['bad','good']:[];
  const legacy=[...new Set([...legacyKeys,...direct.filter(k=>!LINE_KEYS.includes(k)),...familyKeys])].sort();
  const events=Object.fromEntries(Object.entries(pack?.events||{}).map(([key,e])=>{
   const s=spec?.events?.[key];
   return [key,{minLines:minFor(e,s),meaning:s?.meaning||null,trigger:s?.trigger||null,publicFacts:s?.publicFacts||[],forbidden:s?.forbidden||[],target:e.target||'optional',examples:Object.values(e.lines||{}).slice(0,3)}];
  }));
  return {id:g.id,name:g.name,description:g.desc,source:srcPath,registeredPack:!!pack,
   legacyKeys:legacy,legacyExamples:Object.fromEntries(legacy.map(k=>[k,roster.characters.flatMap(c=>(c.gameTweaks?.[g.id]?.lines?.[k]||[])).slice(0,4)])),events,unregisteredSpec:!pack&&spec?spec.events:null,
   sourceHints:src.split('\n').filter(l=>/\b(?:ctx(?:\?\.|\.)say|dialogue(?:\?\.|\.)say)\s*\(/.test(l)).slice(0,30).map(l=>l.trim().slice(0,300)),
   coverage:pack?'registered-pack':legacy.length?'legacy-specific':'shared-lines-or-hook-review'};
 });
 const stamp=digest(JSON.stringify({roster,master,gamePlans,packHashes:gamePlans.filter(g=>g.registeredPack).map(g=>digest(readFileSync(join(root,packPath(g.id)))))}));
 return {schemaVersion:1,...identityData,stamp,existingCharacters:roster.characters.map(c=>({id:c.id,name:c.name,traits:c.traits})),
  rules:master.authoring.rules,commonKeys:LINE_KEYS,commonMinLines:2,games:gamePlans,
  instructions:['Write original short Korean lines in the named character voice; do not copy existing dialogue.',
   'Unknown identity: create a new original character only if user intends that; do not invent canon or relationships.',
   'Keep existing character IDs, profiles, AI and all game logic unchanged.',
   'Author every registered event and known legacy key. Do not create unregistered event packs or invent game triggers.',
   'No forced dialogue for pure solo or human/remote seats. Art is optional; shared avatar fallback remains.',
   'Relationships default to empty; only add explicitly approved existing character targets.',
   'For events without a spec, use the referenced source and existing examples to verify the meaning.'],
  outputContract:{schemaVersion:1,stamp,character:{...identityData,status:'active',color:'#rrggbb',initial:'1–2 characters',traits:{skill:5,aggression:5,risk:5,patience:5,bluff:5,targetMode:'none'},relations:[],tags:[],bio:'...',lines:Object.fromEntries(LINE_KEYS.map(k=>[k,['...','...']])),gameTweaks:{},withLines:{}},
   profile:{archetype:'...',voice:'...',play:'...',emotion:'...',address:'...',contrast:'...',targetAddress:{},avoid:['...','...','...'],motifs:['...','...']},
   gameLines:'object keyed by game id, then event id -> original line array, for every registered event',
   legacyLines:'object keyed by game id, then each requested legacy key -> original line array'}};
}
function lineCheck(a,min,label){
 requireOK(Array.isArray(a)&&a.length>=min&&a.length<=8,label+': expected '+min+'–8 lines');
 const f=a.map(s=>{requireOK(typeof s==='string'&&s.trim()&&s.length<=80&&!/[\r\n]/.test(s)&&s.trim()!=='...',label+': invalid text');return s.normalize('NFC').replace(/[\s\p{P}\p{S}]/gu,'').toLowerCase()});
 requireOK(new Set(f).size===f.length,label+': duplicate lines');
}
function exactKeys(obj,keys,label){
 requireOK(object(obj)&&JSON.stringify(Object.keys(obj).sort())===JSON.stringify([...keys].sort()),label+': missing or unexpected keys');
}
function prepare(bundle,state){
 requireOK(bundle?.schemaVersion===1&&object(bundle.character)&&object(bundle.profile),'invalid bundle');
 const c=structuredClone(bundle.character),p=structuredClone(bundle.profile);
 const order=plan(c.name,c.id,state);
 requireOK(bundle.stamp===order.stamp,'stale authoring order; regenerate from current roster and packs');
 requireOK(c.status==='active','new character must be active');
 const errors=validateCharacter(c);requireOK(!errors.length,errors.join('\n'));
 requireOK(c.name===order.name&&c.id===order.id,'identity mismatch');
 requireOK(c.relations?.length===0&&Object.keys(c.withLines||{}).length===0,'relationships require separate explicit approval');
 requireOK(!Object.keys(c.gameTweaks||{}).length,'use legacyLines, not arbitrary gameTweaks');
 requireOK(!c.traits.random,'random AI requires explicit separate approval');
 requireOK(typeof c.bio==='string'&&c.bio.trim()&&Array.isArray(c.tags)&&c.tags.every(t=>typeof t==='string'),'bio/tags required');
 exactKeys(c.lines,LINE_KEYS,'common dialogue');
 for(const k of LINE_KEYS)lineCheck(c.lines[k],2,'common/'+k);
 for(const k of ['archetype','voice','play','emotion','address','contrast'])requireOK(typeof p[k]==='string'&&p[k].trim(), 'profile/'+k);
 for(const [k,n] of [['avoid',3],['motifs',2]])requireOK(Array.isArray(p[k])&&p[k].length>=n&&p[k].every(s=>typeof s==='string'&&s.trim()),'profile/'+k);
 requireOK(object(p.targetAddress)&&!Object.keys(p.targetAddress).length,'target addresses require approved relationships');
 p.reference={characterId:c.id,examples:rosterPath+'#characters/'+c.id+'/lines',relationships:rosterPath+'#characters/'+c.id+'/relations'};
 const packed=order.games.filter(g=>g.registeredPack),legacy=order.games.filter(g=>g.legacyKeys.length);
 exactKeys(bundle.gameLines,packed.map(g=>g.id),'gameLines');
 exactKeys(bundle.legacyLines,legacy.map(g=>g.id),'legacyLines');
 c.gameTweaks={};
 for(const g of legacy){
  const lines=bundle.legacyLines[g.id];exactKeys(lines,g.legacyKeys,g.id+'/legacy');
  for(const k of g.legacyKeys)lineCheck(lines[k],2,g.id+'/'+k);
  c.gameTweaks[g.id]={lines};
 }
 const roster=structuredClone(state.roster),master=structuredClone(state.master);
 roster.characters.push(c);roster.dataVersion=Number(roster.dataVersion)+1;
 master.profiles[c.id]=p;master.source.dataVersion=roster.dataVersion;
 const files=new Map([[rosterPath,roster],[profilePath,master]]);
 for(const g of packed){
  const pack=read(packPath(g.id)),lines=bundle.gameLines[g.id];
  exactKeys(lines,Object.keys(g.events),g.id+'/events');
  for(const [k,e] of Object.entries(g.events)){
   lineCheck(lines[k],e.minLines,g.id+'/'+k);
   pack.events[k].lines||={};requireOK(!own(pack.events[k].lines,c.id),'existing dialogue would be overwritten');
   pack.events[k].lines[c.id]=lines[k];
  }
  const errors=validateDialoguePack(pack,g.id,roster.characters.map(c=>c.id));requireOK(!errors.length,errors.join('\n'));
  files.set(packPath(g.id),pack);
 }
 return {files,report:{id:c.id,name:c.name,characters:roster.characters.length,multiplayerCatalog:order.games.length,
  registeredPacks:packed.length,registeredEvents:packed.reduce((n,g)=>n+Object.keys(g.events).length,0),
  legacySpecific:legacy.length,hookReview:order.games.filter(g=>g.coverage==='shared-lines-or-hook-review').map(g=>g.id),
  art:'fallback until standing art is installed',changedFiles:[...files.keys()]}};
}
const [cmd,arg,id]=process.argv.slice(2);
try{
 const state=getState();
 if(cmd==='plan')console.log(JSON.stringify(plan(arg,id,state),null,2));
 else if(cmd==='check'||cmd==='apply'){
  requireOK(arg,'bundle JSON path required');const bundle=JSON.parse(readFileSync(resolve(arg),'utf8'));
  const {files,report}=prepare(bundle,state);
  if(cmd==='apply'){
   // All input is validated before any file is changed. Work on an isolated branch.
   const paths=[...files.keys(),'precache.json'],before=new Map(paths.map(p=>[p,readFileSync(join(root,p))]));
   try{
    for(const [path,value] of files)write(path,value);
    const result=spawnSync(process.execPath,[join(root,'tools/build.mjs')],{cwd:root,stdio:'inherit'});
    requireOK(result.status===0,'manifest build failed');
   }catch(e){for(const [path,bytes] of before)writeFileSync(join(root,path),bytes);throw e;}
  }
  console.log(JSON.stringify({mode:cmd,...report},null,2));
 }else{
  console.log('node tools/character-register.mjs plan "캐릭터 이름" [english-id]\nnode tools/character-register.mjs check bundle.json\nnode tools/character-register.mjs apply bundle.json');if(cmd)process.exitCode=1;
 }
}catch(e){console.error(e.message);process.exitCode=1;}
