"""Exercise cinematic and economy camera modes in isolated browser contexts."""
from film310 import Static, partial, ThreadingHTTPServer, Path, Thread, sys, os, sync_playwright
from surfaces305 import sample


def verify(browser, base, mobile):
    width = 390 if mobile else 1180
    page = browser.new_page(viewport=dict(width=width,height=780),has_touch=mobile)
    page.set_default_timeout(35000)
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:250]) if m.type=='error' else None)
    url = base+'/map.html?flight=1&time=sunset&at=14&pause=1&save='+str(int(mobile))
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_selector('#flight310[data-stop=p22]')
    page.wait_for_selector('#lightModes button',state='attached')
    if not mobile:
        page.wait_for_selector('#map[data-pool311=live]')
    page.wait_for_selector('html[data-light=sunset]',state='attached')
    page.wait_for_timeout(350)
    sample(page)
    panel=page.locator('#flight310')
    def capture(label):
        if os.getenv('CAMPUS_PREVIEW'):
            page.screenshot(path=str(Path(os.environ['CAMPUS_PREVIEW'])/f'flight311-{width}-{label}.jpg'),quality=93)
    capture('sunset')
    panel.locator('[data-compare]').click()
    panel.locator('img').wait_for()
    page.wait_for_selector('html[data-light=night]',state='attached')
    assert panel.locator('img').evaluate('im=>im.naturalWidth>0')
    slider=panel.locator('.split311 input')
    slider.press('ArrowRight')
    assert slider.input_value()=='51'
    capture('split')
    page.keyboard.press('Escape')
    assert panel.locator('.split311').is_hidden()
    page.wait_for_selector('html[data-light=sunset]',state='attached')
    panel.locator('[data-time]').click()
    assert 'time=night' in panel.locator('a').get_attribute('href')
    panel.locator('[data-speed]').click()
    assert panel.locator('[data-speed]').inner_text()=='1.5×'
    panel.locator('.rail311 input').press('Home')
    assert panel.get_attribute('data-stop')=='p29'
    panel.locator('[data-play]').click()
    page.wait_for_function("()=>document.querySelector('#flight310 progress').value>.24")
    capture('gate')
    panel.locator('[data-close]').click()
    page.wait_for_selector('html[data-light=sunset]',state='attached')
    page.wait_for_timeout(1200)
    page.locator('#labels .feature:visible').first.click()
    for _ in range(2):
        page.locator('#actions').get_by_text('环绕查看').click()
        panel.locator('[aria-label="前进五秒"]').click()
        page.wait_for_function("()=>document.querySelector('#flight310 progress').value>=5")
        assert not page.evaluate('()=>document.body.scrollWidth>innerWidth+1')
        panel.locator('[data-close]').click()
        page.locator('article').wait_for()
    assert not errors,errors[:3]
    page.close()
    print('PASS camera, split, lighting, orbit re-entry',width,flush=True)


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
