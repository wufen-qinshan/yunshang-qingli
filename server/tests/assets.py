"""Check local HTML links in the public tree and the connected ZIP separately."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]


class Links(HTMLParser):
    def __init__(self, page, files):
        super().__init__()
        self.page = page
        self.files = files

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key not in ('src', 'href') or not value:
                continue
            url = urlsplit(value)
            if url.scheme or url.netloc or not url.path:
                continue
            target = url.path.removeprefix('./').lstrip('/')
            # Local-only exports are API responses, not static resources.
            if not target or target.startswith('twin105/api/'):
                continue
            if target not in self.files:
                raise ValueError(f'{self.page} references missing asset {target}')


def verify(files, read):
    assert {'visit.html', 'index.html', 'map.html', 'explore.html'} <= files
    assert not any(name.startswith('archive/') for name in files)
    pages = [name for name in files if name.endswith('.html')]
    for page in pages:
        parser = Links(page, files)
        parser.feed(read(page).decode('utf8'))
        parser.close()
    print('PASS local links in', len(pages), 'pages')


if __name__ == '__main__':
    public = {p.name for p in ROOT.iterdir() if p.is_file()}
    for folder in ('vendor', 'scenes'):
        public.update(p.relative_to(ROOT).as_posix() for p in (ROOT / folder).rglob('*') if p.is_file())
    verify(public, lambda name: (ROOT / name).read_bytes())
    with ZipFile(ROOT / 'server/tools/v300.zip') as archive:
        verify(set(archive.namelist()), archive.read)
