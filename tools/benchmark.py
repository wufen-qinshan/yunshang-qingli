"""Compare two local Pages checkouts with the same browser and cold contexts."""
import argparse
from contextlib import contextmanager, ExitStack
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import gzip
import json
import os
from pathlib import Path
from statistics import median
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from threading import Thread
import time

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
MESHES = ('hotfix301-campus-full.mesh', 'architecture.mesh', 'walker.mesh')


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        time.sleep(self.server.delay)
        try:
            super().do_GET()
        except ConnectionError:
            # Closing the context cancels nonessential scene prefetches.
            pass


@contextmanager
def serve(root, delay):
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(root))) as server:
        server.delay = delay / 1000
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}/visit.html'
        finally:
            server.shutdown()
            thread.join()


def measure(browser, url):
    page = browser.new_page(viewport={'width': 390, 'height': 820}, has_touch=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    try:
        page.goto(url, wait_until='domcontentloaded')
        page.locator('#more').tap()
        page.wait_for_selector('#directory[open] [data-tab="1"]')
        ready = page.evaluate('performance.now()')
        page.wait_for_function("performance.getEntriesByName('first-contentful-paint').length > 0")
        sample = page.evaluate("""() => ({
            fcp: performance.getEntriesByName('first-contentful-paint')[0].startTime,
            dom: performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,
            files: document.querySelectorAll('script[src], link[rel=stylesheet]').length
        })""")
        if errors:
            raise RuntimeError(errors)
        return {key: round(value) for key, value in dict(sample, menu=ready).items()}
    finally:
        page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('baseline', nargs='?', type=Path, help='optional baseline checkout directory')
    parser.add_argument('--runs', type=int, default=7)
    parser.add_argument('--delay', type=int, default=80, help='milliseconds added per local GET')
    args = parser.parse_args()
    if args.runs < 1 or args.delay < 0:
        parser.error('Invalid runs or delay')
    if args.baseline:
        compare(args, args.baseline.resolve())
        return

    # Avoid checking old CRCRLF blobs into a worktree with LF attributes.
    with TemporaryDirectory(prefix='qingli-benchmark-') as folder:
        archive = Path(folder) / 'baseline.zip'
        baseline = Path(folder) / 'site'
        subprocess.run(['git', 'archive', '--format=zip', '-o', str(archive),
                        'd6b3d914c6c7cf149a58684a2defab0c166c9ecb'], cwd=ROOT, check=True)
        with ZipFile(archive) as source:
            source.extractall(baseline)
        compare(args, baseline)


def compare(args, baseline):
    roots = {'before': baseline, 'after': ROOT}
    if roots['before'] == ROOT:
        parser.error('Specify a separate baseline checkout')
    sizes = {k: {} for k in roots}
    for name in MESHES:
        pair = [(root / name).read_bytes() for root in roots.values()]
        if gzip.decompress(pair[0]) != gzip.decompress(pair[1]):
            raise ValueError(f'Raw model changed: {name}')
        for k, data in zip(roots, pair):
            sizes[k][name] = len(data)
    samples = {k: [] for k in roots}
    with ExitStack() as stack, sync_playwright() as pw:
        urls = {k: stack.enter_context(serve(root, args.delay)) for k, root in roots.items()}
        browser = pw.chromium.launch(channel=os.getenv('CAMPUS_BROWSER') or None,
                                     args=['--no-proxy-server', '--mute-audio'])
        for url in urls.values():
            measure(browser, url)  # discard one warm-up per checkout
        for i in range(args.runs):
            for k in list(roots)[::(-1 if i % 2 else 1)]:
                samples[k].append(measure(browser, urls[k]))
        browser.close()
    report = dict(browser=browser.version, delay_ms=args.delay, runs=args.runs, bytes=sizes,
                  samples=samples, medians={k: {field: median(row[field] for row in rows)
                  for field in rows[0]} for k, rows in samples.items()})
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    main()
