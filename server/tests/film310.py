"""Verify the digital campus film, chapter links, and orbit camera controls."""
from functools import partial
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import sys
from threading import Thread
from playwright.sync_api import sync_playwright
from surfaces305 import Static as BaseStatic, sample


class Static(BaseStatic):
    # A plain SimpleHTTPRequestHandler cannot exercise browser video seeking.
    def do_GET(self):
        path = Path(self.translate_path(self.path))
        value = self.headers.get('Range', '')
        if path.suffix != '.mp4' or not path.is_file() or not value.startswith('bytes='):
            return super().do_GET()
        size = path.stat().st_size
        a, b = value[6:].split('-', 1)
        start = int(a or 0)
        end = min(size - 1, int(b or size - 1))
        if start > end:
            return self.send_error(416)
        self.send_response(206)
        self.send_header('Accept-Ranges','bytes')
        self.send_header('Content-Type','video/mp4')
        self.send_header('Content-Length',str(end-start+1))
        self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
        self.end_headers()
        with path.open('rb') as f:
            f.seek(start)
            try:
                self.wfile.write(f.read(end-start+1))
            except ConnectionError:
                pass


def test(browser, base, mobile):
    page = browser.new_page(viewport=dict(width=390 if mobile else 1366, height=810),
                            has_touch=mobile, reduced_motion='reduce' if mobile else 'no-preference')
    page.set_default_timeout(30000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base + '/visit.html', wait_until='domcontentloaded')
    assert not page.eval_on_selector('#film', 'v=>v.currentSrc')
    page.locator('#seeFilm').click()
    page.wait_for_function("()=>film.currentTime>.1 && !film.paused")
    assert 'light310-' in page.eval_on_selector('#film', 'v=>v.currentSrc')
    page.locator('#chapters button').nth(3).click()
    page.wait_for_function("()=>film.currentTime>24.32 && !film.seeking")
    page.wait_for_selector('#intoFrame[href*="p22"]')
    page.locator('#chapters button').nth(4).click()
    page.wait_for_selector('#intoFrame[href*="inside=1"]')
    page.wait_for_function("()=>!film.seeking && film.currentTime>36.3")
    page.select_option('#filmQuality301','240')
    page.wait_for_function("()=>film.currentTime>36.3 && film.videoHeight===240 && !film.paused")
    page.locator('#cinema #flight310').click()
    page.wait_for_selector('body.fly310 #flight310[data-stop=p29]')
    if not mobile:
        page.locator('#flight310 [data-play]').click()
    initial = page.locator('#flight310 progress').evaluate('p=>p.value')
    page.wait_for_timeout(350)
    assert initial == page.locator('#flight310 progress').evaluate('p=>p.value')
    for name in ('p33','p22','p23','p22'):
        page.locator('#flight310 [data-next]').click()
        assert page.locator('#flight310').get_attribute('data-stop') == name
        assert name in page.locator('#flight310 a').get_attribute('href')
    page.locator('#flight310 [data-back]').click()
    page.locator('#flight310 [data-play]').click()
    page.wait_for_function('()=>document.querySelector("#flight310 progress").value>18.1')
    sample(page)
    page.keyboard.press('Escape')
    page.locator('#flight310').wait_for(state='detached')
    assert 'flight=' not in page.url
    if not mobile:
        page.locator('#home').click()
    page.wait_for_timeout(1350)  # Camera eases back home before labels settle.
    page.wait_for_selector('#labels button:visible')
    page.locator('#labels button:visible').first.click()
    page.wait_for_selector('article')
    page.close()
    assert not errors,errors
    print('PASS film / scene links / flight',mobile,flush=True)


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Static,directory=str(root))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            base = sys.argv[1].rstrip('/') if len(sys.argv)>1 else f'http://127.0.0.1:{server.server_port}'
            with sync_playwright() as pw:
                browser = pw.chromium.launch(channel=os.getenv('CAMPUS_BROWSER') or None,
                                            args=['--enable-unsafe-swiftshader','--mute-audio'])
                for mobile in (False, True):
                    test(browser,base,mobile)
                browser.close()
        finally:
            server.shutdown()
