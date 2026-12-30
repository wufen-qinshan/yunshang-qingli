"""Exercise the optional south-gate street scene in the released browser bundle."""
from film310 import Static, partial, ThreadingHTTPServer, Path, Thread, sys, os, sync_playwright
from surfaces305 import sample


def verify(browser, base, mobile):
    width = 390 if mobile else 1080
    page = browser.new_page(viewport=dict(width=width,height=812 if mobile else 640),has_touch=mobile)
    page.set_default_timeout(55000)
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:580]) if m.type=='error' and 'Failed to load resource' not in m.text else None)
    def shot(name):
        sample(page)
        if os.getenv('GATE313_SHOTS'):
            page.screenshot(path=os.path.join(os.environ['GATE313_SHOTS'],'gate313-'+name+'.jpg'),quality=94)
        assert not errors, errors[:2]
    url = base+'/explore.html?place=p29&arrival=1&time=day&season=green&save='+str(int(mobile))
    page.goto(url,wait_until='commit')
    page.wait_for_selector('html[data-arrival313=south][data-architecture=ready] #view[data-pos]',state='attached')
    page.wait_for_selector('#loading',state='hidden')
    page.wait_for_timeout(550)
    assert page.locator('#enter').is_hidden()
    shot('mobile' if mobile else 'entrance')
    print('PASS entrance',width,flush=True)
    if not mobile:
        page.keyboard.down('Shift')
        page.keyboard.down('w')
        try:
            for y in (1433,1380):
                page.wait_for_function("y=>+document.querySelector('#view').dataset.pos.split(',')[1]<y",arg=y)
                shot('road' if y==1433 else 'axis')
        finally:
            page.keyboard.up('w')
            page.keyboard.up('Shift')
        print('PASS traverse',page.locator('#view').get_attribute('data-pos'),flush=True)
    page.close()
    assert not errors,errors[:2]


if __name__=='__main__':
    root=Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Static,directory=str(root))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            base=sys.argv[1].rstrip('/') if len(sys.argv)>1 else f'http://127.0.0.1:{server.server_port}'
            with sync_playwright() as pw:
                browser=pw.chromium.launch(channel=os.getenv('CAMPUS_BROWSER') or None,
                                           args=['--enable-unsafe-swiftshader','--mute-audio'])
                for mobile in (False,True):
                    verify(browser,base,mobile)
                browser.close()
        finally:
            server.shutdown()
