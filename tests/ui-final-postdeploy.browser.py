"""Archive mobile audit: real host, max player count, measured browser geometry.
No game rule modifications. Reports REVIEW for overflow rather than hiding it."""
import argparse, json, os, re, sys, traceback
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
GROUPS=[["project-l","the-game","patchwork"],["flash-point","ticket-to-ride","point-salad","flip7"],["thirteen-clues","embalming-girl","mint-delivery","draftosaurus"],["nothanks","kingdomino","splendor","regicide-inferno","sprawlopolis","friday"],["agentdecker","maquis","exploding-kittens","uno","sushigo","skyjo"],["lama","six-nimmt","sealed","onirim","qwixx","orchard"],["grove","forage","bohnanza","azul","ohanami","qwirkle"],["labyrinth","las-vegas","suzume-jong","yahtzee","7-wonders-duel","duel-middle-earth"],["cascadia","cant-stop"]]
MARKERS={
 "draftosaurus":".d-board","las-vegas":".lv-casino","suzume-jong":".sj-ownhand","yahtzee":".yz-sheet","7-wonders-duel":".g-duel .duel-card","duel-middle-earth":".g-duel .duel-card","cascadia":".ca-market-tile","cant-stop":".g-cant-stop .cs-board",
 "flip7":".f7-seat","uno":".g-uno .un-hand","splendor":".g-splendor .sp-board",
 "kingdomino":".kd-game:not([hidden]) .kd-board","qwixx":".qx-own","nothanks":".nt2-table",
 "skyjo":".sk-me .sk-grid","lama":".lm-table","six-nimmt":".sn-board",
 "point-salad":".ps-market","sushigo":".sg-me","exploding-kittens":".ek-table",
 "regicide-inferno":".ri-hand","friday":".fr-main","onirim":".on-board","agentdecker":".ad-line",
 "the-game":".tg-piles","project-l":".g-project-l .pl-marketpanel","patchwork":".pw-me .pw-board",
 "azul":".az-me .az-board","orchard":".harvest-ui .board svg","grove":".harvest-ui .board svg",
 "forage":".harvest-ui .board svg","sprawlopolis":".sr-board","qwirkle":".qw-board",
 "flash-point":".fp-board","maquis":".mq-hot","mint-delivery":"#board svg",
 "ticket-to-ride":".layout:not([hidden]) .board .bm-main","bohnanza":"#mine .panel[data-seat='0']",
 "thirteen-clues":".tc-book","embalming-girl":".eg-handpanel","sealed":".sl-play-root .sl-cards","ohanami":".oh-gardens","labyrinth":".g-labyrinth .lb-board",
}
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass

def click_if(page, selector, timeout=1500):
    el=page.locator(selector).first
    try:
        el.wait_for(state="visible",timeout=timeout)
    except Exception:
        return False
    el.click(timeout=6000)
    return True

def open_game(page,gid,entry,base):
    page.goto(base+"?fast=1",wait_until="domcontentloaded")
    page.evaluate("() => {let seed=7361;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}")
    page.locator(f"#allGrid .gcard[data-id='{gid}']").wait_for(state="visible",timeout=15000)
    if gid=="project-l":
        # Synthetic contract fixture in isolated CI storage, not original private data.
        page.evaluate("""async () => {
          const {contractData}=await import('/games/project-l.js');
          const {textKey}=await import('/core/assets.js');
          const d=contractData(),strings={pieces:JSON.stringify(d.pieces)};
          for(const p of d.puzzles)strings['puzzle.'+p.id]=JSON.stringify(p);
          await window.__ba.storage.put('settings',textKey('project-l'),{strings});
        }""")
    page.locator(f"#allGrid .gcard[data-id='{gid}']").click(timeout=15000)
    n=entry["players"]["max"]
    if n>1:
        el=page.locator(f"#setup button[data-n='{n}']")
        el.wait_for(state="visible",timeout=8000)
        el.click()
    setup_seats=page.locator("#setup .seat").count()
    if n>1 and setup_seats!=n:
        raise AssertionError(f"requested {n}, setup seats {setup_seats}")
    page.locator("#btnStart").click(timeout=10000)
    page.locator("body.playing").wait_for(timeout=15000)
    if gid=="flip7": page.locator(".g-flip7 [data-mode=base]").click(timeout=12000)
    elif gid=="draftosaurus": page.locator(".d-setup button").first.click(timeout=12000)
    elif gid=="las-vegas": page.locator(".lv-setup button:not(:disabled)").first.click(timeout=12000)
    elif gid=="suzume-jong": page.get_by_role("button",name="빠른 대전 · 친 1바퀴").click(timeout=12000)
    elif gid=="cascadia": page.get_by_role("button",name="기본 A",exact=True).click(timeout=12000)
    elif gid=="cant-stop": page.get_by_role("button",name="게임 시작",exact=True).click(timeout=12000)
    elif gid=="kingdomino": page.locator(".kd-start").click(timeout=12000)
    elif gid=="qwixx": page.locator(".qx-mode-grid button").first.click(timeout=12000)
    elif gid=="onirim": page.locator("[data-start]").click(timeout=12000)
    elif gid=="friday": click_if(page,".fr-ov:not([hidden]) [data-lv='1']",8000)
    elif gid=="the-game": page.locator(".tg-setup [data-mode=base]").click(timeout=12000)
    elif gid=="azul": page.locator(".az-setup [data-mode=classic]").click(timeout=12000)
    elif gid=="project-l":
        click_if(page,".pl-solo-choice button",1000)
        page.locator(".g-project-l .pl-marketpanel").wait_for(state="attached",timeout=15000)
        click_if(page,"#plMarketTab",3000)
        page.locator(".g-project-l #market [data-market]").first.wait_for(state="attached",timeout=20000)
    elif gid=="sprawlopolis": click_if(page,"[data-a=begin]",6000)
    elif gid=="flash-point": page.get_by_role("button",name="출동 시작",exact=True).click(timeout=12000)
    elif gid=="maquis": page.locator("[data-do=start]").click(timeout=12000)
    elif gid=="mint-delivery":
        frame=page.frame_locator('iframe[title="민트 딜리버리"]')
        frame.locator("#mode").select_option("normal")
        frame.locator("#menu button[onclick='start()']").click(timeout=15000)
        # Initial orders are an intentional modal/phase, not the normal table.
        frame.locator("#setupBox button[onclick='confirmSetup()']").click(timeout=8000)
        frame.locator(MARKERS[gid]).wait_for(timeout=15000)
    elif gid=="ticket-to-ride":
        page.locator("#start").click(timeout=12000)
        click_if(page,"#keep",15000)
    elif gid=="thirteen-clues":
        page.locator("[data-setup]").first.wait_for(timeout=12000)
        ids=page.locator("[data-setup]").evaluate_all("els=>els.map(e=>Number(e.dataset.setup))")
        for k in range(3):
            x=next(x for x in ids if x//10==k)
            page.locator(f"[data-setup='{x}']").click()
        page.locator("[data-act=setup]").click()
    elif gid=="sealed":
        page.locator(".sl-shelf [data-start]").first.click(timeout=15000)
    if gid!="mint-delivery":
        page.locator(MARKERS[gid]).first.wait_for(state="visible",timeout=20000)
    page.wait_for_timeout(400)
    page.evaluate("window.scrollTo(0,0)")
    return n

METRIC=r"""() => {
 const d=document.documentElement,b=document.body,v=window.visualViewport;
 const w=d.clientWidth,h=d.clientHeight;
 const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom,right:r.right}};
 const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
 const menu=document.querySelector('.archive-play-menu');
 const scopes=[document];
 for(const el of document.querySelectorAll('*'))if(el.shadowRoot)scopes.push(el.shadowRoot);
 const bad=[],local=[],titles=[],speech=[];
 for(const scope of scopes){
   for(const e of scope.querySelectorAll('button,input,select,summary,[role=button]')){
     if(!visible(e)||e.closest('[hidden]'))continue;
     const r=rect(e);
     const label=(e.getAttribute('aria-label')||e.textContent||e.tagName).trim().slice(0,50);
     // Horizontal clipping outside a local scroll container is a defect candidate.
     const clipped=r.x< -2||r.right>w+2;
     if(clipped){
       let p=e.parentElement,inside=false;while(p){const s=getComputedStyle(p);if(/auto|scroll/.test(s.overflowX)){inside=true;break}p=p.parentElement;}
       if(!inside&&bad.length<15)bad.push({label,x:Math.round(r.x),right:Math.round(r.right)});
     }
   }
   for(const e of scope.querySelectorAll('[data-ui-role="bubble-speech"],.eg-bubble-slot,.f7-floating-speech')){
     if(!visible(e))continue;
     const cs=getComputedStyle(e),r=rect(e);
     speech.push({class:e.className,position:cs.position,height:Math.round(r.h),parentPosition:getComputedStyle(e.parentElement).position,text:e.textContent.slice(0,70)});
   }
   for(const e of scope.querySelectorAll('.gamebar>.brand,.nt2-kicker,.sk-title,.lm-brand,.ps-top>b:first-child,.sg-brand,.az-brand,.tc-title,.fp-brand,.mq-logo,header>h1')){
     if(visible(e))titles.push(e.textContent.trim().slice(0,70));
   }
   for(const e of scope.querySelectorAll('*')){
     if(local.length>=25)break;
     if(!visible(e))continue;
     const s=getComputedStyle(e);
     if((/auto|scroll/.test(s.overflowY)&&e.scrollHeight>e.clientHeight+4)||(/auto|scroll/.test(s.overflowX)&&e.scrollWidth>e.clientWidth+4)){
       local.push({class:String(e.className).slice(0,80),x:e.scrollWidth-e.clientWidth,y:e.scrollHeight-e.clientHeight});
     }
   }
 }
 return {width:w,height:h,visualWidth:v?.width,visualHeight:v?.height,docWidth:Math.max(d.scrollWidth,b.scrollWidth),docHeight:Math.max(d.scrollHeight,b.scrollHeight),scrollX:Math.max(d.scrollWidth,b.scrollWidth)-w,scrollY:Math.max(d.scrollHeight,b.scrollHeight)-h,menu:!!menu&&visible(menu),gamebar:[...document.querySelectorAll('.gamebar')].some(visible),bad,titles,speech,local};
}"""

def fullscreen(page):
    trigger=page.locator(".archive-play-menu .gm")
    if not trigger.is_visible(): return {"status":"NOT_VISIBLE"}
    # Forced game actions (e.g. Nope reaction) are genuine modal states, not menu defects.
    for _ in range(4):
        modal=page.locator(".ek-ov:not([hidden])")
        if not modal.count() or not modal.first.is_visible(): break
        options=modal.locator('button[data-m=pass],button[data-m=peekDone],button[data-m=insert],button[data-give]')
        if not options.count(): return {"status":"BLOCKED_MODAL"}
        options.first.click(timeout=5000)
        page.wait_for_timeout(250)
    try:
        trigger.click(timeout=4000)
    except Exception:
        return {"status":"BLOCKED_OR_OBSCURED"}
    button=page.locator(".archive-play-menu .gp button").filter(has_text=re.compile("전체화면")).first
    if not button.count(): return {"status":"MISSING"}
    if not button.is_enabled():
        trigger.click()
        return {"status":"UNSUPPORTED"}
    button.click()
    try:
        page.wait_for_function("!!document.fullscreenElement",timeout=3500)
    except Exception:
        return {"status":"ENTER_FAILED"}
    target=page.evaluate("document.fullscreenElement===document.documentElement")
    trigger.click()
    exit_btn=page.locator(".archive-play-menu .gp button").filter(has_text="전체화면 종료").first
    exit_btn.click()
    page.wait_for_function("!document.fullscreenElement",timeout=3500)
    return {"status":"PASS" if target else "WRONG_TARGET"}

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--shard",type=int,choices=range(len(GROUPS)),required=True)
    ap.add_argument("--viewport",required=True)
    ap.add_argument("--out",required=True)
    args=ap.parse_args()
    width,height=map(int,args.viewport.split("x"))
    portrait=height>width
    out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
    registry={g["id"]:g for g in json.loads((ROOT/"games/index.json").read_text(encoding="utf8"))["games"] if not g.get("retired")}
    planned=[g for group in GROUPS for g in group]
    assert len(set(planned))==len(planned) and set(planned)<=set(registry), "P0 registry changed"
    srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT)))
    Thread(target=srv.serve_forever,daemon=True).start()
    base=f"http://127.0.0.1:{srv.server_port}/"
    results=[]
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True,args=["--no-sandbox"])
            for gid in GROUPS[args.shard]:
                context=browser.new_context(viewport={"width":width,"height":height},has_touch=portrait,is_mobile=portrait,device_scale_factor=1)
                context.route(re.compile(r"https://fonts\.(googleapis|gstatic)\.com/.*"),lambda r:r.fulfill(status=200,body="",content_type="text/css"))
                page=context.new_page()
                errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
                row={"game":gid,"viewport":args.viewport,"players":registry[gid]["players"]["max"],"status":"FAIL","issues":[]}
                if gid=="project-l":row["dataSource"]="synthetic contract fixture; original private asset not verified"
                try:
                    open_game(page,gid,registry[gid],base)
                    data=page.evaluate(METRIC)
                    row["geometry"]=data
                    row["initialGeometry"]=page.evaluate("""() => [...document.querySelectorAll('.pw-me .pw-board,.fp-board,.g-ticket-to-ride .board,.ps-market .ps-card,.f7-mine .f7-card,.tc-own-evidence .tc-card,.eg-hand .eg-card,.d-board,.d-hand')].filter(e=>e.getClientRects().length).map(e=>({selector:e.className?.baseVal??e.className,width:Math.round(e.getBoundingClientRect().width),height:Math.round(e.getBoundingClientRect().height)}))""")
                    if gid=="mint-delivery":
                        f=page.frame_locator('iframe[title="민트 딜리버리"]')
                        row["iframe"]=f.locator("html").evaluate("(e)=>({width:e.clientWidth,height:e.clientHeight,scrollX:e.scrollWidth-e.clientWidth,scrollY:e.scrollHeight-e.clientHeight})")
                    if portrait:
                        if gid in ("flash-point","ticket-to-ride","thirteen-clues","embalming-girl","mint-delivery","patchwork"):
                            selector={"flash-point":".fp-crew-details","ticket-to-ride":".ttr-ticket-disclosure","thirteen-clues":".tc-history","embalming-girl":".eg-history-disclosure","mint-delivery":"main>.mint-detail","patchwork":".pw-log-toggle"}[gid]
                            scope=page.frame_locator('iframe[title="민트 딜리버리"]') if gid=="mint-delivery" else page
                            details=scope.locator(selector).first
                            try:
                                details.wait_for(state="visible",timeout=4000)
                                if gid=="patchwork":
                                    details.click(timeout=4000)
                                    dialog=page.get_by_role("dialog",name="게임 기록 및 규칙")
                                    assert dialog.is_visible()
                                    dialog.get_by_role("button",name="닫기",exact=True).click()
                                else:
                                    summary=details.locator("summary").first
                                    if details.get_attribute("open") is None:summary.click(timeout=4000)
                                    assert details.get_attribute("open") is not None
                                    summary.click(timeout=4000)
                                    assert details.get_attribute("open") is None
                                row["disclosure"]="PASS"
                            except Exception as e:
                                row["disclosure"]="REVIEW"
                                row["issues"].append("disclosure: "+str(e)[:160])
                            page.evaluate("window.scrollTo(0,0)")
                        if not data["menu"]:row["issues"].append("menu missing")
                        if data["gamebar"]:row["issues"].append("gamebar visible")
                        if data["scrollX"]>3 or data["bad"]:row["issues"].append("horizontal overflow")
                        if data["scrollY"]>3:row["issues"].append("document vertical overflow")
                        if row.get("iframe",{}).get("scrollY",0)>3:row["issues"].append("iframe vertical overflow")
                        if data["titles"]:row["issues"].append("visible title candidate")
                        if gid=="project-l":
                            page.locator(".pl-workpanel").wait_for(state="hidden",timeout=5000)
                            page.locator("#plWorkTab").click()
                            page.locator(".pl-workpanel").wait_for(state="visible",timeout=5000)
                            page.locator(".pl-marketpanel").wait_for(state="hidden",timeout=5000)
                            page.wait_for_timeout(200)
                            work=page.evaluate(METRIC)
                            row["workGeometry"]=work
                            if work["scrollX"]>3 or work["bad"]:row["issues"].append("workbench horizontal overflow")
                            if work["scrollY"]>3:row["issues"].append("workbench vertical overflow")
                            page.screenshot(path=str(out/(gid+"-workbench.png")),timeout=8000)
                            page.locator("#plMarketTab").click()
                            page.locator(".pl-marketpanel").wait_for(state="visible",timeout=5000)
                            page.locator(".pl-workpanel").wait_for(state="hidden",timeout=5000)
                        if gid=="the-game":
                            # Geometry isolation: preserve the real request, exercise the chatter slot.
                            check=page.evaluate("""() => {
                              const seat=document.querySelector('.tg-bot'), bubble=seat.querySelector('.tg-speech');
                              const piles=document.querySelector('.tg-piles'), hand=document.querySelector('.tg-hand');
                              const bounds=()=>[seat,piles,hand].map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]});
                              const original=bubble.innerHTML;
                              bubble.innerHTML='<span class="tg-request">상승 A 남겨줘.</span>';
                              const before=bounds();
                              const chatter=document.createElement('span');chatter.className='tg-chatter';chatter.textContent='긴 대사 '.repeat(24);bubble.append(chatter);
                              const position=getComputedStyle(chatter).position,after=bounds(),request=bubble.querySelector('.tg-request').textContent;
                              bubble.innerHTML=original;
                              return {before,after,position,request};
                            }""")
                            row["speechGeometry"]=check
                            if check["before"]!=check["after"] or check["position"]!="absolute" or check["request"]!="상승 A 남겨줘.":row["issues"].append("transient speech changed layout or request")
                        row["fullscreen"]=fullscreen(page)
                        if row["fullscreen"]["status"]!="PASS":row["issues"].append("fullscreen "+row["fullscreen"]["status"])
                    if errors:row["issues"].append("page error")
                    row["status"]="FAIL" if errors else "REVIEW" if row["issues"] else "FIXTURE_PASS" if gid=="project-l" else "PASS"
                except Exception as e:
                    row["issues"].append(str(e)[:600])
                    row["exception"]=traceback.format_exc(limit=3)
                finally:
                    if row["status"]!="PASS":
                        try:
                            row["diagnostic"]=page.evaluate("""() => ({text:document.body.innerText.slice(0,1200),active:[...document.querySelectorAll('.g-project-l,.pl-marketpanel,#market,#draw,.fr-ov,.archive-play-menu')].map(e=>({class:String(e.className),id:e.id,display:getComputedStyle(e).display,visibility:getComputedStyle(e).visibility,rect:[e.getBoundingClientRect().width,e.getBoundingClientRect().height]}))})""")
                        except Exception: pass
                    row["pageErrors"]=errors
                    try:page.screenshot(path=str(out/(gid+".png")),timeout=8000)
                    except Exception as e:row["screenshotError"]=str(e)[:180]
                    results.append(row)
                    print(json.dumps(row,ensure_ascii=False),flush=True)
                    (out/"report.json").write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding="utf8")
                    context.close()
            browser.close()
    finally:srv.shutdown()
    summary=os.getenv("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary,"a",encoding="utf8") as f:
            f.write(f"## {args.viewport}, shard {args.shard}\n\n| Game | Players | Status | Page overflow X/Y | Issues |\n|---|---:|---|---|---|\n")
            for r in results:
                m=r.get("geometry",{})
                issue="; ".join(r["issues"]).replace("|","/").replace("\n"," ")[:240]
                f.write(f"| {r['game']} | {r['players']} | {r['status']} | {m.get('scrollX','?')}/{m.get('scrollY','?')} | {issue} |\n")
    # REVIEW is deliberately non-green. Device / visual inspection still required.
    return int(any(r["status"] not in ("PASS","FIXTURE_PASS") for r in results))
if __name__=="__main__":sys.exit(main())
