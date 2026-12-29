"""Test recovery from blocked downloads, streamed facades and campus greetings."""
from functools import partial
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from surfaces305 import Static, sample


def verify(browser, base, walk, simulate):
    page = browser.new_page(viewport=dict(width=1080 if walk else 390, height=812), has_touch=not walk)
    page.set_default_timeout(45000)
    errors, held = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    label = 'explore' if walk else 'map'
    panel = '#loading' if walk else '#status'
    url = f'{base}/{label}.html?place=p02&hour=7&save=0'
    if simulate:
        # Leave nonessential downloads pending while testing the real rendered canvas.
        page.route('**/architecture.mesh*', lambda route: held.append(route))
        page.route('**/together300.js*', lambda route: held.append(route))
    page.goto(url, wait_until='commit')
    page.wait_for_selector('#view[data-pos]' if walk else 'html[data-map303-drawn]', state='attached')
    page.wait_for_selector(panel, state='hidden')
    if simulate:
        assert page.locator('html').get_attribute('data-architecture') == 'loading'
        assert any('architecture.mesh' in r.request.url for r in held)
        page.unroute('**/architecture.mesh*')
        for route in held:
            route.continue_()
    page.wait_for_selector('html[data-architecture=ready]', state='attached')
    if walk:
        page.keyboard.press('g')
        page.wait_for_function("()=>+document.querySelector('#life').dataset.replies309>0", timeout=6500)
        assert int(page.locator('#life').get_attribute('data-replies309')) <= 2
        page.keyboard.press('r')
        page.locator('[data-look=wave]').click()
        page.locator('[data-look=exit]').click()
        page.locator('[data-portal=closet]').evaluate('b=>b.click()')
        page.locator('#looks [data-row=heroes] button').nth(1).click()
        page.locator('#turnStudent').click()
        page.locator('#greet').click()
        page.locator('#wearLook').click()
        assert page.evaluate("()=>!!localStorage.getItem('qingli.look')")
    sample(page)
    print('PASS', label, 'architecture + controls', flush=True)
    if simulate:
        # Even a script that never arrives must leave a way out.
        # This isolated browser context stored a verified mesh during the first visit.
        page.evaluate("() => caches.delete('qingli-3d-v16')")
        pending = []
        page.route('**/hotfix303-*.js*', lambda route: pending.append(route))
        page.route('**/architecture.mesh*', lambda r: r.fulfill(status=503, body='unavailable'))
        page.goto(url, wait_until='commit')
        page.wait_for_selector(panel+' button', timeout=11000)
        assert pending and page.locator(panel+' a').first.is_visible()
        for route in pending:
            route.continue_()
        page.wait_for_selector(panel, state='hidden')
        page.wait_for_selector('html[data-architecture=missing]', state='attached')
        page.unroute('**/architecture.mesh*')
        page.get_by_role('button', name='补载建筑').click()
        page.wait_for_selector('html[data-architecture=ready]', state='attached')
        assert page.get_by_role('button', name='补载建筑').count() == 0
        page.wait_for_selector('html[data-scenery=full]', state='attached')
        print('PASS', label, 'stalled boot + HTTP 503 recovery', flush=True)
    page.close()
    assert not errors, errors[:3]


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
                for walk in (True, False):
                    verify(browser, base, walk, local)
                browser.close()
        finally:
            server.shutdown()
