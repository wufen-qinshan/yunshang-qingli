"""Exercise the shipped map and walk bundles with an isolated static server."""
import base64
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class Static(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def sample(page):
    # Check the middle of the viewport, away from the top and bottom controls.
    w, h = (page.viewport_size[k] for k in ('width', 'height'))
    png = page.screenshot(clip=dict(x=w//4, y=h//4, width=w//2, height=h//2))
    stats = page.evaluate("""async data => {
        const image = new Image()
        image.src = 'data:image/png;base64,' + data
        await image.decode()
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        ctx.drawImage(image, 0, 0, 72, 48)
        const pixels = ctx.getImageData(0, 0, 72, 48).data
        let min=255, max=0, sum=0
        for(let i=0;i<pixels.length;i+=4){
            const l=(pixels[i]+2*pixels[i+1]+pixels[i+2])/4
            min=Math.min(min,l)
            max=Math.max(max,l)
            sum+=l
        }
        return [max-min, Math.round(sum/(72*48))]
    }""", base64.b64encode(png).decode())
    assert stats[0] > 28, ('flat render', stats)
    return stats[1]


def verify(browser, base, walk, mobile):
    errors = []
    page = browser.new_page(viewport=dict(width=390 if mobile else 1000, height=800),
                            has_touch=mobile)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:500]) if m.type == 'error' else None)
    path = 'explore' if walk else 'map'
    page.goto(f'{base}/{path}.html?place=p22&time=day&season=green&save={int(mobile)}',
              wait_until='domcontentloaded', timeout=60000)
    page.wait_for_selector('#view[data-pos]' if walk else '#status[hidden]',
                           state='attached', timeout=60000)
    page.wait_for_timeout(1200)
    first = sample(page)
    if walk:
        for period, season in [('sunset', 'spring'), ('night', 'snow'), ('day', 'plateau')]:
            page.locator('#lightModes button').nth(['day', 'sunset', 'night'].index(period)).evaluate('b=>b.click()')
            page.locator(f'button[data-season="{season}"]').first.evaluate('b=>b.click()')
            page.wait_for_selector(f'html[data-season="{season}"][data-light="{period}"]', state='attached')
            page.wait_for_timeout(650)
            light = sample(page)
            if period == 'night':
                assert first > light + 8, ('day / night', first, light)
    page.close()
    assert not errors, errors[:4]
    print('PASS', path, 'touch/save' if mobile else 'desktop/full', flush=True)


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Static, directory=str(root))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(channel=os.getenv('CAMPUS_BROWSER') or None,
                                             args=['--mute-audio'])
                for walk in (True, False):
                    for mobile in (False, True):
                        verify(browser, f'http://127.0.0.1:{server.server_port}', walk, mobile)
                browser.close()
        finally:
            server.shutdown()
