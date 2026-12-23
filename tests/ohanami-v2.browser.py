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
              for(const path of ['/sdk/src/card-kit.css','/sdk/src/card-hand.css']){const l=document.createElement('link');l.rel='stylesheet';l.href=path;document.head.append(l);await new Promise((r,j)=>{l.onload=r;l.onerror=j});}
              const game=await import('/games/ohanami/ohanami.js'),{makeFx}=await import('/sdk/src/fx.js'),{makeRng}=await import('/sdk/core/rng.js'),{createNumberKit}=await import('/sdk/src/number-kit.js'),{createNumberMotion}=await import('/sdk/src/number-motion.js');
              const root=document.createElement('main');document.body.append(root);const calls=[];let end=null,checks=0;
              const check=(v,m)=>{if(!v)throw Error(m);checks++};
              const fx=makeFx({fast:true,game:'ohanami'}),numbers=createNumberKit({portraits:new Map()},'ohanami'),motion=createNumberMotion(numbers,{root,enabled:()=>false});
              const pixel=document.createElement('canvas');pixel.width=144;pixel.height=180;const paint=pixel.getContext('2d');paint.fillStyle='#34533c';paint.fillRect(20,20,104,140);const png=pixel.toDataURL('image/png'),digitCount=n===2?0:n===3?9:10;
              const instance=game.mount(root,{artAt:g=>g==='digit'?Array(digitCount).fill(png):g==='face'&&digitCount===10?Array(12).fill(png):[],players:Array.from({length:n},(_,i)=>({seat:i,human:i===0,name:'Player '+i,traits:{skill:5}})),rng:makeRng(),numbers,numberMotion:motion,fx:{scope(el){const scoped=fx.scope(el);return {on:true,rect:e=>scoped.rect(e),sfx:(...a)=>scoped.sfx(...a),play(name,o){calls.push({name,to:o?.to?.dataset?.cardId??null,els:o?.els?.map(e=>e.dataset.cardId)??[]});return scoped.play(name,o)}}}},finish:r=>{end=r}});
              const q=s=>root.querySelector(s),qa=s=>[...root.querySelectorAll(s)],tick=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
              await tick();
              check(qa('.oh-opp').length===n-1,'opponents always summarized');
              check(!q('[data-view]'),'no separate opponent view');
              check(qa('.oh-column').length===3,'own gardens');
              const retained=q('.oh-hand .ba-card-hand'),first=q('.oh-hand button.ba-card-hand-item');
              first.focus();
              q('[data-help]').click();await tick();
              check(q('.oh-hand .ba-card-hand')===retained&&q('.oh-hand button.ba-card-hand-item')===first,'help open retains hand nodes');
              q('[data-help]').click();await tick();
              check(q('.oh-hand .ba-card-hand')===retained&&q('.oh-hand button.ba-card-hand-item')===first,'help close retains hand nodes');
              check(document.activeElement===first,'focus restored across panel refresh');
              const fixed={};const dims=el=>{const r=el.getBoundingClientRect();return [r.width,r.height,r.top]};const near=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<=1.5);
              const click=async el=>{check(!!el&&!el.disabled,'valid control');el.click();await tick();};
              for(let turn=0;turn<15;turn++){
                const cards=qa('.oh-hand button.ba-card-hand-item');
                check(cards.length===10-(turn%5)*2,'hand count');
                for(const card of cards){const num=card.dataset.handId.slice(8),custom=card.querySelector('.oh-digit-number');check(digitCount===10?!!custom&&custom.getAttribute('aria-label')===num&&custom.querySelectorAll('img').length===num.length:!custom,'digit art and incomplete pack fallback');}
                if(digitCount===10){const sizes=[];for(const card of cards){const face=card.querySelector('.oh-fullface'),layer=face?.querySelector('.oh-number-layer');check(!!layer&&face.querySelectorAll('.ba-card-layer').length===2,'no duplicate emblem layer');check(getComputedStyle(layer).backgroundColor==='rgba(0, 0, 0, 0)','no extra plaque');for(const img of layer.querySelectorAll('img')){const r=img.getBoundingClientRect(),b=layer.getBoundingClientRect();sizes.push([r.width,r.height]);check(r.left>=b.left-1&&r.right<=b.right+1&&r.top>=b.top-1&&r.bottom<=b.bottom+1,'digit contained');}}check(sizes.every(d=>near(d,sizes[0])),'fixed digit size regardless of length');}
                const handSize=dims(cards[0]).slice(0,2),boardSize=dims(q('.oh-gardens')),handBox=dims(q('.oh-hand'));
                if(!fixed.hand){fixed.hand=handSize;fixed.board=boardSize;fixed.box=handBox;}
                check(near(handSize,fixed.hand),'hand frame size fixed across turns');
                check(near(boardSize,fixed.board),'garden panel fixed across turns');
                check(near(handBox,fixed.box),'hand panel fixed across turns');
                check(cards.every(e=>Math.abs(e.getBoundingClientRect().top-cards[0].getBoundingClientRect().top)<1),'single row');
                if(cards.length===10){check(cards[1].getBoundingClientRect().left-cards[0].getBoundingClientRect().left<handSize[0],'hand overlap');}
                for(const card of cards){const r=card.getBoundingClientRect(),hit=document.elementFromPoint(r.left+8,r.top+r.height*.5);check(hit?.closest('.ba-card-hand-item')===card,'all cards touchable');}
                check(q('.oh-hand .ba-card-hand').scrollWidth<=q('.oh-hand .ba-card-hand').clientWidth+2,'hand width');
                check(q('.oh-hand .ba-card-hand').scrollHeight<=q('.oh-hand .ba-card-hand').clientHeight+2,'hand height');
                const before=q('.ohanami-v2').getBoundingClientRect();
                check(before.bottom<=innerHeight+2,'root fits viewport');
                check(q('.oh-actions').getBoundingClientRect().bottom<=innerHeight+2,'actions visible');
                const selected=cards.slice(0,2).map(x=>x.dataset.handId);
                check(q('.oh-preview').hidden,'no preview before selection');
                if(turn===0){await click(q('[data-score-kind=sakura]'));check(!q('.oh-score-detail').hidden&&q('.oh-score-detail').textContent.includes('1장 추가 시 1장 · +1점'),'blossom scoring detail');await click(q('[data-score-close]'));check(q('.oh-score-detail').hidden,'score detail closes');}
                await click(cards[0]);check(cards[0].getAttribute('aria-pressed')==='true','aria selection');check(cards[0].classList.contains('ba-card-hand-selected')&&cards[0].dataset.ohOrder==='✓1','visual selected');
                check(!q('.oh-preview').hidden&&q('.oh-preview').textContent.includes(selected[0].slice(8)),'selected card score preview');
                check(near(dims(q('.oh-gardens')),boardSize),'preview does not resize garden');
                await click(cards[1]);check(qa('.ba-card-hand-selected').length===2,'two selections');
                check(q('.oh-preview-total')?.textContent.includes('예상 합계'),'two card total');
                check(near(dims(cards[0]).slice(0,2),fixed.hand),'selection preserves size');
                await click(q('[data-pick]'));
                check(q('.oh-preview').hidden&&!!q('.oh-score-inline'),'placement score uses inline status');
                check(qa('[data-score-kind]').every(b=>b.disabled)&&q('.oh-score-detail').hidden,'no count overlay during placement');
                for(const b of qa('.oh-dest:not([disabled]):not([hidden])')){const r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);check(hit?.closest('button')===b,'placement button unobstructed');}
                check(near(dims(q('.oh-gardens')),fixed.board),'placement controls do not resize garden');
                check(near(dims(q('.oh-hand .ba-card-hand-item')).slice(0,2),fixed.hand),'placement cards retain size');
                const start=calls.length;
                for(const card of qa('.oh-pile-slot')){const size=dims(card).slice(0,2);if(!fixed.gardenCard)fixed.gardenCard=size;check(near(size,fixed.gardenCard),'garden card size fixed');}
                for(let k=0;k<2;k++){const dest=q('.oh-dest:not([disabled]):not([hidden])');await click(turn===0&&k===0?q('[data-discard]'):dest??q('[data-discard]'));check(q('.oh-preview').hidden&&!!q('.oh-score-inline'),'no popup during placement or confirmation');if(turn===0&&k===0)check(q('.oh-hand-status').textContent.includes('합계 +'),'discard updates inline score');}
                const emitted=calls.slice(start).filter(c=>c.name==='play');
                check(emitted.every(c=>selected.includes(c.to)),'only newly placed cards animate');
                check(new Set(emitted.map(c=>c.to)).size===emitted.length,'no duplicate placement FX');
                await click(q('[data-confirm]'));check(!q('.oh-preview')||q('.oh-preview').hidden,'preview reset after confirmation');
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
