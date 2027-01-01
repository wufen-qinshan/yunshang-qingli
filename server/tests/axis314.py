"""Exercise the actual walking bundle on desktop and a phone-sized viewport."""
from film310 import Static, partial, ThreadingHTTPServer, Path, Thread, sys, os, sync_playwright
from surfaces305 import sample


def verify(browser, base, mobile):
    software=os.getenv('CAMPUS_SOFTWARE_RENDERING')=='1'
    page=browser.new_page(device_scale_factor=0.5 if software else 1, viewport=dict(width=390 if mobile else 1120, height=790 if mobile else 650),has_touch=mobile)
    if software:
        page.add_init_script("localStorage.setItem('walk-quality','low')")
    page.set_default_timeout(90000 if software else 60000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:1000]) if m.type=='error' and 'Failed to load resource' not in m.text else None)
    def shot(name):
        page.wait_for_timeout(540)
        print(mobile,name,page.locator('#view').get_attribute('data-pos'),page.locator('#enter').inner_text(),errors[:1],flush=True)
        if os.getenv('AXIS_SHOTS'):
            page.screenshot(path=os.path.join(os.environ['AXIS_SHOTS'],f'axis-{int(mobile)}-{name}.jpg'),quality=92)
        assert not errors,errors[:2]
    page.goto(base+'/visit.html',wait_until='load')
    page.locator('#more').click()
    link=page.locator('#directory a[href*="arrival=1"]')
    assert link.is_visible()
    if mobile:
        page.emulate_media(reduced_motion='reduce')
        page.locator('#bandwidth180').select_option('lite')
        link.tap()
    else:
        link.click()
    page.wait_for_url('**/explore.html?**',wait_until='commit')
    page.wait_for_selector('#loading',state='hidden')
    page.wait_for_selector('html[data-architecture=ready] #stroll314')
    if not mobile:
        page.wait_for_selector('#stroll314[data-playing=true]')
        page.locator('#walk314').click()
    page.wait_for_selector('#stroll314[data-playing=false]')
    sample(page)
    stations=page.locator('#stroll314 .walk-stations button')
    assert stations.all_text_contents()==['正南门','中轴草坪','旗台','圆形广场','水庭','学术中心']
    assert stations.evaluate_all('''buttons=>buttons.every(b=>{
        const r=b.getBoundingClientRect()
        return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight &&
            b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    })''')
    for index,name in [(4,'court'),(0,'gate')]:
        station=stations.nth(index)
        station.tap() if mobile else station.click()
        page.wait_for_selector('#stroll314[data-stop='+name+']')
        assert station.get_attribute('aria-current')=='step'
    step=page.locator('#stroll314 button').last
    for i,name in enumerate(['gate','lawn','flag','circle','court','hall','door']):
        if i:step.tap() if mobile else step.click()
        page.wait_for_selector('#stroll314[data-stop='+name+']')
        assert stations.nth(min(i,5)).get_attribute('aria-current')=='step'
        shot(name)
    assert '智慧学术中心' in page.locator('#enter').inner_text()
    page.locator('#stroll314 button').first.click()
    page.wait_for_selector('#stroll314[data-stop=hall]')
    step.click()
    page.wait_for_selector('#stroll314[data-stop=door]')
    page.locator('#enter').click(timeout=60000 if software else 6500)
    page.wait_for_selector('body.indoors #rooms')
    assert page.locator('#stroll314').is_hidden()
    assert page.locator('#rooms').get_attribute('data-place')=='p22'
    shot('inside')
    page.locator('#outdoors').click()
    page.wait_for_selector('#stroll314')
    page.locator('#walk314').click()
    page.wait_for_selector('#stroll314[data-stop=gate][data-playing=true]')
    page.wait_for_function("()=>+document.querySelector('#view').dataset.pos.split(',')[1]<1457")
    page.keyboard.down('a')
    page.wait_for_selector('#stroll314[data-playing=false]')
    page.keyboard.up('a')
    page.locator('#walk314').click()
    page.wait_for_selector('#stroll314[data-playing=true]')
    page.locator('#settings27').click()
    page.wait_for_selector('#prefs27')
    page.locator('#prefs27 [data-close]').click()
    page.wait_for_selector('#stroll314[data-playing=false]')
    page.goto(base+'/explore.html?place=p22&inside=1',wait_until='commit')
    page.wait_for_selector('body.indoors #rooms')
    assert page.locator('#stroll314').count()==0
    assert not errors,errors[:2]
    page.close()


if __name__=='__main__':
    root=Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Static,directory=str(root))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            base=sys.argv[1].rstrip('/') if len(sys.argv)>1 else f'http://127.0.0.1:{server.server_port}'
            with sync_playwright() as pw:
                browser=pw.chromium.launch(channel=os.getenv('CAMPUS_BROWSER') or None,
                                           args=['--enable-unsafe-swiftshader','--mute-audio'])
                modes = {'desktop': (False,), 'touch': (True,), 'both': (False, True)}
                for mobile in modes[os.environ.get('CAMPUS_VIEWPORT', 'both')]:
                    verify(browser,base,mobile)
                browser.close()
        finally:
            server.shutdown()
