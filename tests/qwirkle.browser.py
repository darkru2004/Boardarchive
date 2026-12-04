"""Qwirkle SDK pilot browser smoke. Start python3 -m http.server 8000 first."""
import os
from playwright.sync_api import sync_playwright, expect

base = os.getenv("BOARDARCHIVE_TEST_URL", "http://localhost:8000").rstrip("/")
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for width, height in [(390,844),(1440,900)]:
        page = browser.new_page(viewport={"width":width,"height":height})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/qwirkle-test-host.html", lambda route: route.fulfill(
            content_type="text/html",
            body='<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="src/token-engine.css"><main id="host"></main>'))
        page.goto(base + "/qwirkle-test-host.html")
        ids = page.evaluate("""async () => {
            const {default:game}=await import('./games/qwirkle.js');
            const {makeRng}=await import('./core/rng.js');
            const players=[{seat:0,human:true,name:'나'},{seat:1,human:false,name:'AI',traits:{skill:5}}];
            let s, rng;
            for(let seed=1;seed<100;seed++){
                rng=makeRng(seed);s=game.newGame({players,rng});
                if(s.seat===0&&s.opening>=2)break;
            }
            const move=game.legalMoves(s).find(m=>m.t==='place');
            window.qwInstance=game.mount(document.getElementById('host'),{
                players,rng,resumeState:s,delay:()=>10000,autosave:state=>window.qwSaved=state,
                say:()=>null,avatar:()=>document.createElement('span'),finish:()=>{}
            });
            return move.placements.map(p=>p.id);
        }""")
        expect(page.locator(".g-qwirkle .bs-main")).to_be_visible()
        expect(page.locator(".qw-hand [data-token-id]")).to_have_count(6)
        for tile_id in ids:
            page.locator(f'.qw-hand [data-token-id="tile-{tile_id}"]').click()
            page.get_by_role("button",name="놓기",exact=True).click()
            expect(page.locator(f'.qw-hand [data-token-id="tile-{tile_id}"]')).to_have_count(0)
        confirm = page.get_by_role("button",name="턴 확정",exact=True)
        expect(confirm).to_be_enabled()
        confirm.click()
        page.wait_for_function("window.qwSaved.turn === 1")
        assert page.evaluate("Object.keys(window.qwSaved.board).length") == len(ids)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        page.evaluate("window.qwInstance.destroy()")
        expect(page.locator(".g-qwirkle")).to_have_count(0)
        assert not errors, errors
        page.close()
    browser.close()
print("Qwirkle SDK browser smoke: mobile and desktop")
