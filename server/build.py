"""Assemble only listed public web resources, with the connected client overlay."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent
BUNDLE = BASE / 'tools/v300.zip'


def connected_page(name, data):
    # Public bundles embed the guest version of live.js. Load the overlay modules instead.
    walk = name == 'explore.html'
    bundle = 'hotfix303-drive.js?v=305surface' if walk else 'hotfix303-map.js?v=305surface'
    html = data.decode().replace('<script defer src="together300.js?v=1"></script>', '')
    tag = '<script type="module"' + (' id="bootstrap290"' if walk else '') + ' src="' + bundle + '"></script>'
    if tag not in html:
        raise ValueError(f'Check connected entry for {name}')
    modules = ['portal', 'console', 'hike', 'live', 'chat'] if walk else ['console', 'chat']
    entry = ''.join(f'<script type="module" src="{m}.js"></script>' for m in modules)
    return html.replace(tag, entry + tag).replace(bundle, 'boot.js').encode()


def build():
    files = json.loads((BASE / 'web-files.json').read_text('utf8'))
    if len(files) != len(set(files)):
        raise ValueError('Duplicate asset name')
    tmp = BUNDLE.with_suffix('.part')
    with ZipFile(tmp, 'w') as out:
        for name in sorted(files):
            if any(s in ('', '.', '..', 'server') or s.startswith('.') for s in name.split('/')) or '\\' in name:
                raise ValueError(name)
            overlay = BASE / 'overlay' / name
            path = overlay if overlay.is_file() else ROOT / name
            path.resolve().relative_to((BASE / 'overlay') if overlay.is_file() else ROOT)
            data = path.read_bytes()
            if name.endswith(('.js','.css','.html','.json','.txt','.svg')):
                data = data.replace(b'\r\n', b'\n')
            if name in ('index.html', 'visit.html'):
                data = (data.decode().replace('账号与设备连接（本机版）','账号与设备连接')
                        .replace('离线模式，本公网版本仅保留本地收藏。','离线模式，登录后跨端同步。').encode())
            if name in ('explore.html', 'map.html'):
                data = connected_page(name, data)
            if name == 'portal151.js':
                data = data.replace(b'hotfix303-map.js?v=305surface', b'boot.js').replace(b'hotfix303-drive.js?v=305surface', b'boot.js')
            if name == 'shared69.js':
                data = data.replace('公开静态站不支持这些服务。正式公网服务器尚未开通。'.encode(), b'')
            out.writestr(ZipInfo(name, (2026,1,1,0,0,0)), data, compress_type=ZIP_DEFLATED)
    tmp.replace(BUNDLE)
    digest = sha256(BUNDLE.read_bytes()).hexdigest()
    BUNDLE.with_suffix('.sha256').write_text(digest, encoding='ascii')
    print(f'{len(files)} assets, sha256 {digest}')


if __name__ == '__main__':
    build()
