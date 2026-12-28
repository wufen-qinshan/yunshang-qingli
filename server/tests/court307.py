"""Exercise real canvas picking, touch gestures and fixed-step shooting locally or on Pages."""
from functools import partial
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from surfaces305 import Static, sample


def verify(browser, base, mobile):
    w, h = (390, 844) if mobile else (1050, 650)
    page = browser.new_page(viewport=dict(width=w, height=h), has_touch=mobile)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:400]) if m.type == 'error' else None)
    page.set_default_timeout(15000)
    session = page.context.new_cdp_session(page)
    room = page.locator('#roomSelect')
    game = page.locator('#shoot307')
    score = page.locator('.stats307 b')

    def enter(place, kind):
        page.goto(f'{base}/explore.html?place={place}&inside=1&room={kind}&save={int(mobile)}',
                  wait_until='domcontentloaded', timeout=45000)
        page.wait_for_selector('body.indoors #rooms', timeout=45000)
        page.wait_for_timeout(480)
        assert room.input_value() == kind

    def tap(x, y, hit):
        if mobile:
            page.touchscreen.tap(x*w, y*h)
        else:
            page.mouse.move(x*w, y*h)
            found = page.locator('#view').get_attribute('data-hit307')
            assert found == hit, (x, y, hit, found, page.locator('#roomHint').inner_text())
            page.mouse.click(x*w, y*h)
        page.wait_for_timeout(340)

    def swipe(x, y, endx, endy):
        if mobile:
            for kind, points in [('touchStart', [dict(x=x, y=y)]),
                                 ('touchMove', [dict(x=endx, y=endy)]), ('touchEnd', [])]:
                session.send('Input.dispatchTouchEvent', dict(type=kind, touchPoints=points))
        else:
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(endx, endy, steps=4)
            page.mouse.up()

    def ready():
        page.wait_for_selector('#shoot307[data-phase=ready]')

    enter('p23', 'court')
    tap(.5, .38 if not mobile else .41, 'practice')
    ready()
    assert not page.locator('#rooms').is_visible()
    sample(page)
    marker = page.locator('#target307').bounding_box()
    tx, ty = marker['x']+marker['width']/2, marker['y']+marker['height']/2
    swipe(w*.4, h*.71, tx, ty)
    page.wait_for_function("document.querySelector('.stats307 b').textContent==='1 / 1'")
    assert page.locator('#result307').inner_text() == '空心入网'
    ready()
    game.locator('[data-help]').click()
    assert game.locator('[data-help]').get_attribute('aria-pressed') == 'false'
    swipe(w*.4, h*.71, tx+100, ty+100)
    page.wait_for_function("document.querySelector('#result307').dataset.good==='false'")
    assert score.inner_text() == '1 / 2'
    ready()
    for i in [0, 2, 3, 1]:
        button = game.locator('nav button').nth(i)
        button.click()
        assert button.get_attribute('aria-pressed') == 'true'
    game.locator('[data-help]').click()
    for key in ['ArrowRight']*5 + ['ArrowDown']*4:
        page.keyboard.press(key)
    page.keyboard.press('Space')
    page.wait_for_function("document.querySelector('.stats307 b').textContent==='2 / 3'")
    if mobile:
        game.locator('[data-exit]').tap()
    else:
        page.keyboard.press('Escape')
    game.wait_for(state='detached')
    page.locator('#lessonStart').click()
    ready()
    assert score.inner_text() == '2 / 3'
    game.locator('[data-exit]').click()
    assert page.locator('#rooms').is_visible()
    physics = page.evaluate("""async () => {
      const {advance, launch} = await import('./shot307.js')
      return [[0,0],[1,0],[2,0],[3,0],[1,.6],[1,.23],[1,-1]].map(([i,depth])=>{
        const ball=launch(i,0,depth), events=[]
        for(let n=0;n<700;n++){
          const e=advance(ball)
          if(e)events.push(e)
        }
        return [events.filter(e=>e==='basket').length, ball.bank, ball.rim]
      })
    }""")
    assert [r[0] for r in physics] == [1,1,1,1,1,0,0] and physics[4][1] and physics[5][2], physics
    print('PASS court', mobile, flush=True)

    enter('p02', 'hall')
    swipe(.5*w, .35*h, .5*w+30, .35*h)
    assert room.input_value() == 'hall'
    enter('p02', 'hall')
    tap(.5, .34 if not mobile else .38, 'bed')
    assert room.input_value() == 'bed'
    if not mobile:
        for x, kind in [(.08,'study'),(.91,'wash')]:
            enter('p02','hall')
            tap(x, .59, kind)
            assert room.input_value() == kind
            room.select_option('hall')
            assert room.input_value() == 'hall'
        for place, kind, x, y, label in [('p22','library',.28,.44,'模拟借阅'),
                                         ('p12','dining',.3,.29,'模拟点餐')]:
            enter(place,kind)
            tap(x,y,'action')
            assert label in page.locator('#activity').inner_text()
            page.locator('.closeAct').click()
        enter('p15','classroom')
        tap(.29,.62,'action')
        assert page.locator('#lesson').is_visible()
        page.locator('#lessonLeave').click()
    page.close()
    assert not errors, errors[:3]
    print('PASS indoor picking', mobile, flush=True)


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
