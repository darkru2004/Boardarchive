# Normal-motion flight regression, real native mount under a transformed theme ancestor.
import os, sys, subprocess, time, shutil
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT=8198
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  chrome=os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
  br=p.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox'])
  for width,height in [(390,844),(412,892),(1280,800)]:
   page=br.new_page(viewport={'width':width,'height':height},reduced_motion='no-preference')
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(f'http://127.0.0.1:{PORT}/tests/')
   result=page.evaluate("""async()=>{
    const game=(await import('/games/exploding-kittens/exploding-kittens.js')).default,{makeFx}=await import('/sdk/src/fx.js'),{makeRng}=await import('/sdk/core/rng.js');
    localStorage.setItem('ba_fx','1');localStorage.setItem('ba_fxlv','3');localStorage.setItem('ba_fxspd','1');localStorage.setItem('ba_sfx','0');
    document.body.replaceChildren();document.body.style.margin='0';
    const shell=document.createElement('div');shell.style.cssText='transform:translate(0px,0px);contain:layout;max-width:100%;';document.body.append(shell);
    const root=document.createElement('main');shell.append(root);
    const players=[0,1].map(seat=>({seat,human:seat===0,name:'P'+seat,color:'#bbb',traits:{skill:5}}));
    const rng=makeRng(33),fx=makeFx({game:'exploding-kittens'});
    const state=game.newGame({players,rng});state.current=0;
    const i=state.deck.findIndex(id=>!id.startsWith('exploding_kitten'));state.deck.unshift(...state.deck.splice(i,1));
    const ctx={players,rng,theme:{},fx,resumeState:state,art:()=>[],avatar:()=>document.createElement('span'),say:()=>null,readMs:()=>100,delay:ms=>ms===650?5000:ms,finish:()=>{}};
    const instance=game.mount(root,ctx),q=s=>root.querySelector(s),portal=document.querySelector('.ek-flight-portal');
    if(!portal||portal.parentNode!==document.body||!fx.on)throw Error('portal or normal motion missing');
    const selectors=['.g-exploding-kittens','.ek-opps','.ek-table','.ek-handbox'];
    const dims=()=>selectors.map(sel=>{const r=q(sel).getBoundingClientRect();return [r.x,r.y,r.width,r.height]});
    const hand=q('.ek-hand'),card=q('.ek-hc'),before=state.moves;
    const r=card.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    const pointer=(target,type,x,y,pointerType='touch')=>target.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,button:0,isPrimary:true,pointerId:11,pointerType,clientX:x,clientY:y}));
    const click=()=>card.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:1}));
    pointer(card,'pointerdown',x,y);pointer(window,'pointermove',x-65,y+2);
    if(document.querySelector('.ba-drag-ghost,.ba-drag-source'))throw Error('touch swipe created drag ghost');
    pointer(window,'pointerup',x-65,y+2);click();
    if(card.getAttribute('aria-pressed')!=='false'||!q('.ek-ov').hidden||state.moves!==before)throw Error('swipe selected or used card');
    pointer(card,'pointerdown',x,y,'mouse');pointer(window,'pointermove',x-65,y+2,'mouse');
    if(hand.scrollWidth>hand.clientWidth&&hand.scrollLeft<=0)throw Error('mouse hand did not scroll');
    pointer(window,'pointerup',x-65,y+2,'mouse');click();
    if(document.querySelector('.ba-drag-ghost,.ba-drag-source')||card.getAttribute('aria-pressed')!=='false'||state.moves!==before)throw Error('mouse swipe generated card action');
    pointer(card,'pointerdown',x,y);pointer(window,'pointerup',x,y);click();
    if(card.getAttribute('aria-pressed')!=='true'||q('.ek-ov').hidden)throw Error('ordinary tap broken');
    q('.ek-ov [data-a=close]').click();q('.ek-handbox [data-a=clear]').click();
    hand.scrollLeft=0;
    q('.ek-deck').click();
    // Logical state is already committed. Compare each frame to the settled
    // geometry at the beginning of the flight, not the old hand count.
    const baseline=dims(),frame=()=>new Promise(r=>requestAnimationFrame(r));
    let frames=0,maxDelta=0,ghosts=0;
    for(let j=0;j<38;j++){await frame();const now=dims();
      const nodes=[...portal.querySelectorAll('.fx-ghost')];
      if(nodes.length){frames++;maxDelta=Math.max(maxDelta,...now.flatMap((a,i)=>a.map((x,k)=>Math.abs(x-baseline[i][k]))));}
      for(const node of nodes){ghosts++;if(!node.classList.contains('ek-card')||node.tagName==='BUTTON'||node.querySelector('button,.ek-opp,.ek-handbox,.fx-mat'))throw Error('non-card ghost');
       const css=getComputedStyle(node);if(css.position!=='fixed'||css.pointerEvents!=='none')throw Error('not isolated');
       const w=parseFloat(css.width),h=parseFloat(css.height);if(w<28||w>126.1||Math.abs(h/w-1.5)>.02)throw Error('bad ghost size');}
    }
    if(!frames||!ghosts||maxDelta>1.5)throw Error(JSON.stringify({frames,ghosts,maxDelta}));
    if(root.querySelector('.g-exploding-kittens>.fx-layer')&&getComputedStyle(root.querySelector('.g-exploding-kittens>.fx-layer')).position!=='fixed')throw Error('inline FX layer');
    instance.destroy();fx.dispose();if(document.querySelector('.ek-flight-portal'))throw Error('portal leaked');
    return {frames,ghosts,maxDelta};
   }""")
   assert not errors,errors
   print('EK FLIGHT',width,height,result,flush=True);page.close()
  br.close()
finally:
 srv.terminate();srv.wait(timeout=5)
