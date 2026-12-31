"""Exercise the published loopback port and persist a disposable account across recreation."""
import json
import secrets
import subprocess
import urllib.request

BASE = 'http://127.0.0.1:8818'
client = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def request(path, body=None):
    req = urllib.request.Request(BASE + path,
                                 data=json.dumps(body).encode() if body else None,
                                 headers={'Origin': BASE, 'Content-Type': 'application/json'})
    with client.open(req, timeout=15) as response:
        return response.read()


def main():
    assert json.loads(request('/healthz'))['ok']
    assert b'unified69' in request('/visit.html')
    credentials = dict(email=secrets.token_hex(8) + '@example.test',
                       password=secrets.token_urlsafe(24))
    assert json.loads(request('/api/register', credentials))['email'] == credentials['email']
    subprocess.run(['docker', 'compose', 'up', '--wait', '--force-recreate', '--no-build'],
                   check=True, timeout=120)
    assert json.loads(request('/api/login', credentials))['email'] == credentials['email']
    print('PASS health, connected homepage and SQLite persistence')


if __name__ == '__main__':
    main()
