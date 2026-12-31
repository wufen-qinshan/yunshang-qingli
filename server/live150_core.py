"""Cloud-ready, single-process campus demo. Local by default. Run via live300.py."""
import time
from insights import Insights
import argparse,asyncio,hashlib,hmac,ipaddress,json,os,secrets,socket,webbrowser,zipfile
from pathlib import Path
from http.cookies import SimpleCookie,CookieError
from urllib.parse import urlsplit
from aiohttp import web
from catalog import Catalog,Conflict,Invalid
from members import Members,Problem
from operations import Operations
from realtime import Hub
from campus_ai import CampusAI
from social import Social,ACTIONS

BASE=Path(__file__).resolve().parent
BUNDLE=BASE/'tools/v300.zip'
TYPES={'.mesh':'application/octet-stream','.glb':'model/gltf-binary','.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp',
       '.svg':'image/svg+xml','.bin':'application/octet-stream','.png':'image/png','.json':'application/json'}
MEMBER_POST={'login','logout','register','send-code','send-reset-code','reset-password','delete-account','save','remove','propose'}
def create_app(folder,origin,invite=None,console_key=None,bundle=BUNDLE,hub_class=Hub,social_class=Social,actions=ACTIONS,insights_class=Insights,request_limit=8192,coach_class=None,mobile_class=None,static_delivery_class=None):
    if hashlib.sha256(bundle.read_bytes()).hexdigest()!=bundle.with_suffix('.sha256').read_text().strip():
        raise RuntimeError('联机包校验失败，请重新构建')
    with zipfile.ZipFile(bundle) as z:assets={'/'+name:z.read(name) for name in z.namelist()}
    brain=CampusAI(BASE,origin,invite)
    if brain.enabled:
        for page_name in ('/index.html','/explore.html','/map.html'):
            assets[page_name]=assets[page_name].replace(b'<html ',b'<html data-intent="/api/understand" ',1)
    folder.mkdir(parents=True,exist_ok=True)
    directory=folder/'base.json'
    directory.write_bytes(assets['/places.json'])
    members=Members(Catalog(directory,folder/'campus.sqlite3'))
    ops=Operations(members)
    social=social_class(members)
    hub=hub_class(social)
    coach=coach_class(members,social,assets) if coach_class else None
    mobile=mobile_class(members,coach) if mobile_class else None
    proxy=os.getenv("CAMPUS_TRUSTED_PROXY")
    trusted_proxy=ipaddress.ip_address(proxy) if proxy else None

    def client_ip(request):
        peer=ipaddress.ip_address(request.remote or "0.0.0.0")
        # Only a single, explicitly configured reverse proxy may replace
        # X-Real-IP. Forwarded chains and guest-provided headers are ignored.
        if peer==trusted_proxy:
            try:peer=ipaddress.ip_address(request.headers.get("X-Real-IP",""))
            except ValueError:raise web.HTTPBadRequest(text="Missing proxy client IP")
        if peer.version==6 and peer.ipv4_mapped:peer=peer.ipv4_mapped
        return str(peer)

    secure=origin.startswith('https://')
    host=urlsplit(origin).netloc
    dashboard=insights_class(members,hub,console_key) if console_key and host.startswith('127.0.0.1:') and not invite and not secure else None
    if not dashboard:
        for name in ('/insights.html','/insights.js'):assets.pop(name,None)
    ws_origin=('wss://' if secure else 'ws://')+host
    static_delivery=static_delivery_class(assets) if static_delivery_class else None

    @web.middleware
    async def limits(request,handler):
        if request.headers.get('Host')!=host:raise web.HTTPForbidden()
        if invite and request.path.startswith('/native68/'):raise web.HTTPForbidden()
        if request.path.startswith('/native68/'):
            if not mobile or request.method!='POST' or request.headers.get('X-Qingli-Client')!='mini68' or request.headers.get('Cookie'):raise web.HTTPForbidden()
        elif request.method=='POST' or request.path=='/api/live':
            if request.headers.get('Origin')!=origin:raise web.HTTPForbidden()
        started=time.perf_counter()
        try:
            response=await handler(request)
        except web.HTTPException as e:
            if dashboard and request.path!='/api/insights':dashboard.record(request.path,e.status,(time.perf_counter()-started)*1000)
            raise
        except Exception as e:
            if not isinstance(e,(Invalid,Conflict,Problem)):
                if dashboard:dashboard.record(request.path,500,(time.perf_counter()-started)*1000)
                raise
            response=web.json_response({'error':str(e)},status=e.status if isinstance(e,Problem) else 409 if isinstance(e,Conflict) else 400)
        if dashboard and request.path!='/api/insights':
            dashboard.record(request.path,response.status,(time.perf_counter()-started)*1000)
        if not response.prepared:
            response.headers.update({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer',
                'Cache-Control':'no-store' if request.path.startswith(('/api/','/native68/','/twin105/api/')) else 'no-cache',
                'Permissions-Policy':'geolocation=(), microphone=(), camera=()',
                'Content-Security-Policy':f"default-src 'self'; connect-src 'self' {ws_origin} data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://www.qhit.edu.cn; media-src 'self' https://yunshang-qingli.proudherb8.chatgpt.site; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"})
        return response

    async def api(request):
        action=request.match_info['action']
        data=None
        if request.method=='POST':
            if request.content_type!='application/json':raise web.HTTPBadRequest()
            try:
                raw=await request.read()
                if len(raw)>8192 and not (action=='publish-post' and hasattr(social,'image')):raise web.HTTPRequestEntityTooLarge(max_size=8192,actual_size=len(raw))
                data=json.loads(raw)
                if not isinstance(data,dict):raise ValueError()
                json.dumps(data,ensure_ascii=False).encode('utf8')
            except (ValueError,RecursionError):raise Invalid('请检查请求数据') from None
        elif request.method!='GET':raise web.HTTPMethodNotAllowed(request.method,['GET','POST'])
        if action=='insights' and dashboard:return await dashboard.handle(request,data)
        if action=='unlock' and invite and data is not None:
            if not hmac.compare_digest(str(data.get('key','')).encode(),invite.encode()):raise Problem(403,'请使用本次启动的二维码')
            resp=web.json_response({'ok':True})
            resp.set_cookie('campus_guest',invite,httponly=True,samesite='Strict',path='/api',secure=secure)
            return resp
        if invite and not hmac.compare_digest(request.cookies.get('campus_guest','').encode(),invite.encode()):
            raise Problem(403,'请先扫描本次启动生成的联机二维码')
        jar=SimpleCookie()
        try:jar.load(request.headers.get('Cookie',''))
        except CookieError:raise web.HTTPBadRequest()
        session=jar.get('qhit_live')
        header='qhit_member='+session.value if session and len(session.value)==43 else ''
        if mobile and header and await asyncio.to_thread(mobile.is_native,header):
            raise Problem(401,'Mobile sessions only support the native API')
        if mobile and data is not None and action in ('mobile68-pair','mobile68-revoke'):
            return web.json_response(await asyncio.to_thread(mobile.browser,action,header))
        if coach and ((data is not None and action in ('coach67','mission67-claim')) or (data is None and action in ('mission67','coach67-status'))):
            return web.json_response(await asyncio.to_thread(coach.handle,action,header,data))
        if action=='post-image' and data is None and hasattr(social,'image'):
            try:mid=int(request.query.get('id',''))
            except ValueError:raise web.HTTPBadRequest()
            if not 0<mid<2**53:raise web.HTTPBadRequest()
            image=await asyncio.to_thread(social.image,header,mid)
            return web.Response(body=image,content_type='image/jpeg')
        if action=='understand' and data is not None:return await brain.respond(data)
        if action=='live' and data is None:
            return await hub.connect(request,header)
        if (data is None and action=='social') or (data is not None and action in actions):
            result=await asyncio.to_thread(social.handle,action,header,data)
            if action in ('profile','outfit','block','unblock'):
                p=hub.users.get(result['me']['id'])
                if p:await hub.refresh(p)
                if action in ('block','unblock'):
                    other=hub.users.get(data.get('id'))
                    if other:await hub.refresh(other)
            return web.json_response(result)
        if (data is None and action in ('events','traffic')) or (data is not None and action in ('join','withdraw')):
            return web.json_response(await asyncio.to_thread(ops.handle,action,header,data,False))
        if (data is None and action=='me') or (data is not None and action in MEMBER_POST):
            result,cookie=await asyncio.to_thread(members.handle,action,header,data,False,client_ip(request))
            revoked=result.pop("_revoked",None) if isinstance(result,dict) else None
            if revoked is not None:
                peer=hub.users.get(revoked)
                if peer:await peer.ws.close(code=4001)
            response=web.json_response(result)
            if cookie:
                response.headers['Set-Cookie']=cookie.replace('qhit_member=','qhit_live=')+('; Secure' if secure else '')
                for p in list(hub.users.values()):
                    if p.header==header:await hub.refresh(p)
            return response
        raise web.HTTPNotFound()

    async def native68(request):
        if not mobile:raise web.HTTPNotFound()
        if request.content_type!='application/json':raise web.HTTPBadRequest()
        raw=await request.read()
        if len(raw)>4096:raise web.HTTPRequestEntityTooLarge(max_size=4096,actual_size=len(raw))
        try:
            data=json.loads(raw)
            if not isinstance(data,dict):raise ValueError()
            json.dumps(data,ensure_ascii=False).encode('utf8')
        except (ValueError,RecursionError):raise web.HTTPBadRequest() from None
        auth=request.headers.get('Authorization','')
        token=auth[7:] if auth.startswith('Bearer ') else ''
        return web.json_response(await asyncio.to_thread(mobile.native,request.match_info['action'],token,data))

    async def page(request):
        path=request.path if request.path!='/' else '/index.html'
        if path not in assets:raise web.HTTPNotFound()
        if path=='/places.json':return web.json_response(await asyncio.to_thread(members.catalog.places))
        mime=TYPES.get(Path(path).suffix,'text/plain')
        if static_delivery:return static_delivery.response(request,path,assets[path],mime)
        return web.Response(body=assets[path],content_type=mime)

    app=web.Application(client_max_size=request_limit,middlewares=[limits])
    app['online_count']=lambda:len(hub.users)
    app.cleanup_ctx.append(hub.run)
    app.on_shutdown.append(hub.shutdown)
    app.on_cleanup.append(brain.close)
    async def health(request):return web.json_response({'version':300,'ok':True})
    app.router.add_get('/healthz',health)
    app.router.add_route('*','/api/{action}',api)
    if mobile:app.router.add_post('/native68/{action}',native68)
    if not invite and not secure and host.startswith('127.0.0.1:'):
        from twin105 import register
        from audit150 import register_audit
        register_audit(app,register(app,folder,bundle),bundle)
    app.router.add_get('/{file:.*}',page)
    return app
