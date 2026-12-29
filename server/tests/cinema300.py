"""Smoke-test an already running V300 server. Audio stays muted."""
import sys, os, time
from playwright.sync_api import sync_playwright

def check(url, width):
    page=browser.new_page(viewport={'width':width,'height':810},has_touch=width<500)
    page.set_default_timeout(24000)
    def until(predicate, arg=None):
        end=time.monotonic()+22
        while time.monotonic()<end:
            if page.evaluate(predicate,arg):return
            page.wait_for_timeout(70)
        raise RuntimeError(predicate,arg,page.evaluate("[film.currentTime,film.readyState,film.error?.message,film.paused]"))
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url,wait_until='domcontentloaded',timeout=45000)
    page.eval_on_selector('#film','v=>v.muted=true')
    if '?film=' in url:
        until('film.readyState>=1 && Math.abs(film.currentTime-38.5)<0.25')
        page.locator('#chapters button').nth(4).click()
    else:
        assert page.eval_on_selector('#film','v=>!v.currentSrc')
        page.locator('#seeFilm').click()
    until('film.videoWidth>0 && !film.paused && film.currentTime>0.1')
    assert abs(page.eval_on_selector('#film','v=>v.duration')-60)<0.2
    print(url,width,page.eval_on_selector('#film','v=>[v.videoWidth,v.videoHeight,v.duration,v.currentSrc]'),flush=True)
    for i,start in [(3,24.34),(4,36.34),(5,48.34),(1,8.34),(2,16.34),(0,0)]:
        page.locator('#chapters button').nth(i).click()
        until('t=>!film.paused && !film.seeking && film.currentTime>t+.09 && film.currentTime<t+3',arg=start)
        if i==3:
            page.locator('#intoFrame').wait_for()
            assert 'place=p22' in page.locator('#intoFrame').get_attribute('href')
    page.locator('#closeFilm').click()
    until('film.paused && !cinema.open')
    page.locator('#seeFilm').click()
    until('!film.paused && cinema.open')
    page.locator('#closeFilm').click()
    assert not errors, errors
    print('PASS chapters, chapter link, pause, reopen',width,flush=True)
    page.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel=os.getenv('CAMPUS_BROWSER') or None)
    for url in sys.argv[1:] or ['http://127.0.0.1:8818/']:
        check(url,1366)
        check(url+'?film=38.5',390)
    browser.close()
