from pathlib import Path
import argparse,secrets,webbrowser,asyncio,os,sqlite3,re
from contextlib import closing
from urllib.parse import urlsplit
from aiohttp import web
from live150_core import create_app
from realtime270 import Hub
from social66 import Social,ACTIONS
from insights66 import Insights66
from coach67 import Coach67
from mobile68 import Mobile68
from delivery150 import StaticDelivery150
BASE=Path(__file__).resolve().parent
def main():
 parser=argparse.ArgumentParser(description='Qingli V300 campus agent and multiplayer')
 parser.add_argument('--port',type=int,default=8818)
 parser.add_argument('--dashboard',action='store_true')
 parser.add_argument('--quiet',action='store_true')
 parser.add_argument('--workbench',action='store_true')
 args=parser.parse_args()
 public=os.environ.get('CAMPUS_PUBLIC_ORIGIN','').rstrip('/')
 invite=None
 if public:
  u=urlsplit(public)
  if u.scheme!='https' or not u.hostname or u.username or u.password or u.path or u.query or u.fragment:raise SystemExit('CAMPUS_PUBLIC_ORIGIN must be an HTTPS origin')
  if args.dashboard:raise SystemExit('Dashboard must stay on the local loopback.')
  invite=os.environ.get('CAMPUS_INVITE_KEY','')
  if not re.fullmatch(r'[A-Za-z0-9_-]{24,96}',invite):raise SystemExit('Public V300 demonstration requires a private CAMPUS_INVITE_KEY (24-96 URL-safe chars).')
  if not os.environ.get('CAMPUS_DATA'):raise SystemExit('Set CAMPUS_DATA to a persistent private directory.')
  if not all(os.environ.get(k) for k in ('CAMPUS_SMTP_HOST','CAMPUS_SMTP_USER','CAMPUS_SMTP_PASSWORD')):raise SystemExit('Verified account registration requires SMTP settings in public mode.')
 origin=public or f'http://127.0.0.1:{args.port}'
 folder=Path(os.environ['CAMPUS_DATA']) if os.environ.get('CAMPUS_DATA') else BASE/'data'/'v68'
 if not public and not os.environ.get('CAMPUS_DATA') and not (folder/'campus.sqlite3').exists():
  previous=BASE/'data'/'v67'/'campus.sqlite3'
  if previous.is_file():
   folder.mkdir(parents=True,exist_ok=True)
   with closing(sqlite3.connect(previous.resolve().as_uri()+'?mode=ro',uri=True)) as src,closing(sqlite3.connect(folder/'campus.sqlite3')) as dst:src.backup(dst)
 key=secrets.token_urlsafe(32) if args.dashboard else None
 app=create_app(folder,origin,invite=invite,console_key=key,bundle=BASE/'tools'/'v300.zip',hub_class=Hub,social_class=Social,actions=ACTIONS,insights_class=Insights66,request_limit=3000000,coach_class=Coach67,mobile_class=Mobile68,static_delivery_class=StaticDelivery150)
 if not args.quiet and not public:
  url=origin+('/insights.html#'+key if key else '/mobile68.html' if args.workbench else '/')
  async def launch(app):asyncio.get_running_loop().call_later(.5,webbrowser.open,url)
  app.on_startup.append(launch)
 print('Qingli V300 server: '+origin,flush=True)
 # Compose binds the published port only on the host loopback interface.
 container = os.getenv('CAMPUS_CONTAINER') == '1'
 demo = os.getenv('CAMPUS_LOCAL_DEMO') == '1'
 host='0.0.0.0' if container and (public or demo) else '127.0.0.1'
 port=int(os.getenv('PORT',args.port)) if public else args.port
 web.run_app(app,host=host,port=port,access_log=None)
if __name__=='__main__':main()
