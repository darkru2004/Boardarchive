"""Real Chromium canvas + deterministic high-refresh timestamps."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=srv.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=['--no-sandbox'])
        page=b.new_page(viewport={'width':412,'height':915},device_scale_factor=3,has_touch=True,is_mobile=True)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{srv.server_port}/core/sounds.json')
        page.set_content('<div id="root" style="width:380px;height:700px;position:relative"><canvas style="width:360px;height:200px"></canvas><div id="target" style="width:60px;height:60px"></div></div>')
        report=page.evaluate("""async()=>{
          const {DiceCanvas}=await import('/src/dice.js');
          const {makeFx,fxPrefs}=await import('/src/fx.js');
          const assert=(x,msg)=>{if(!x)throw Error(msg)};
          const c=document.querySelector('canvas'),d=new DiceCanvas(c,{reducedMotion:false});
          const spec=Array.from({length:6},(_,id)=>({id,result:id+1,style:'pips'}));
          const raf=window.requestAnimationFrame,caf=window.cancelAnimationFrame;
          let sequence=0,queued=new Map();
          window.requestAnimationFrame=fn=>{queued.set(++sequence,fn);return sequence};
          window.cancelAnimationFrame=id=>queued.delete(id);
          const frame=t=>{const batch=[...queued.values()];queued.clear();for(const f of batch)f(t)};
          try{
            d.show(spec);d.resetMetrics();
            const result=d.roll(spec,{seed:123,duration:1});
            for(let i=0;i<160&&d.active;i++)frame(i*1000/120);
            const settled=await result;
            assert(settled.status==='settled','settled');assert(settled.results.map(x=>x.value).join(',')==='1,2,3,4,5,6','authoritative values');
            assert(d.metrics.frames>=50&&d.metrics.frames<=70,'draw count '+d.metrics.frames);
            const draws=d.metrics.frames;d.dispose();assert(queued.size===0,'dice released');
            fxPrefs.set('ba_fx',true);fxPrefs.setVal('ba_fxlv',3);
            const fx=makeFx().scope(document.querySelector('#root'));
            fx.burst(document.querySelector('#target'),{n:20});frame(100);
            const cv=document.querySelector('.fx-canvas');assert(cv&&cv.width*cv.height<=2002000,'FX pixel budget');
            const pixels=cv.width*cv.height;fx.dispose();assert(!document.querySelector('.fx-canvas'),'canvas removed');assert(queued.size===0,'no idle frame');
            return {diceDraws:draws,fxPixels:pixels};
          }finally{d.dispose();window.requestAnimationFrame=raf;window.cancelAnimationFrame=caf}
        }""")
        mixed=page.evaluate("""async()=>{
          const {createDicePresenter,flashSpecs,qwixxSpecs}=await import('/src/dice-presenter.js');
          const host=document.querySelector('#root'),slot=document.createElement('div');host.append(slot);
          const fallback=document.createElement('div');fallback.textContent='original face';slot.append(fallback);
          const assert=(v,m)=>{if(!v)throw Error(m)};
          async function run(p,specs,key,compact=false){
            await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('roll timed out')),6500);p.attach(fallback,specs,{key,animate:true,label:key,onSettled:()=>{clearTimeout(timer);resolve()}});const c=document.querySelector('.ba-dice-presenter canvas');assert(c?.dataset.dicePhysics==='v4','V4 not selected');assert(p.active,'not animating');if(compact){assert(getComputedStyle(fallback).display!=='none','compact fallback hidden');assert(c.getBoundingClientRect().height>=150,'compact rolling tray too small')}});
            assert(!p.active,'roll still active');
            const c=document.querySelector('.ba-dice-presenter canvas');
            if(!compact)assert(c?.dataset.dicePlanner&&c.dataset.dicePhysics==='v4','planner fell back');
            else assert(!c,'compact overlay retained');
          }
          const ctx={fast:false},fx={on:true,sfx(){}};
          const normal=createDicePresenter({ctx,fx,height:'180px'});
          try{await run(normal,qwixxSpecs([1,2,3,4,5,6]),'qwixx');await run(normal,flashSpecs([6,8]),'flash')}finally{normal.destroy()}
          assert(getComputedStyle(fallback).display!=='none','fallback not restored');
          const compact=createDicePresenter({ctx,fx,compact:true});
          try{await run(compact,[{id:'placement',type:'d6',labels:['숲','초원','좌','우','빈','T×'],result:'숲'}],'draft',true)}finally{compact.destroy()}
          assert(!document.querySelector('.ba-dice-presenter'),'presenter leaked');
          return 'Qwixx / Flash Point / Draftosaurus V4';
        }""")
        assert not errors,errors
        print('SDK rendering regression:',report,mixed)
        b.close()
finally:srv.shutdown()
