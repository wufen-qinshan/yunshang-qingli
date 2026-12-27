"""V73 static delivery: negotiated precompressed assets, variant-aware validation.
No dynamic route, user record, API response or WebSocket is handled here.
"""
import gzip,hashlib,re
from pathlib import Path
from aiohttp import web

COMPRESS={'.html','.js','.css','.json','.svg','.txt','.mesh','.bin'}
MIME={'.txt':'text/plain','.jpg':'image/jpeg','.jpeg':'image/jpeg'}
def preference(header):
    """Return quality of gzip and identity; explicit values override wildcard."""
    q={}
    for item in (header or '').split(','):
        parts=item.strip().lower().split(';')
        if not parts[0]:continue
        value=1.0
        for param in parts[1:]:
            key,sep,val=param.strip().partition('=')
            if sep and key=='q':
                try:value=float(val)
                except ValueError:value=0.0
                if not 0<=value<=1:value=0.0
        q[parts[0]]=value
    return q.get('gzip',q.get('*',0.0)),q.get('identity',0.0 if q.get('*')==0.0 else 1.0)

def etag(data):return '"'+hashlib.sha256(data).hexdigest()+'"'
def matches(header,tag):
    return any(x.strip()=='*' or x.strip().removeprefix('W/')==tag for x in header.split(','))

class StaticDelivery73:
    def __init__(self,assets):
        self.encoded={}
        for path,body in assets.items():
            variant=None
            if len(body)>=1024 and Path(path).suffix.lower() in COMPRESS:
                candidate=gzip.compress(body,compresslevel=6,mtime=0)
                if len(candidate)<len(body)*0.95:variant=(candidate,etag(candidate))
            self.encoded[path]=(etag(body),variant)
    def response(self,request,path,body,mime):
        tag,variant=self.encoded[path]
        gq,iq=preference(request.headers.get('Accept-Encoding',''))
        use=variant is not None and gq>0 and gq>=iq
        if not use and iq<=0:
            if variant is None or gq<=0:
                return web.Response(status=406,headers={'Vary':'Accept-Encoding'})
            use=True
        headers={'Vary':'Accept-Encoding'}
        if use:
            body,tag=variant
            headers['Content-Encoding']='gzip'
        headers['ETag']=tag
        if matches(request.headers.get('If-None-Match',''),tag):
            return web.Response(status=304,headers=headers)
        return web.Response(body=body,content_type=MIME.get(Path(path).suffix.lower(),mime),headers=headers)
