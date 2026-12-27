"""Local progressive MP4 with byte seeking and validation."""
from aiohttp import web
from delivery73 import StaticDelivery73, matches
import re

class StaticDelivery150(StaticDelivery73):
    def response(self,request,path,body,mime):
        if not path.endswith('.mp4'):
            return super().response(request,path,body,mime)
        etag=self.encoded[path][0]
        n=len(body)
        h={'Accept-Ranges':'bytes','ETag':etag,'Content-Type':'video/mp4'}
        if matches(request.headers.get('If-None-Match',''),etag):
            return web.Response(status=304,headers=h)
        value=request.headers.get('Range','')
        status=200
        if value and request.headers.get('If-Range',etag)==etag and request.method=='GET':
            m=re.fullmatch(r'bytes=(\d{0,18})-(\d{0,18})',value.strip(),re.I)
            if m:
                left,right=m.groups()
                first=int(left) if left else max(0,n-int(right or 0))
                last=min(n-1,int(right)) if left and right else n-1
                if first>last:
                    h['Content-Range']=f'bytes */{n}'
                    return web.Response(status=416,headers=h)
                h['Content-Range']=f'bytes {first}-{last}/{n}'
                body=memoryview(body)[first:last+1]
                status=206
        return web.Response(status=status,body=body,headers=h)
