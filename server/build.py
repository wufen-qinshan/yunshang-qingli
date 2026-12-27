"""Assemble only listed public web resources, with the connected client overlay."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent
BUNDLE = BASE / 'tools/v300.zip'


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
            if name == 'shared69.js':
                data = data.replace('公开静态站不支持这些服务。正式公网服务器尚未开通。'.encode(), b'')
            out.writestr(ZipInfo(name, (2026,1,1,0,0,0)), data, compress_type=ZIP_DEFLATED)
    tmp.replace(BUNDLE)
    digest = sha256(BUNDLE.read_bytes()).hexdigest()
    BUNDLE.with_suffix('.sha256').write_text(digest, encoding='ascii')
    print(f'{len(files)} assets, sha256 {digest}')


if __name__ == '__main__':
    build()
