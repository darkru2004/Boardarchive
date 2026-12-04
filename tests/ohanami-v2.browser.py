# Direct Ohanami mount: actual shared renderer/hand/layout/number/FX modules.
import os, sys, subprocess, time
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT=8157
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    time.sleep(1)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),headless=True,args=['--no-sandbox'])
        for w,h,n in [(360,780,2),(390,844,4),(412,892,3),(432,936,4)]:
            page=browser.new_page(viewport={'width':w,'height':h})
            errors=[]
            page.on('pageerror',lambda e: errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{PORT}/tests/')
            result=page.evaluate("""async ({n})=>{
              document.body.replaceChildren();document.body.style.margin='0';
              for(const path of ['/src/card-kit.css','/src/card-hand.css']){const l=document.createElement('link');l.rel='stylesheet';l.href=path;document.head.append(l);await new Promise((r,j)=>{l.onload=r;l.onerror=j});}
              const game=await import('/games/ohanami.js'),{makeFx}=await import('/src/fx.js'),{makeRng}=await import('/core/rng.js'),{createNumberKit}=await import('/src/number-kit.js'),{createNumberMotion}=await import('/src/number-motion.js');
              const root=document.createElement('main');document.body.append(root);const calls=[];let end=null,checks=0;
              const check=(v,m)=>{if(!v)throw Error(m);checks++};
              const fx=makeFx({fast:true,game:'ohanami'}),numbers=createNumberKit({portraits:new Map()},'ohanami'),motion=createNumberMotion(numbers,{root,enabled:()=>false});
              const instance=game.mount(root,{players:Array.from({length:n},(_,i)=>({seat:i,human:i===0,name:'Player '+i,traits:{skill:5}})),rng:makeRng(),numbers,numberMotion:motion,fx:{scope(el){const scoped=fx.scope(el);return {on:true,rect:e=>scoped.rect(e),sfx:(...a)=>scoped.sfx(...a),play(name,o){calls.push({name,to:o?.to?.dataset?.cardId??null,els:o?.els?.map(e=>e.dataset.cardId)??[]});return scoped.play(name,o)}}}},finish:r=>{end=r}});
              const q=s=>root.querySelector(s),qa=s=>[...root.querySelectorAll(s)],tick=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
              await tick();
              check(qa('.oh-opp').length===n-1,'opponents always summarized');
              check(!q('[data-view]'),'no separate opponent view');
              check(qa('.oh-column').length===3,'own gardens');
              const click=async el=>{check(!!el&&!el.disabled,'valid control');el.click();await tick();};
              for(let turn=0;turn<15;turn++){
                const cards=qa('.oh-hand button.ba-card-hand-item');
                check(cards.length===10-(turn%5)*2,'hand count');
                check(q('.oh-hand .ba-card-hand').scrollWidth<=q('.oh-hand .ba-card-hand').clientWidth+2,'hand width');
                check(q('.oh-hand .ba-card-hand').scrollHeight<=q('.oh-hand .ba-card-hand').clientHeight+2,'hand height');
                const before=q('.ohanami-v2').getBoundingClientRect();
                check(before.bottom<=innerHeight+2,'root fits viewport');
                check(q('.oh-actions').getBoundingClientRect().bottom<=innerHeight+2,'actions visible');
                const selected=cards.slice(0,2).map(x=>x.dataset.handId);
                await click(cards[0]);check(cards[0].getAttribute('aria-pressed')==='true','aria selection');check(cards[0].classList.contains('ba-card-hand-selected')&&cards[0].dataset.ohOrder==='✓1','visual selected');
                await click(cards[1]);check(qa('.ba-card-hand-selected').length===2,'two selections');
                await click(q('[data-pick]'));
                const start=calls.length;
                for(let k=0;k<2;k++){const dest=q('.oh-dest:not([disabled]):not([hidden])');await click(dest??q('[data-discard]'));}
                const emitted=calls.slice(start).filter(c=>c.name==='play');
                check(emitted.every(c=>selected.includes(c.to)),'only newly placed cards animate');
                check(new Set(emitted.map(c=>c.to)).size===emitted.length,'no duplicate placement FX');
                await click(q('[data-confirm]'));
                if(turn%5===4){check(!!q('.oh-review'),'round settlement');await click(q('[data-next]'));}
              }
              check(end?.ranking?.length===n,'finished 15 turns');
              instance.destroy();motion.dispose();numbers.dispose();fx.dispose();check(!root.querySelector('.ohanami-v2'),'destroy');
              return {checks,fx:calls.reduce((a,c)=>(a[c.name]=(a[c.name]??0)+1,a),{})};
            }""",{'n':n})
            assert not errors,errors
            print(w,h,n,result,flush=True)
            page.close()
        browser.close()
finally:
    srv.terminate();srv.wait(timeout=5)
