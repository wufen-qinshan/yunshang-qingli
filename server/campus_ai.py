"""On-demand local inference, available only on the user's loopback demo."""
import asyncio,json,os,shutil,subprocess
from pathlib import Path
from aiohttp import web
from catalog import Invalid

INTENTS=frozenset('吃饭 购物 借书 自习 运动 洗衣 看病 上课 编程 社团 回宿舍 拍照 参观 其他'.split())
class CampusAI:
    def __init__(self,root,origin,invite):
        self.worker=root/'local_ai'/'worker.mjs'
        self.node=shutil.which('node')
        portable=Path.home()/'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe'
        if not self.node and portable.is_file():self.node=str(portable)
        model=Path(os.environ.get('LOCALAPPDATA',''))/'QingliCampus/models/qwen2.5-1.5b-instruct-q4_k_m.gguf'
        self.enabled=bool(origin.startswith('http://127.0.0.1:') and not invite and self.node and
            self.worker.is_file() and (self.worker.parent/'node_modules/node-llama-cpp').is_dir() and
            model.is_file() and model.stat().st_size==1117320736)
        self.process=None
        self.lock=asyncio.Lock()
        self.timer=None

    async def close(self,app=None):
        if self.timer:self.timer.cancel()
        p=self.process
        self.process=None
        if p and p.returncode is None:
            try:p.terminate()
            except ProcessLookupError:pass
            await p.wait()

    async def predict(self,q):
        if not self.process or self.process.returncode is not None:
            env={k:v for k,v in os.environ.items() if k.upper() in ('PATH','SYSTEMROOT','LOCALAPPDATA','USERPROFILE','TEMP','TMP','APPDATA','WINDIR','PATHEXT')}
            self.process=await asyncio.create_subprocess_exec(self.node,str(self.worker),cwd=self.worker.parent,
                stdin=asyncio.subprocess.PIPE,stdout=asyncio.subprocess.PIPE,stderr=asyncio.subprocess.DEVNULL,
                env=env,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        p=self.process
        p.stdin.write(json.dumps({'question':q}).encode()+b'\n')
        await p.stdin.drain()
        while True:
            line=await p.stdout.readline()
            if not line:raise RuntimeError('worker exited')
            if line.startswith(b'QL_RESULT '):
                intent=json.loads(line[10:]).get('intent')
                if intent not in INTENTS:raise ValueError('bad intent')
                return intent

    async def respond(self,data):
        if not self.enabled:raise web.HTTPNotFound()
        q=data.get('question')
        if not isinstance(q,str) or not 1<=len(q.strip())<=100:raise Invalid('请用 1 到 100 个字描述需求')
        if self.lock.locked():return web.json_response({'busy':True},status=429)
        async with self.lock:
            if self.timer:self.timer.cancel()
            try:
                intent=await asyncio.wait_for(self.predict(q),timeout=23)
                self.timer=asyncio.get_running_loop().call_later(180,lambda:asyncio.create_task(self.close()))
                return web.json_response({'intent':intent})
            except (TimeoutError,ValueError,RuntimeError,OSError,TypeError):
                await self.close()
                return web.json_response({'error':'本地模型未响应'},status=503)


