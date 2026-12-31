"""Opt-in email ownership verification. No mail server is needed for local demos."""
from email.message import EmailMessage
from hashlib import sha256
from collections import deque
from threading import Lock
import os
import secrets
import smtplib
import ssl
import time


def mailer_from_env():
    keys = ("CAMPUS_SMTP_HOST","CAMPUS_SMTP_USER","CAMPUS_SMTP_PASSWORD")
    host, sender, password = (os.getenv(key) for key in keys)
    if not any((host,sender,password)):
        return None
    if not all((host,sender,password)):
        raise RuntimeError("邮件服务配置不完整，请检查 " + ", ".join(keys))
    port = int(os.getenv("CAMPUS_SMTP_PORT","465"))

    def send(to, code, purpose):
        action = "重置密码" if purpose == "reset" else "注册"
        message = EmailMessage()
        message["Subject"] = f"云上青理 · {action}验证码"
        message["From"] = sender
        message["To"] = to
        message.set_content(f"你的{action}验证码为 {code}，5 分钟内有效。请勿转发。若非本人操作，请忽略此邮件。")
        with smtplib.SMTP_SSL(host,port,timeout=10,context=ssl.create_default_context()) as smtp:
            smtp.login(sender,password)
            smtp.send_message(message)
    return send


class Verification:
    """Short-lived challenges for this single-process local service."""
    def __init__(self, send, clock=time.monotonic):
        self.send = send
        self.clock = clock
        self.lock = Lock()
        self.pending = {}
        self.sent = deque()
        self.key = secrets.token_bytes(32)

    def digest(self, email, code):
        return sha256(self.key + email.encode() + b"\0" + code.encode()).digest()

    def issue(self, email, purpose="register", binding=None):
        key = (purpose, email)
        with self.lock:
            now = self.clock()
            while self.sent and now-self.sent[0]>=3600:
                self.sent.popleft()
            self.pending = {k:v for k,v in self.pending.items() if now-v[0]<300}
            if len(self.sent)>=30 or (key in self.pending and now-self.pending[key][0]<60):
                return False
            code = f"{secrets.randbelow(1000000):06d}"
            record = [now,self.digest(email,code),0,binding]
            self.pending[key] = record
            self.sent.append(now)
        try:
            if purpose != "reset" or binding is not None:
                self.send(email, code, purpose)
        except Exception:
            with self.lock:
                if self.pending.get(key) is record:
                    del self.pending[key]
            raise
        return True

    def consume(self,email,code,purpose="register",binding=None):
        key = (purpose, email)
        with self.lock:
            record = self.pending.get(key)
            if not record or record[3] != binding or self.clock()-record[0]>=300 or record[2]>=5:
                return False
            record[2]+=1
            if not isinstance(code,str) or len(code)!=6:
                return False
            if not secrets.compare_digest(record[1], self.digest(email,code)):
                return False
            del self.pending[key]
            return True

