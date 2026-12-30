"""Exercise weather in the actual shipped walking bundle, locally or on Pages."""
from functools import partial
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from surfaces305 import Static, sample


def verify(browser, base, mobile):
    page = browser.new_page(viewport=dict(width=390 if mobile else 1160, height=780),
                            has_touch=mobile)
    page.set_default_timeout(60000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:1200]) if m.type == 'error'
            and 'Failed to load resource' not in m.text else None)
    def capture(name):
        if os.getenv('RAIN312_SHOTS'):
            page.screenshot(path=os.path.join(os.environ['RAIN312_SHOTS'],
                            'rain312-'+name+'.jpg'), quality=91)
        assert not errors, errors[:2]

    def click(css):
        page.locator(css).first.evaluate('e=>e.click()')

    def weather(kind, covered):
        click(f'[data-sky={kind}]')
        page.wait_for_selector(f'html[data-weather={kind}] #view[data-umbrella312={covered}]', state='attached')
        page.wait_for_function("on=> (+document.querySelector('#life').dataset.umbrellas312>0)===on", arg=kind=='rain')

    try:
        page.goto(base+'/explore.html?place=p02&hour=7&weather=rain&time=dawn', wait_until='commit')
        page.wait_for_selector('#view[data-pos][data-umbrella312=true]', state='attached')
        page.wait_for_selector('#loading', state='hidden')
        page.wait_for_selector('html[data-architecture=ready]', state='attached')
        page.wait_for_function("()=>+document.querySelector('#life').dataset.umbrellas312>0")
        page.wait_for_timeout(1250)
        capture('mobile' if mobile else 'walk')
        sample(page)
        print('PASS', 'mobile' if mobile else 'desktop', 'rain + walkers', flush=True)
        if not mobile:
            click('#pov')
            page.wait_for_selector('#view[data-umbrella312=false]', state='attached')
            click('#pov')
            page.wait_for_selector('#view[data-umbrella312=true]', state='attached')
            click('#travelMode')
            page.wait_for_selector('#view[data-ride="1"][data-umbrella312=false]', state='attached')
            click('#travelMode')
            page.wait_for_selector('#view[data-ride="2"]', state='attached')
            click('#travelMode')
            page.wait_for_selector('#view[data-ride="0"][data-umbrella312=true]', state='attached')
        page.locator('#settings27').click()
        pace = page.locator('#pace300')
        assert pace.evaluate("e=>getComputedStyle(e).opacity==='1' && e.offsetHeight < 60")
        pace.select_option('run')
        assert page.locator('html').get_attribute('data-pace') == 'run'
        pace.select_option('brisk')
        page.locator('[data-sky=after]').click(timeout=9000)
        page.wait_for_selector('html[data-weather=after]', state='attached')
        page.wait_for_timeout(350)
        capture('controls-mobile' if mobile else 'controls')
        bounds = page.locator('#weather57 div').bounding_box()
        assert bounds and bounds['x'] + bounds['width'] <= page.viewport_size['width']
        page.locator('#prefs27 [data-close]').click()
        page.wait_for_selector('#prefs27', state='hidden')
        weather('after', 'false')
        if not mobile:
            capture('after')
        weather('snow', 'false')
        weather('rain', 'true')
        weather('clear', 'false')
        print('PASS weather changes and controls', flush=True)
        page.goto(base+'/explore.html?place=p02&inside=1&room=bed&weather=rain', wait_until='commit')
        page.wait_for_selector('body.indoors #rooms[data-weather312=rain]')
        assert int(page.locator('#rooms').get_attribute('data-panes312')) > 0
        sample(page)
        if not mobile:
            click('#pov')
            page.keyboard.down('w')
            page.wait_for_timeout(1460)
            page.keyboard.up('w')
            capture('glass')
            page.select_option('#roomSelect', 'hall')
            page.wait_for_timeout(600)
            capture('hall')
        click('#outdoors')
        page.wait_for_selector('#view[data-pos]', state='attached')
        page.wait_for_selector('html[data-weather=rain]', state='attached')
        print('PASS rain in rooms and outdoor return', flush=True)
        if not mobile:
            page.goto(base+'/explore.html?drive=1&weather=rain&time=night', wait_until='commit')
            page.wait_for_selector('#road43[data-mode=drive]', state='attached')
            page.wait_for_selector('#loading', state='hidden')
            click('#mount43')
            page.wait_for_selector('#road43[data-mode=foot]', state='attached')
            sample(page)
            capture('motor')
            click('#mount43')
            page.wait_for_selector('#road43[data-mode=drive]', state='attached')
            print('PASS night drive and transfers', flush=True)
    finally:
        page.close()
        assert not errors, errors[:2]


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Static, directory=str(root))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            local = len(sys.argv) == 1
            base = f'http://127.0.0.1:{server.server_port}' if local else sys.argv[1].rstrip('/')
            with sync_playwright() as pw:
                browser = pw.chromium.launch(channel=os.getenv('CAMPUS_BROWSER') or None,
                                              args=['--enable-unsafe-swiftshader', '--mute-audio'])
                for mobile in (False, True):
                    verify(browser, base, mobile)
                browser.close()
        finally:
            server.shutdown()
