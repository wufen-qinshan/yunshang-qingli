"""Check 306 terrain, gait and room transitions on loopback or a Pages URL."""
from functools import partial
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from surfaces305 import Static, sample


def verify(browser, base, mobile):
    page = browser.new_page(viewport=dict(width=390 if mobile else 1080, height=812),
                            has_touch=mobile)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:500]) if m.type == 'error' else None)
    page.set_default_timeout(45000)

    def enter(place, room):
        page.goto(f'{base}/explore.html?place={place}&inside=1&room={room}&save={int(mobile)}',
                  wait_until='domcontentloaded')
        page.wait_for_selector('body.indoors #rooms')
        assert page.locator('#roomSelect').input_value() == room
        page.wait_for_timeout(600)
        sample(page)

    enter('p02', 'bed')
    page.select_option('#floor', '3')
    for kind in ('hall', 'bed', 'hall'):
        page.select_option('#roomSelect', kind)
        page.wait_for_timeout(340)
        assert page.locator('#roomSelect').input_value() == kind
        sample(page)
    page.locator('#outdoors').click()
    page.wait_for_selector('canvas#view[data-pos]')
    page.wait_for_timeout(1000)
    sample(page)
    enter('p15', 'classroom')
    page.locator('#lessonStart').click()
    page.wait_for_selector('#lesson')
    page.locator('#lessonLeave').click()
    assert page.locator('#lesson').is_hidden()
    page.goto(f'{base}/explore.html?place=p31&save={int(mobile)}', wait_until='domcontentloaded')
    page.wait_for_selector('canvas#view[data-pos]')
    page.wait_for_timeout(840)
    start = page.locator('#view').get_attribute('data-pos')
    page.keyboard.down('w')
    try:
        page.wait_for_function("s=>document.querySelector('#view').dataset.pos!==s", arg=start)
    finally:
        page.keyboard.up('w')
    sample(page)
    # Spot check both terrain resolutions and the two-stage gait solver.
    metrics = page.evaluate("""async () => {
        const {sky} = await import('./sky.js')
        const {advanceGait74,gaitState74,gaitParams74,foot74} = await import('./gait74.js')
        const geo = sky().children[0].geometry, p=geo.attributes.position
        if(!p.array.every(Number.isFinite)||!geo.attributes.normal.array.every(Number.isFinite))
            throw Error('non-finite terrain')
        const cadence=[]
        for(const speed of [1.48,2.35,3.55]){
            const g=gaitState74()
            for(let i=0;i<300;i++)advanceGait74(g,1/60,speed/60)
            const params=gaitParams74(g.speed,g.fast)
            cadence.push(Math.round(speed*120/params.length))
            for(let t=0;t<1;t+=.003){
                const q=foot74(t,params.support,params.length,g.fast)
                if(!Number.isFinite(q.ankle)||q.ankle<.10||Math.abs(q.forward)>.55)
                    throw Error('invalid foot target')
            }
        }
        return [p.count,geo.index.count/3,cadence]
    }""")
    assert metrics[:2] == ([7296, 14208] if mobile else [28416, 56064]), metrics
    assert metrics[2][0] < metrics[2][1] < metrics[2][2], metrics
    page.close()
    assert not errors, errors[:3]
    print('PASS', mobile, metrics, flush=True)


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Static, directory=str(root))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            base = sys.argv[1].rstrip('/') if len(sys.argv)>1 else f'http://127.0.0.1:{server.server_port}'
            with sync_playwright() as pw:
                browser=pw.chromium.launch(channel=os.getenv('CAMPUS_BROWSER') or None,
                                           args=['--enable-unsafe-swiftshader','--mute-audio'])
                for mobile in (False, True):
                    verify(browser, base, mobile)
                browser.close()
        finally:
            server.shutdown()
