"""Regression checks for the GitHub Pages guest edition, including subpaths."""
from urllib.parse import urlsplit, parse_qs
from film310 import Static, partial, ThreadingHTTPServer, Path, Thread, sys, os, sync_playwright


def verify(browser, root, mobile):
    errors = []
    software = os.getenv('CAMPUS_SOFTWARE_RENDERING') == '1'
    page = browser.new_page(device_scale_factor=0.5 if software else 1, viewport=dict(width=390 if mobile else 1280, height=820),has_touch=mobile)
    if software:
        page.set_default_timeout(90000)
        page.add_init_script("localStorage.setItem('walk-quality','low')")
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(root+'/visit.html', wait_until='domcontentloaded')
    if mobile:
        page.locator('#more').tap()
    page.locator('[data-tab="1"]:visible').first.click()
    page.locator('#source').select_option('p29')
    page.locator('#target').select_option('p22')
    page.locator('#save').click()
    assert '不会自动上传' in page.locator('#routeNote').inner_text()
    trip = page.locator('#cloudTrip')
    assert '外部文字房间' in trip.inner_text()
    url = urlsplit(trip.get_attribute('href'))
    assert url.netloc == 'qingli-together.proudherb8.chatgpt.site'
    assert parse_qs(url.query) == {'from':['p29'], 'to':['p22']}
    assert not url.fragment
    page.goto(root+'/visit.html?mine=1')
    page.wait_for_selector('#localSaved .row')
    assert '不会自动上传' in page.locator('#email').inner_text()
    assert not page.locator('[href*="#geoai"], #saved').count()
    page.goto(root+'/explore.html?place=p29', wait_until='commit')
    page.wait_for_selector('#view[data-pos]', state='attached', timeout=60000)
    assert '外部文字房间' in page.locator('#go-liveBadge').text_content()
    page.locator('#pals27').click()
    assert '外部文字房间' in page.locator('#cloudRoom').inner_text()
    assert '直连' in page.locator('#hikeTitle').inner_text()
    assert not errors, errors
    page.close()
    print('PASS guest storage, external text room, direct connection labels')


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Static,directory=str(root))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            base = sys.argv[1].rstrip('/') if len(sys.argv)>1 else f'http://127.0.0.1:{server.server_port}'
            with sync_playwright() as pw:
                browser = pw.chromium.launch(channel=os.getenv('CAMPUS_BROWSER') or None,
                                             args=['--enable-unsafe-swiftshader','--mute-audio'])
                for mobile in (False,True):
                    verify(browser,base,mobile)
                browser.close()
        finally:
            server.shutdown()
