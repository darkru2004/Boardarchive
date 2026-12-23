import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePresentationPrefs,numberMode,setNumberMode,setThemeBgm,bgmScopes,assetInventory,loadPresentationPrefs,savePresentationPrefs} from '../sdk/core/presentation-options.js';
import {createNumberKit,themeFor} from '../sdk/src/number-kit.js';
test('defaults preserve automatic number and legacy BGM policy',()=>{const p=normalizePresentationPrefs(null);assert.equal(numberMode(p,'uno'),'auto');assert.deepEqual(bgmScopes(p,'uno','retro','bgm.main',['skyjo']),['uno','all']);assert.equal(themeFor('ticket-to-ride'),'vintage')});
test('game number exceptions do not overwrite inherited global policy',()=>{let p=setNumberMode({},'all','text');p=setNumberMode(p,'uno','auto');assert.equal(numberMode(p,'uno'),'auto');assert.equal(numberMode(p,'skyjo'),'text');p=setNumberMode(p,'uno','inherit');assert.equal(numberMode(p,'uno'),'text')});
test('theme BGM only main, known game, protected SEALED, no duplicates',()=>{const p=setThemeBgm({},'mystery','the-game');assert.deepEqual(bgmScopes(p,'thirteen-clues','mystery','bgm.main',['the-game']),['thirteen-clues','the-game','all']);assert.deepEqual(bgmScopes(p,'sealed','mystery','bgm.main',['the-game']),['sealed','all']);assert.deepEqual(bgmScopes(p,'thirteen-clues','mystery','bgm.win',['the-game']),['thirteen-clues','all']);assert.deepEqual(bgmScopes(p,'the-game','mystery','bgm.main',['the-game']),['the-game','all']);assert.deepEqual(bgmScopes(p,'thirteen-clues','mystery','bgm.main',[]),['thirteen-clues','all']);assert.deepEqual(bgmScopes(setThemeBgm(p,'mystery','sealed'),'thirteen-clues','mystery','bgm.main',['sealed']),['thirteen-clues','all'])});
test('asset inventory counts known installed groups only',()=>{const g=[{id:'uno',art:{groups:[{id:'cards',max:3},{id:'back',max:1}]}}];const m=new Map([['game:uno','x'],['art:uno:cards:01','x'],['art:uno:cards:02','x'],['art:uno:cards:99','x'],['art:uno:other:01','x'],['art:uno:back:01',null]]);assert.deepEqual(assetInventory(g,m),[{id:'uno',cover:true,coverSource:'title',groups:2,filled:1,complete:0,partial:1,slots:4,images:2}])});
test('text-only numbers never decode atlas and remain usable',async()=>{let decodes=0;const app={presentationPrefs:setNumberMode({},'all','text'),portraits:new Map([['number:retro:atlas','data:image/png;base64,AAAA']])};class Img{constructor(){decodes++}}const kit=createNumberKit(app,'uno',{ImageClass:Img,document:{}});assert.equal(await kit.ready(),false);assert.equal(decodes,0);assert.equal(kit.theme,'retro');kit.dispose()});
test('save new options without changing legacy storage keys',async()=>{const data=new Map([['uiKitPrefs',{default:'off'}],['fontPrefs',{uno:{body:'x'}}]]),app={storage:{get:async(_,k)=>data.get(k),put:async(_,k,v)=>data.set(k,v)}};await loadPresentationPrefs(app);await savePresentationPrefs(app,setNumberMode(app.presentationPrefs,'all','text'));assert.deepEqual(data.get('uiKitPrefs'),{default:'off'});assert.deepEqual(data.get('fontPrefs'),{uno:{body:'x'}});assert.equal(numberMode(await loadPresentationPrefs(app),'uno'),'text')});

import {DICE_SPEEDS,diceSpeedFor,normalizeDiceSpeed} from '../sdk/core/presentation-options.js';
import {makeNetHost,makeNetGuest,memoryLinkPair} from '../sdk/core/netplay.js';
import {guestCtx,guestPlayers} from '../platform/src/netguest.js';
test('dice speed persists, other preferences preserved, invalid values safe',async()=>{
 const data=new Map(),app={storage:{get:async(_,k)=>data.get(k),put:async(_,k,v)=>data.set(k,v)}};
 for(const speed of DICE_SPEEDS){await savePresentationPrefs(app,{numberDefault:'text',bgmThemes:{classic:'uno'},diceSpeed:speed});const p=await loadPresentationPrefs(app);assert.equal(p.diceSpeed,speed);assert.equal(diceSpeedFor(p),speed);assert.equal(setNumberMode(p,'uno','auto').diceSpeed,speed);assert.equal(setThemeBgm(p,'classic','skyjo').diceSpeed,speed)}
 for(const v of [null,undefined,'2',0,3,NaN,Infinity,{},-1])assert.equal(normalizeDiceSpeed(v),1);
 assert.equal(diceSpeedFor({diceSpeed:2},{}),1);
});
test('host room speed overrides guest local speed, including reattach, without mutating preferences',()=>{
 const local={diceSpeed:.5},players=[{seat:0,name:'Host',remote:true},{seat:1,name:'Guest',remote:true}],entry={id:'yahtzee',version:'1.0.0',compatVersion:1};
 const token='1'.repeat(32);
 for(const speed of DICE_SPEEDS){
  const [a,b]=memoryLinkPair({async:false});let guest=makeNetGuest({link:b});
  const host=makeNetHost({guests:[{seat:1,link:a,resumeToken:token}],viewFor:state=>state,players,options:{diceSpeed:speed}});host.publish({value:1});
  const check=()=>{assert.equal(guest.start.options.diceSpeed,speed);assert.equal(diceSpeedFor(local,guest.start),speed);assert.equal(guestCtx({session:guest,entry,players:guestPlayers(guest.start)}).diceSpeed,speed)};
  check();a.close();const [c,d]=memoryLinkPair({async:false});guest=makeNetGuest({link:d});assert.equal(host.reattach(1,c,token),true);check();host.close();
 }
 assert.deepEqual(local,{diceSpeed:.5});
});

test('inventory distinguishes complete, partial and empty groups without counting duplicate slot numbers',()=>{const g=[{id:'a',art:{groups:[{id:'cover',max:1},{id:'card',max:3},{id:'empty',max:2}]}}];const m=new Map([['art:a:cover:01',Symbol('cold')],['art:a:card:01','x'],['art:a:card:1','x'],['art:a:card:03','x'],['art:a:card:99','x']]);assert.deepEqual(assetInventory(g,m),[{id:'a',cover:true,coverSource:'slot',groups:3,filled:2,complete:1,partial:1,slots:6,images:3}])});
