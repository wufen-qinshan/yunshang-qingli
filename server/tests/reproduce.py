"""Run the V300 route audit on an isolated loopback server."""
from pathlib import Path
import os, socket, subprocess, sys, tempfile, time, urllib.request, json

BASE = Path(__file__).resolve().parents[1]
with socket.socket() as sock:
    sock.bind(('127.0.0.1', 0))
    port = str(sock.getsockname()[1])
with tempfile.TemporaryDirectory() as folder:
    env = {k: v for k, v in os.environ.items() if not k.startswith('CAMPUS_')}
    env.update(CAMPUS_TEST_PORT=port, CAMPUS_DATA=folder, CAMPUS_BROWSER=os.getenv('CAMPUS_BROWSER',''))
    proc = subprocess.Popen([sys.executable, str(BASE/'live300.py'), '--quiet','--port',port],env=env)
    http = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        for _ in range(100):
            if proc.poll() is not None:
                raise RuntimeError('Server did not start')
            try:
                with http.open(f'http://127.0.0.1:{port}/healthz',timeout=1) as r:
                    assert json.load(r)=={'version':300,'ok':True}
                break
            except OSError:
                time.sleep(.15)
        else:
            raise TimeoutError('No healthy server')
        subprocess.run([sys.executable,str(BASE/'tests/paths300.py')],env=env,check=True)
    finally:
        proc.terminate()
        proc.wait(timeout=10)
