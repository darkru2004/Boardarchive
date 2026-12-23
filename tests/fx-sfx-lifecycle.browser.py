"""Real Chromium: audio decode, session ownership, settings, protected number slots."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=srv.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        page=b.new_page(viewport={'width':390,'height':844})
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{srv.server_port}/sdk/core/sounds.json')
        page.set_content('<main id="root"></main>')
        report=page.evaluate("""async()=>{
          const {makeFx,fxPrefs,audioBus,SoundHook}=await import('/sdk/src/fx.js');
          const {initSounds,loadScope,soundState,clearSoundCache}=await import('/sdk/src/sounds.js');
          const {createMemoryStorage}=await import('/sdk/core/storage.js');
          const {sndKey}=await import('/sdk/core/sounds.js');
          const assert=(v,msg)=>{if(!v)throw Error(msg)};
          const cat=await fetch('/sdk/core/sounds.json').then(r=>r.json());
          const storage=createMemoryStorage();
          const app={storage,soundCatalog:cat,allGames:[{id:'fixture',sound:{slots:[{id:'vo.test',group:'voice',kind:'voice',label:'test',line:['bad','decoded second']}]} }]};
          initSounds(app);
          const buf=new ArrayBuffer(44+16000*2*2),d=new DataView(buf);
          const str=(o,s)=>[...s].forEach((v,i)=>d.setUint8(o+i,v.charCodeAt(0)));
          str(0,'RIFF');d.setUint32(4,buf.byteLength-8,true);str(8,'WAVE');str(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,16000,true);d.setUint32(28,32000,true);d.setUint16(32,2,true);d.setUint16(34,16,true);str(36,'data');d.setUint32(40,buf.byteLength-44,true);
          const valid={name:'sample.wav',blob:new Blob([buf],{type:'audio/wav'})};
          await storage.put('settings',sndKey('all','ui.tap'),{files:[valid],gain:1});
          await storage.put('settings',sndKey('fixture','vo.test'),{files:[{name:'broken.wav',blob:new Blob(['broken'])},valid],gain:1});
          await loadScope(app,'all');await loadScope(app,'fixture');
          assert(soundState.bufs.get('all').get('ui.tap').bufs.length===1,'common decode');
          assert(soundState.bufs.get('fixture').get('vo.test').indices[0]===1,'variant index');
          fxPrefs.set('ba_fx',false);fxPrefs.set('ba_sfx',true);fxPrefs.set('ba_voice',true);
          await audioBus().AC.resume();
          const a=makeFx({game:'fixture'}),c=makeFx({game:'fixture'});
          a.sfx('tap');c.sfx('ui.tap');assert(soundState.active===2,'two real sources');
          a.dispose();assert(soundState.active===1,'session scoped stop');
          fxPrefs.set('ba_sfx',false);assert(soundState.active===0&&audioBus().master.gain.value===0,'off cancels and mutes');
          c.sfx('ui.tap');assert(soundState.active===0,'off blocks');
          fxPrefs.set('ba_sfx',true);c.sfx('tap');assert(soundState.active===1,'on resumes');
          let caption=null;
          const voiced=c.say('vo.test',{onLine:l=>caption=l});assert(caption==='decoded second','correct caption');
          assert(soundState.voice!==null,'voice playing');
          fxPrefs.set('ba_voice',false);assert(soundState.voice===null,'voice off stops immediately');
          assert((await voiced).line==='decoded second','voice promise settles');
          assert((await c.say('ui.tap')).played===false,'sfx not accepted as voice');
          const root=document.querySelector('#root');
          root.innerHTML='<span id="owned"><b data-number-mode="text">12</b><i>5</i></span><span id="legacy">점수 5</span>';
          await c.countTo(root.querySelector('#owned'),99);assert(root.querySelector('#owned').textContent==='125','managed number protected');
          await c.countTo(root.querySelector('#legacy'),9);assert(root.querySelector('#legacy').textContent==='점수 9','legacy count');
          c.dispose();assert(soundState.active===0,'all audio released');
          clearSoundCache();assert(soundState.playing.size===0,'cache reset');
          return {decoded:true,sourceOwnership:true,off:true,caption:true,numberProtection:true}
        }""")
        assert all(report.values()),report
        assert not errors,errors
        print('Real FX/SFX browser regression passed:',report)
        b.close()
finally:srv.shutdown()
