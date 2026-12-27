"""Run against a hosted V300 web root, including GitHub project subpaths."""
import os,sys,time
from playwright.sync_api import sync_playwright

def verify(base, width):
    page=browser.new_page(viewport={'width':width,'height':810},has_touch=width<500)
    page.set_default_timeout(28000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('https://www.qhit.edu.cn/**',lambda r:r.abort())
    def go(url):
        for attempt in range(3):
            try:
                page.goto(base+url,wait_until="domcontentloaded",timeout=30000)
                return
            except Exception:
                if attempt==2:raise
    def decoded(id, w):
        page.locator('#'+id).evaluate('im=>im.decode()')
        assert page.locator('#'+id).evaluate("im=>im.naturalWidth")==w
    go('visit.html')
    page.evaluate("window.net180.set('full')")
    page.reload(wait_until='domcontentloaded')
    page.locator('#real').click()
    decoded('photograph',1920)
    page.wait_for_timeout(850)
    assert page.locator('#photograph').evaluate('im=>+getComputedStyle(im).opacity')>.9
    page.locator('#nightSky').click()
    page.locator('#dial img').evaluate('im=>im.decode()')
    assert page.locator('#dial img').evaluate('im=>im.naturalWidth')==720
    page.locator('#digital').click()
    print('night, orbit, digital',width,flush=True)
    page.locator('#more').click()
    page.locator('#photoWalk').click()
    for i,w in enumerate([720,3840,720,2802]):
        page.locator('#gallery152 nav button').nth(i).click()
        page.wait_for_function("id=>document.querySelector('#stopPhoto').getAttribute('src')===window.stations210[id].original",arg=i)
        decoded('stopPhoto',w)
        page.locator('#stopPhoto').wait_for(state='visible')
    print('four stations',width,flush=True)
    go('explore.html?place=p29')
    page.locator('canvas#view[data-pos]').wait_for(timeout=45000)
    page.locator('html[data-scenery="full"]').wait_for(state='attached',timeout=39000)
    page.locator('#settings27').click()
    assert page.locator('#pace300').input_value()=='brisk'
    page.locator('#pace300').select_option('run')
    page.keyboard.press('Escape')
    assert page.locator('html').get_attribute('data-pace')=='run'
    print('full scene, pace',width,flush=True)
    assert not errors,errors
    page.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel=os.getenv('CAMPUS_BROWSER') or None,args=['--enable-unsafe-swiftshader'])
    for url in sys.argv[1:]:
        for width in (1366,390):verify(url,width)
    browser.close()
