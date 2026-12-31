"""Loopback HTTP, database and socket tests. No real mail or user data."""
import os
import socket
import sqlite3
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

from aiohttp import web, ClientSession, CookieJar, WSMsgType

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from live150_core import create_app
from social66 import Social, ACTIONS
from realtime270 import Hub
from mobile68 import Mobile68
from verification import Verification


class Accounts(unittest.IsolatedAsyncioTestCase):
    async def start(self, smtp=True, proxy='', coach=None):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.db = Path(tmp.name)/'campus.sqlite3'
        self.mail = {}
        def send(email, code, purpose):
            self.mail[email,purpose] = code
        with socket.socket() as sock:
            sock.bind(('127.0.0.1',0))
            port = sock.getsockname()[1]
        self.base = f'http://127.0.0.1:{port}'
        with patch('members.mailer_from_env',return_value=send if smtp else None), \
                patch.dict(os.environ, CAMPUS_TRUSTED_PROXY=proxy):
            app = create_app(Path(tmp.name), self.base, social_class=Social,
                             actions=ACTIONS, hub_class=Hub, mobile_class=Mobile68, coach_class=coach)
        runner = web.AppRunner(app,access_log=None)
        await runner.setup()
        self.addAsyncCleanup(runner.cleanup)
        await web.TCPSite(runner,'127.0.0.1',port).start()
        self.client = self.session()

    def session(self):
        client = ClientSession(cookie_jar=CookieJar(unsafe=True),headers={'Origin':self.base})
        self.addAsyncCleanup(client.close)
        return client

    async def call(self, action, body=None, status=200, client=None, **headers):
        async with (client or self.client).request('GET' if body is None else 'POST',
                self.base+'/api/'+action,json=body,headers=headers) as res:
            self.assertEqual(res.status,status,action)
            return await res.json() if res.content_type=='application/json' else None

    async def test_password_lifecycle(self):
        await self.start()
        email = 'person@example.test'
        old = dict(email=email,password='demo-password-one')
        new = dict(email=email,password='demo-password-two')
        await self.call('send-code',old)
        await self.call('register',dict(old,code=self.mail[email,'register']))
        second = self.session()
        await self.call('login',old,client=second)
        await self.call('save',dict(origin='p29',destination='p22'))
        await self.call('social')
        await self.call('mobile68-pair',{})
        ws = await self.client.ws_connect(self.base+'/api/live?room=demo')
        uid = (await ws.receive_json())['id']
        guest = self.session()
        await self.call('send-reset-code',dict(email='missing@example.test'),client=guest)
        self.assertNotIn(('missing@example.test','reset'),self.mail)
        await self.call('send-reset-code',dict(email=email),client=guest)
        code = self.mail[email,'reset']
        await self.call('reset-password',dict(new,code='wrong!'),400,guest)
        await self.call('reset-password',dict(new,code=code),client=guest)
        while (await ws.receive(timeout=4)).type==WSMsgType.TEXT:
            pass
        self.assertTrue(ws.closed)
        self.assertIsNone((await self.call('me'))['email'])
        self.assertIsNone((await self.call('me',client=second))['email'])
        await self.call('reset-password',dict(new,code=code),400)
        await self.call('login',old,401)
        await self.call('login',new)
        self.assertEqual(len((await self.call('me'))['saved']),1)
        with closing(sqlite3.connect(self.db)) as db,db:
            self.assertEqual(db.execute('SELECT count(*) FROM mobile68_pairs').fetchone()[0],0)
            db.execute("INSERT INTO moments(author,body,created) VALUES(?, 'post',0)",(uid,))
            db.execute("INSERT INTO comments(moment,owner,body,created) VALUES(1,?,'comment',0)",(uid,))
            db.execute("INSERT INTO moment_images VALUES(1,X'00',1,1)")
        await self.call('delete-account',dict(old,confirm=True),400)
        await self.call('delete-account',new,400)
        await self.call('delete-account',dict(new,confirm=True))
        self.assertIsNone((await self.call('me'))['email'])
        with closing(sqlite3.connect(self.db)) as db:
            for table in ('members','logins','profiles','moments','comments','moment_images','saved'):
                self.assertEqual(db.execute('SELECT count(*) FROM '+table).fetchone()[0],0,table)
            self.assertFalse(db.execute('PRAGMA foreign_key_check').fetchall())

    async def test_no_mail_and_reuse(self):
        await self.start(smtp=False)
        user = dict(email='user@example.test',password='demo-account')
        await self.call('send-reset-code',user,409)
        await self.call('reset-password',user,409)
        await self.call('register',user)
        uid = (await self.call('social'))['me']['id']
        await self.call('delete-account',dict(user,confirm=True))
        await self.call('register',user)
        self.assertGreater((await self.call('social'))['me']['id'],uid)

    async def test_ip_limit_ignores_guest_headers(self):
        await self.start(smtp=False)
        for i in range(13):
            await self.call('login',dict(email=f'guest{i}@example.test',password='short'),
                            400 if i<12 else 429,**{'X-Real-IP':f'192.0.2.{i}','X-Forwarded-For':f'192.0.2.{i}'})

    async def test_per_email_limit(self):
        await self.start(smtp=False,proxy='127.0.0.1')
        for i in range(7):
            await self.call('login',dict(email='user@example.test',password='short'),
                            400 if i<6 else 429,**{'X-Real-IP':f'192.0.2.{i}'})

    async def test_configured_proxy(self):
        await self.start(smtp=False,proxy='127.0.0.1')
        await self.call('login',{},400)
        for i in range(13):
            await self.call('login',dict(email=f'guest{i}@example.test',password='short'),
                            400,**{'X-Real-IP':f'192.0.2.{i}'})

    def test_isolated_challenges(self):
        now = [0]
        codes = {}
        def capture(email,code,purpose):
            codes[purpose]=code
        verification = Verification(capture,clock=lambda:now[0])
        with patch('verification.secrets.randbelow',side_effect=[1,2,3]):
            verification.issue('a')
            verification.issue('a','reset',1)
            assert not verification.consume('a',codes['register'],'reset',1)
            assert not verification.consume('a',codes['reset'],'reset',2)
            assert verification.consume('a',codes['reset'],'reset',1)
            assert not verification.consume('a',codes['reset'],'reset',1)
            verification.issue('b')
            now[0]=300
            assert not verification.consume('b',codes['register'])


if __name__=='__main__':
    unittest.main()
