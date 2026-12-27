from contextlib import closing
import asyncio,hmac,time
from aiohttp import web
from insights import Insights
from members import Problem
class Insights66(Insights):
    def reports(self):
        with closing(self.members.connect()) as db:
            return [dict(row) for row in db.execute("SELECT id,moment,reporter,reason,snapshot,created,state FROM reports ORDER BY state='pending' DESC,id DESC LIMIT 100")]
    def decide(self,rid,action):
        with closing(self.members.connect()) as db,db:
            db.execute('BEGIN IMMEDIATE')
            row=db.execute("SELECT moment FROM reports WHERE id=? AND state='pending'",(rid,)).fetchone()
            if not row:raise Problem(409,'Report has already been reviewed')
            if action=='remove-post':
                db.execute('DELETE FROM moments WHERE id=?',(row['moment'],))
                db.execute("UPDATE reports SET state='removed' WHERE moment=? AND state='pending'",(row['moment'],))
            else:db.execute("UPDATE reports SET state='dismissed' WHERE id=?",(rid,))
    async def handle(self,request,data):
        supplied=request.headers.get('X-Console-Key','')
        if not supplied.isascii() or not hmac.compare_digest(supplied,self.key):raise Problem(403,'Forbidden')
        if data is not None and data.get('action') in ('remove-post','dismiss-report'):
            rid=data.get('id')
            if type(rid) is not int or not 0<rid<2**53:raise Problem(400,'Invalid report')
            await asyncio.to_thread(self.decide,rid,data['action'])
            self.log('Moderation '+data['action']+' #'+str(rid))
            data=None
        response=await super().handle(request,data)
        import json
        result=json.loads(response.text)
        result['reports']=await asyncio.to_thread(self.reports)
        return web.json_response(result)
