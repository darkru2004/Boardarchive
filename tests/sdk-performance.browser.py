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
        page.goto(f'http://127.0.0.1:{srv.server_port}/sdk/core/sounds.json')
        page.set_content('<div id="root" style="width:380px;height:700px;position:relative"><canvas style="width:360px;height:200px"></canvas><div id="target" style="width:60px;height:60px"></div></div>')
        report=page.evaluate("""async()=>{
          const {DiceCanvas}=await import('/sdk/src/dice.js');
          const {makeFx,fxPrefs}=await import('/sdk/src/fx.js');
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
        assert not errors,errors
        print('SDK rendering regression:',report)
        b.close()
finally:srv.shutdown()
